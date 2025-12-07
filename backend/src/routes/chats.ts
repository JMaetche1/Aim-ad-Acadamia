import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database/setup';
import { AppError } from '../middleware/errorHandler';
import { Chat } from '../types';

const router = Router();

// Get all chats for a project
router.get('/project/:projectId', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const chats = db.prepare(`
      SELECT * FROM chats 
      WHERE project_id = ? 
      ORDER BY updated_at DESC
    `).all(req.params.projectId) as Chat[];
    
    res.json(chats);
  } catch (error) {
    throw new AppError(500, 'Failed to fetch chats');
  }
});

// Get single chat
router.get('/:id', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const chat = db.prepare('SELECT * FROM chats WHERE id = ?').get(req.params.id) as Chat;
    
    if (!chat) {
      throw new AppError(404, 'Chat not found');
    }
    
    res.json(chat);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to fetch chat');
  }
});

// Create chat
router.post('/', (req: Request, res: Response) => {
  try {
    const { project_id, topic_id, title, model } = req.body;
    
    if (!project_id || !title || !model) {
      throw new AppError(400, 'Project ID, title, and model are required');
    }
    
    const db = getDatabase();
    const id = uuidv4();
    const now = Date.now();
    
    const stmt = db.prepare(`
      INSERT INTO chats (id, project_id, topic_id, title, model, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(id, project_id, topic_id || null, title, model, now, now);
    
    const chat = db.prepare('SELECT * FROM chats WHERE id = ?').get(id) as Chat;
    res.status(201).json(chat);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to create chat');
  }
});

// Update chat
router.put('/:id', (req: Request, res: Response) => {
  try {
    const { title, model } = req.body;
    const db = getDatabase();
    
    const existing = db.prepare('SELECT * FROM chats WHERE id = ?').get(req.params.id) as any;
    if (!existing) {
      throw new AppError(404, 'Chat not found');
    }
    
    // Only update fields that are provided
    const updateTitle = title !== undefined ? title : existing.title;
    const updateModel = model !== undefined ? model : existing.model;
    
    const stmt = db.prepare(`
      UPDATE chats 
      SET title = ?, model = ?, updated_at = ?
      WHERE id = ?
    `);
    
    stmt.run(updateTitle, updateModel, Date.now(), req.params.id);
    
    console.log(`✅ Updated chat ${req.params.id}: model=${updateModel}`);
    
    const chat = db.prepare('SELECT * FROM chats WHERE id = ?').get(req.params.id) as Chat;
    res.json(chat);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to update chat');
  }
});

// Delete chat
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const stmt = db.prepare('DELETE FROM chats WHERE id = ?');
    const result = stmt.run(req.params.id);
    
    if (result.changes === 0) {
      throw new AppError(404, 'Chat not found');
    }
    
    res.json({ message: 'Chat deleted successfully' });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to delete chat');
  }
});

export default router;



