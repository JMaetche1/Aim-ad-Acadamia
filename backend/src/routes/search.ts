import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database/setup';
import { AppError } from '../middleware/errorHandler';
import { searchScholarlyArticles } from '../services/serper';

const router = Router();

// Search scholarly articles
router.post('/articles', async (req: Request, res: Response) => {
  try {
    const { query, dateFrom, dateTo } = req.body;
    
    if (!query) {
      throw new AppError(400, 'Search query is required');
    }
    
    const results = await searchScholarlyArticles(query, { dateFrom, dateTo });
    res.json(results);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to search articles');
  }
});

// Save article to project
router.post('/articles/save', (req: Request, res: Response) => {
  try {
    const { project_id, title, authors, abstract, url, publication_date, source } = req.body;
    
    if (!project_id || !title) {
      throw new AppError(400, 'Project ID and title are required');
    }
    
    const db = getDatabase();
    const id = uuidv4();
    
    const stmt = db.prepare(`
      INSERT INTO scholarly_articles (id, project_id, title, authors, abstract, url, publication_date, source, saved_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(id, project_id, title, authors || null, abstract || null, url || null, publication_date || null, source || null, Date.now());
    
    const article = db.prepare('SELECT * FROM scholarly_articles WHERE id = ?').get(id);
    res.status(201).json(article);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to save article');
  }
});

// Get saved articles for a project
router.get('/articles/project/:projectId', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const articles = db.prepare(`
      SELECT * FROM scholarly_articles 
      WHERE project_id = ? 
      ORDER BY saved_at DESC
    `).all(req.params.projectId);
    
    res.json(articles);
  } catch (error) {
    throw new AppError(500, 'Failed to fetch articles');
  }
});

// Delete saved article
router.delete('/articles/:id', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const stmt = db.prepare('DELETE FROM scholarly_articles WHERE id = ?');
    const result = stmt.run(req.params.id);
    
    if (result.changes === 0) {
      throw new AppError(404, 'Article not found');
    }
    
    res.json({ message: 'Article deleted successfully' });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to delete article');
  }
});

export default router;



