import { Router, Request, Response } from 'express';
import { getDatabase } from '../database/setup';
import { AppError } from '../middleware/errorHandler';
import { APISettings } from '../types';
import crypto from 'crypto';

const router = Router();

// Lazy-load encryption key when needed (not at module import time)
function getEncryptionKey(): string {
  return process.env.ENCRYPTION_KEY || 'default-key-change-in-production-32b';
}

const IV_LENGTH = 16;

function encrypt(text: string): string {
  const ENCRYPTION_KEY = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY.padEnd(32, '0').slice(0, 32)), iv);
  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return iv.toString('hex') + ':' + encrypted.toString('hex');
}

function decrypt(text: string): string {
  const ENCRYPTION_KEY = getEncryptionKey();
  const parts = text.split(':');
  const iv = Buffer.from(parts.shift()!, 'hex');
  const encryptedText = Buffer.from(parts.join(':'), 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY.padEnd(32, '0').slice(0, 32)), iv);
  let decrypted = decipher.update(encryptedText);
  decrypted = Buffer.concat([decrypted, decipher.final()]);
  return decrypted.toString();
}

// Mask API key - show only last 4 characters for security
function maskApiKey(key: string): string {
  if (key.length <= 8) return '••••••••';
  return `${key.substring(0, 3)}...${key.substring(key.length - 4)}`;
}

// Get API settings (NEVER return actual keys - only masked versions)
router.get('/', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const settings = db.prepare('SELECT * FROM api_settings WHERE id = 1').get() as APISettings;
    
    if (!settings) {
      res.json({
        id: 1,
        openai_key: '',
        anthropic_key: '',
        gemini_key: '',
        serper_key: '',
        default_model: 'gpt-5',
        openai_key_set: false,
        anthropic_key_set: false,
        gemini_key_set: false,
        serper_key_set: false,
        updated_at: Date.now()
      });
      return;
    }
    
    // Return masked keys and status (NEVER return actual decrypted keys)
    const response = {
      id: settings.id,
      openai_key: settings.openai_key ? maskApiKey(decrypt(settings.openai_key)) : '',
      anthropic_key: settings.anthropic_key ? maskApiKey(decrypt(settings.anthropic_key)) : '',
      gemini_key: settings.gemini_key ? maskApiKey(decrypt(settings.gemini_key)) : '',
      serper_key: settings.serper_key ? maskApiKey(decrypt(settings.serper_key)) : '',
      default_model: settings.default_model || 'gpt-5',
      openai_key_set: !!settings.openai_key,
      anthropic_key_set: !!settings.anthropic_key,
      gemini_key_set: !!settings.gemini_key,
      serper_key_set: !!settings.serper_key,
      updated_at: settings.updated_at
    };
    
    res.json(response);
  } catch (error) {
    throw new AppError(500, 'Failed to fetch API settings');
  }
});

// Update API settings
router.put('/', (req: Request, res: Response) => {
  try {
    const { openai_key, anthropic_key, gemini_key, serper_key, default_model } = req.body;
    const db = getDatabase();
    
    // Get existing settings to preserve keys that weren't updated
    const existing = db.prepare('SELECT * FROM api_settings WHERE id = 1').get() as any;
    
    // Check if key is masked (contains "...") - if so, don't update it
    const isMasked = (key: string) => key && key.includes('...');
    
    // Only encrypt and update if key is provided and not masked
    const encrypted = {
      openai_key: (openai_key && !isMasked(openai_key)) ? encrypt(openai_key) : existing?.openai_key || null,
      anthropic_key: (anthropic_key && !isMasked(anthropic_key)) ? encrypt(anthropic_key) : existing?.anthropic_key || null,
      gemini_key: (gemini_key && !isMasked(gemini_key)) ? encrypt(gemini_key) : existing?.gemini_key || null,
      serper_key: (serper_key && !isMasked(serper_key)) ? encrypt(serper_key) : existing?.serper_key || null,
      default_model: default_model || existing?.default_model || 'gpt-5',
      updated_at: Date.now()
    };
    
    const stmt = db.prepare(`
      UPDATE api_settings 
      SET openai_key = ?, anthropic_key = ?, gemini_key = ?, serper_key = ?, default_model = ?, updated_at = ?
      WHERE id = 1
    `);
    
    stmt.run(encrypted.openai_key, encrypted.anthropic_key, encrypted.gemini_key, encrypted.serper_key, encrypted.default_model, encrypted.updated_at);
    
    res.json({ 
      message: 'API settings updated successfully',
      openai_key_set: !!encrypted.openai_key,
      anthropic_key_set: !!encrypted.anthropic_key,
      gemini_key_set: !!encrypted.gemini_key,
      serper_key_set: !!encrypted.serper_key
    });
  } catch (error) {
    console.error('Settings update error:', error);
    throw new AppError(500, 'Failed to update API settings');
  }
});

// Test API key
router.post('/test', async (req: Request, res: Response) => {
  try {
    const { provider, api_key } = req.body;
    
    if (!provider || !api_key) {
      throw new AppError(400, 'Provider and API key are required');
    }
    
    // Simple validation - try to make a minimal API call
    let isValid = false;
    let error = '';
    
    try {
      if (provider === 'openai') {
        const OpenAI = require('openai').default;
        const client = new OpenAI({ apiKey: api_key });
        await client.models.list();
        isValid = true;
      } else if (provider === 'anthropic') {
        const Anthropic = require('@anthropic-ai/sdk').default;
        const client = new Anthropic({ apiKey: api_key });
        // Anthropic doesn't have a simple test endpoint, so we'll just validate the key format
        isValid = api_key.startsWith('sk-ant-');
      } else if (provider === 'gemini') {
        const { GoogleGenerativeAI } = require('@google/generative-ai');
        const genAI = new GoogleGenerativeAI(api_key);
        const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
        await model.generateContent('test');
        isValid = true;
      }
    } catch (err: any) {
      error = err.message;
    }
    
    res.json({ valid: isValid, error });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to test API key');
  }
});

export default router;



