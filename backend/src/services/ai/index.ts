import { getDatabase } from '../../database/setup';
import { OpenAIService } from './openai';
import { AnthropicService } from './anthropic';
import { GeminiService } from './gemini';
import { AIMessage, ContextSource } from '../../types';

export interface AIService {
  streamChat(
    history: AIMessage[],
    context: ContextSource[],
    onChunk: (chunk: string) => void,
    onTokenCount: (tokens: { input: number; output: number }) => void
  ): Promise<void>;
  
  generateCompletion(prompt: string, context?: string): Promise<string>;
  
  calculateCost(inputTokens: number, outputTokens: number): number;
}

export async function getAIService(model: string): Promise<AIService> {
  const db = getDatabase();
  const settings = db.prepare('SELECT * FROM api_settings WHERE id = 1').get() as any;
  
  if (!settings) {
    throw new Error('API settings not configured');
  }
  
  // Decrypt keys (they're stored encrypted)
  const crypto = require('crypto');
  const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-key-change-in-production-32b';
  const IV_LENGTH = 16;
  
  function decrypt(text: string): string {
    const parts = text.split(':');
    const iv = Buffer.from(parts.shift()!, 'hex');
    const encryptedText = Buffer.from(parts.join(':'), 'hex');
    const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY.padEnd(32, '0').slice(0, 32)), iv);
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString();
  }
  
  if (model.startsWith('gpt-')) {
    if (!settings.openai_key) {
      throw new Error('OpenAI API key not configured');
    }
    const apiKey = decrypt(settings.openai_key);
    return new OpenAIService(apiKey, model);
  } else if (model.startsWith('claude-')) {
    if (!settings.anthropic_key) {
      throw new Error('Anthropic API key not configured');
    }
    const apiKey = decrypt(settings.anthropic_key);
    return new AnthropicService(apiKey, model);
  } else if (model.startsWith('gemini-')) {
    if (!settings.gemini_key) {
      throw new Error('Gemini API key not configured');
    }
    const apiKey = decrypt(settings.gemini_key);
    return new GeminiService(apiKey, model);
  } else {
    throw new Error(`Unsupported model: ${model}`);
  }
}




