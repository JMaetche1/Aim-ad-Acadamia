import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database/setup';
import { AppError } from '../middleware/errorHandler';
import { Project } from '../types';

const router = Router();

// Get all projects
router.get('/', (req: Request, res: Response) => {
  console.log('📋 GET /api/projects - Fetching all projects');
  try {
    const db = getDatabase();
    const projects = db.prepare('SELECT * FROM projects ORDER BY updated_at DESC').all() as Project[];
    console.log('✅ Found', projects.length, 'projects');
    res.json(projects);
  } catch (error) {
    console.error('❌ Error fetching projects:', error);
    throw new AppError(500, 'Failed to fetch projects');
  }
});

// Get single project
router.get('/:id', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id) as Project;
    
    if (!project) {
      throw new AppError(404, 'Project not found');
    }
    
    res.json(project);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to fetch project');
  }
});

// Create project
router.post('/', (req: Request, res: Response) => {
  console.log('📝 POST /api/projects - Creating project');
  console.log('Request body:', req.body);
  
  try {
    const { name, code, semester, instructor, description, term } = req.body;
    
    if (!name) {
      console.error('❌ Validation error: Project name is required');
      throw new AppError(400, 'Project name is required');
    }
    
    console.log('✓ Getting database...');
    const db = getDatabase();
    const id = uuidv4();
    const now = Date.now();
    
    console.log('✓ Preparing INSERT statement...');
    const stmt = db.prepare(`
      INSERT INTO projects (id, name, code, semester, instructor, description, term, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    console.log('✓ Executing INSERT with values:', { id, name, code, semester, instructor, description, term, now });
    stmt.run(id, name, code, semester, instructor, description, term, now, now);
    
    console.log('✓ Retrieving created project...');
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as Project;
    console.log('✅ Project created successfully:', project);
    
    // Verify it's actually in the database
    const allProjects = db.prepare('SELECT * FROM projects').all();
    console.log('📊 Total projects in database:', allProjects.length);
    
    res.status(201).json(project);
  } catch (error) {
    console.error('❌ Error creating project:', error);
    console.error('Error stack:', (error as Error).stack);
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to create project');
  }
});

// Update project
router.put('/:id', (req: Request, res: Response) => {
  try {
    const { name, code, semester, instructor, description, term } = req.body;
    const db = getDatabase();
    
    const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
    if (!existing) {
      throw new AppError(404, 'Project not found');
    }
    
    const stmt = db.prepare(`
      UPDATE projects 
      SET name = ?, code = ?, semester = ?, instructor = ?, description = ?, term = ?, updated_at = ?
      WHERE id = ?
    `);
    
    stmt.run(name, code, semester, instructor, description, term, Date.now(), req.params.id);
    
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id) as Project;
    res.json(project);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to update project');
  }
});

// Delete project
router.delete('/:id', (req: Request, res: Response) => {
  console.log('🗑️ DELETE /api/projects/:id - Deleting project');
  console.log('Project ID:', req.params.id);
  
  try {
    const db = getDatabase();
    const stmt = db.prepare('DELETE FROM projects WHERE id = ?');
    console.log('✓ Executing DELETE...');
    const result = stmt.run(req.params.id);
    console.log('✓ Delete result:', result);
    
    if (result.changes === 0) {
      console.log('❌ No project found with that ID');
      throw new AppError(404, 'Project not found');
    }
    
    console.log('✅ Project deleted successfully');
    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error('❌ Error deleting project:', error);
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to delete project');
  }
});

// Get project statistics
router.get('/:id/stats', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const projectId = req.params.id;
    
    const topicCount = db.prepare('SELECT COUNT(*) as count FROM topics WHERE project_id = ?').get(projectId) as any;
    const fileCount = db.prepare('SELECT COUNT(*) as count FROM files WHERE project_id = ?').get(projectId) as any;
    const chatCount = db.prepare('SELECT COUNT(*) as count FROM chats WHERE project_id = ?').get(projectId) as any;
    const totalCost = db.prepare('SELECT SUM(cost) as total FROM usage_logs WHERE project_id = ?').get(projectId) as any;
    
    console.log('📊 Stats query results:', { topicCount, fileCount, chatCount, totalCost });
    
    res.json({
      topics: topicCount?.count || topicCount?.['COUNT(*)'] || 0,
      files: fileCount?.count || fileCount?.['COUNT(*)'] || 0,
      chats: chatCount?.count || chatCount?.['COUNT(*)'] || 0,
      totalCost: totalCost?.total || totalCost?.['SUM(cost)'] || 0
    });
  } catch (error) {
    console.error('❌ Error fetching stats:', error);
    throw new AppError(500, 'Failed to fetch project statistics');
  }
});

export default router;



