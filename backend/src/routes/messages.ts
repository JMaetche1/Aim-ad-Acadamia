import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database/setup';
import { AppError } from '../middleware/errorHandler';
import { Message } from '../types';
import { getAIService } from '../services/ai';
import { getRelevantContext } from '../services/embeddings';
import { trackUsage } from '../services/cost-tracking';

const router = Router();

// Get all messages for a chat
router.get('/chat/:chatId', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const messages = db.prepare(`
      SELECT * FROM messages 
      WHERE chat_id = ? 
      ORDER BY created_at ASC
    `).all(req.params.chatId) as Message[];
    
    res.json(messages);
  } catch (error) {
    throw new AppError(500, 'Failed to fetch messages');
  }
});

// Send message and get AI response (streaming)
router.post('/', async (req: Request, res: Response) => {
  try {
    const { chat_id, content, project_id, search_articles, article_query } = req.body;
    
    if (!chat_id || !content) {
      throw new AppError(400, 'Chat ID and content are required');
    }
    
    const db = getDatabase();
    
    // Get chat info
    const chat = db.prepare('SELECT * FROM chats WHERE id = ?').get(chat_id);
    if (!chat) {
      throw new AppError(404, 'Chat not found');
    }
    
    // Save user message
    const userMessageId = uuidv4();
    const now = Date.now();
    
    db.prepare(`
      INSERT INTO messages (id, chat_id, role, content, created_at, input_tokens, output_tokens, cost)
      VALUES (?, ?, ?, ?, ?, 0, 0, 0)
    `).run(userMessageId, chat_id, 'user', content, now);
    
    // Get relevant context from course materials
    console.log(`🔍 Getting context for project ${project_id}, query: "${content.substring(0, 100)}..."`);
    
    // Check if this is a topic-specific chat
    const topicId = (chat as any).topic_id;
    let contextSources = await getRelevantContext(project_id, content, 5, topicId);
    console.log(`📚 Retrieved ${contextSources.length} context sources`);
    
    if (contextSources.length === 0) {
      console.warn(`⚠️ No context sources found! Checking database directly...`);
      // Try to get files directly from database as last resort
      const files = db.prepare(`
        SELECT * FROM files WHERE project_id = ? ORDER BY 
        CASE WHEN category = 'syllabus' THEN 0 ELSE 1 END, upload_date DESC LIMIT 5
      `).all(project_id) as any[];
      console.log(`Found ${files.length} files in database`);
      for (const file of files) {
        console.log(`  - ${file.original_name}: ${file.extracted_text?.length || 0} chars extracted`);
        if (file.extracted_text) {
          contextSources.push({
            type: 'file',
            id: file.id,
            name: file.original_name,
            content: file.extracted_text.substring(0, 4000),
            relevance: file.category === 'syllabus' ? 1.0 : 0.8
          });
        }
      }
    }
    
    console.log(`\n📤 Sending to AI:`);
    for (const source of contextSources) {
      console.log(`  ✓ ${source.name}: ${source.content?.length || 0} chars`);
      
      // Check if grading info is in the content being sent
      if (source.content) {
        const hasGradingInfo = /grade|grading|weight|percent|%|assessment|evaluation/i.test(source.content);
        if (hasGradingInfo) {
          console.log(`    → Contains grading-related content`);
          // Show a snippet of the grading section
          const gradingSnippet = source.content.match(/.{0,200}(?:grade|grading|weight|assessment|evaluation).{0,200}/i);
          if (gradingSnippet) {
            console.log(`    → Grading snippet: "${gradingSnippet[0].substring(0, 150)}..."`);
          }
        } else {
          console.log(`    ⚠️ No grading keywords found in this content`);
        }
      }
    }
    
    // Search for scholarly articles if enabled
    let articles: any[] = [];
    if (search_articles && article_query) {
      try {
        const axios = require('axios');
        const settings = db.prepare('SELECT * FROM api_settings WHERE id = 1').get() as any;
        
        if (settings?.serper_key) {
          // Decrypt Serper key
          const crypto = require('crypto');
          const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-key-change-in-production-32b';
          const decrypt = (text: string): string => {
            const parts = text.split(':');
            const iv = Buffer.from(parts.shift()!, 'hex');
            const encryptedText = Buffer.from(parts.join(':'), 'hex');
            const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY.padEnd(32, '0').slice(0, 32)), iv);
            let decrypted = decipher.update(encryptedText);
            decrypted = Buffer.concat([decrypted, decipher.final()]);
            return decrypted.toString();
          };
          
          const serperKey = decrypt(settings.serper_key);
          
          const response = await axios.post('https://google.serper.dev/scholar', {
            q: article_query,
            num: 5
          }, {
            headers: { 'X-API-KEY': serperKey, 'Content-Type': 'application/json' }
          });
          
          articles = response.data.organic || [];
          
          // Send articles to frontend
          res.write(`data: ${JSON.stringify({ type: 'articles', articles })}\n\n`);
          
          // Add articles to context
          articles.slice(0, 3).forEach((article: any) => {
            contextSources.push({
              type: 'file' as any,
              id: article.link || '',
              name: article.title || 'Scholarly Article',
              content: `${article.title}\n${article.snippet || ''}\nSource: ${article.link}`,
              relevance: 0.9
            });
          });
        }
      } catch (error) {
        console.error('Article search error:', error);
      }
    }
    
    // Get chat history
    const history = db.prepare(`
      SELECT role, content FROM messages 
      WHERE chat_id = ? 
      ORDER BY created_at ASC 
      LIMIT 20
    `).all(chat_id) as Array<{ role: string; content: string }>;
    
    // Set up SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    
    // Get AI service
    const aiService = await getAIService((chat as any).model);
    
    let fullResponse = '';
    let inputTokens = 0;
    let outputTokens = 0;
    
    // Stream response
    await aiService.streamChat(
      history.map(h => ({ role: h.role as any, content: h.content })),
      contextSources,
      (chunk) => {
        fullResponse += chunk;
        res.write(`data: ${JSON.stringify({ type: 'chunk', content: chunk })}\n\n`);
      },
      (tokens) => {
        inputTokens = tokens.input;
        outputTokens = tokens.output;
      }
    );
    
    // Save assistant message
    const assistantMessageId = uuidv4();
    const cost = aiService.calculateCost(inputTokens, outputTokens);
    
    const contextSourcesJson = JSON.stringify(contextSources.map(c => ({ type: c.type, id: c.id, name: c.name })));
    
    db.prepare(`
      INSERT INTO messages (id, chat_id, role, content, model, input_tokens, output_tokens, cost, context_sources, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(assistantMessageId, chat_id, 'assistant', fullResponse, (chat as any).model, inputTokens, outputTokens, cost, contextSourcesJson, Date.now());
    
    // Track usage
    await trackUsage({
      project_id,
      chat_id,
      message_id: assistantMessageId,
      model: (chat as any).model,
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      cost
    });
    
    // Update chat timestamp
    db.prepare('UPDATE chats SET updated_at = ? WHERE id = ?').run(Date.now(), chat_id);
    
    // Send completion event
    res.write(`data: ${JSON.stringify({ 
      type: 'complete', 
      message_id: assistantMessageId,
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      cost,
      context_sources: contextSources.map(c => ({ type: c.type, id: c.id, name: c.name }))
    })}\n\n`);
    
    res.end();
  } catch (error) {
    console.error('Message error:', error);
    if (error instanceof AppError) {
      res.write(`data: ${JSON.stringify({ type: 'error', message: error.message })}\n\n`);
    } else {
      res.write(`data: ${JSON.stringify({ type: 'error', message: 'Failed to process message' })}\n\n`);
    }
    res.end();
  }
});

export default router;



