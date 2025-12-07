import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database/setup';
import { AppError } from '../middleware/errorHandler';
import { Topic } from '../types';

const router = Router();

// Get all topics for a project
router.get('/project/:projectId', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const topics = db.prepare(`
      SELECT * FROM topics 
      WHERE project_id = ? 
      ORDER BY order_index ASC
    `).all(req.params.projectId) as Topic[];
    
    res.json(topics);
  } catch (error) {
    throw new AppError(500, 'Failed to fetch topics');
  }
});

// Get single topic
router.get('/:id', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const topic = db.prepare('SELECT * FROM topics WHERE id = ?').get(req.params.id) as Topic;
    
    if (!topic) {
      throw new AppError(404, 'Topic not found');
    }
    
    res.json(topic);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to fetch topic');
  }
});

// Create topic
router.post('/', (req: Request, res: Response) => {
  try {
    const { project_id, parent_id, name, description, learning_objectives, estimated_study_time, order_index } = req.body;
    
    if (!project_id || !name) {
      throw new AppError(400, 'Project ID and topic name are required');
    }
    
    const db = getDatabase();
    const id = uuidv4();
    const now = Date.now();
    
    const stmt = db.prepare(`
      INSERT INTO topics (id, project_id, parent_id, name, description, learning_objectives, estimated_study_time, order_index, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id, 
      project_id, 
      parent_id || null, 
      name, 
      description || null, 
      learning_objectives || null, 
      estimated_study_time || null, 
      order_index || 0, 
      now, 
      now
    );
    
    const topic = db.prepare('SELECT * FROM topics WHERE id = ?').get(id) as Topic;
    res.status(201).json(topic);
  } catch (error) {
    console.error('❌ Topic creation error:', error);
    if (error instanceof AppError) throw error;
    throw new AppError(500, `Failed to create topic: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
});

// Update topic
router.put('/:id', (req: Request, res: Response) => {
  try {
    const { name, description, learning_objectives, estimated_study_time, order_index, completed, parent_id } = req.body;
    const db = getDatabase();
    
    const existing = db.prepare('SELECT * FROM topics WHERE id = ?').get(req.params.id);
    if (!existing) {
      throw new AppError(404, 'Topic not found');
    }
    
    const stmt = db.prepare(`
      UPDATE topics 
      SET name = ?, description = ?, learning_objectives = ?, estimated_study_time = ?, 
          order_index = ?, completed = ?, parent_id = ?, updated_at = ?
      WHERE id = ?
    `);
    
    stmt.run(
      name, 
      description || null, 
      learning_objectives || null, 
      estimated_study_time || null, 
      order_index || 0, 
      completed ? 1 : 0, 
      parent_id || null, 
      Date.now(), 
      req.params.id
    );
    
    const topic = db.prepare('SELECT * FROM topics WHERE id = ?').get(req.params.id) as Topic;
    res.json(topic);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to update topic');
  }
});

// Delete topic
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const stmt = db.prepare('DELETE FROM topics WHERE id = ?');
    const result = stmt.run(req.params.id);
    
    if (result.changes === 0) {
      throw new AppError(404, 'Topic not found');
    }
    
    res.json({ message: 'Topic deleted successfully' });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to delete topic');
  }
});

// Reorder topics
router.post('/reorder', (req: Request, res: Response) => {
  try {
    const { topics } = req.body as { topics: Array<{ id: string; order_index: number }> };
    
    if (!topics || !Array.isArray(topics)) {
      throw new AppError(400, 'Invalid topics array');
    }
    
    const db = getDatabase();
    const now = Date.now();
    
    for (const topic of topics) {
      const stmt = db.prepare('UPDATE topics SET order_index = ?, updated_at = ? WHERE id = ?');
      stmt.run(topic.order_index || 0, now, topic.id);
    }
    
    res.json({ message: 'Topics reordered successfully' });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to reorder topics');
  }
});

export default router;



