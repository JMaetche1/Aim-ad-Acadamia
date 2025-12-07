import { Router, Request, Response } from 'express';
import { getDatabase } from '../database/setup';
import { AppError } from '../middleware/errorHandler';
import { UsageLog } from '../types';

const router = Router();

// Get usage statistics for a project
router.get('/project/:projectId', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const { startDate, endDate } = req.query;
    
    let query = 'SELECT * FROM usage_logs WHERE project_id = ?';
    const params: any[] = [req.params.projectId];
    
    if (startDate) {
      query += ' AND timestamp >= ?';
      params.push(parseInt(startDate as string));
    }
    
    if (endDate) {
      query += ' AND timestamp <= ?';
      params.push(parseInt(endDate as string));
    }
    
    query += ' ORDER BY timestamp DESC';
    
    const logs = db.prepare(query).all(...params) as UsageLog[];
    
    // Calculate totals
    const totalTokens = logs.reduce((sum, log) => sum + log.input_tokens + log.output_tokens, 0);
    const totalCost = logs.reduce((sum, log) => sum + log.cost, 0);
    
    // Group by model
    const byModel: Record<string, { count: number; tokens: number; cost: number }> = {};
    logs.forEach(log => {
      if (!byModel[log.model]) {
        byModel[log.model] = { count: 0, tokens: 0, cost: 0 };
      }
      byModel[log.model].count++;
      byModel[log.model].tokens += log.input_tokens + log.output_tokens;
      byModel[log.model].cost += log.cost;
    });
    
    res.json({
      logs,
      summary: {
        totalRequests: logs.length,
        totalTokens,
        totalCost,
        byModel
      }
    });
  } catch (error) {
    throw new AppError(500, 'Failed to fetch usage statistics');
  }
});

// Get usage statistics for a chat
router.get('/chat/:chatId', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const logs = db.prepare(`
      SELECT * FROM usage_logs 
      WHERE chat_id = ? 
      ORDER BY timestamp DESC
    `).all(req.params.chatId) as UsageLog[];
    
    const totalTokens = logs.reduce((sum, log) => sum + log.input_tokens + log.output_tokens, 0);
    const totalCost = logs.reduce((sum, log) => sum + log.cost, 0);
    
    res.json({
      logs,
      summary: {
        totalRequests: logs.length,
        totalTokens,
        totalCost
      }
    });
  } catch (error) {
    throw new AppError(500, 'Failed to fetch usage statistics');
  }
});

// Get overall usage statistics
router.get('/overall', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const { startDate, endDate } = req.query;
    
    let query = 'SELECT * FROM usage_logs WHERE 1=1';
    const params: any[] = [];
    
    if (startDate) {
      query += ' AND timestamp >= ?';
      params.push(parseInt(startDate as string));
    }
    
    if (endDate) {
      query += ' AND timestamp <= ?';
      params.push(parseInt(endDate as string));
    }
    
    query += ' ORDER BY timestamp DESC';
    
    const logs = db.prepare(query).all(...params) as UsageLog[];
    
    const totalTokens = logs.reduce((sum, log) => sum + log.input_tokens + log.output_tokens, 0);
    const totalCost = logs.reduce((sum, log) => sum + log.cost, 0);
    
    // Group by date
    const byDate: Record<string, { tokens: number; cost: number; requests: number }> = {};
    logs.forEach(log => {
      const date = new Date(log.timestamp).toISOString().split('T')[0];
      if (!byDate[date]) {
        byDate[date] = { tokens: 0, cost: 0, requests: 0 };
      }
      byDate[date].tokens += log.input_tokens + log.output_tokens;
      byDate[date].cost += log.cost;
      byDate[date].requests++;
    });
    
    res.json({
      summary: {
        totalRequests: logs.length,
        totalTokens,
        totalCost,
        byDate
      }
    });
  } catch (error) {
    throw new AppError(500, 'Failed to fetch usage statistics');
  }
});

export default router;




