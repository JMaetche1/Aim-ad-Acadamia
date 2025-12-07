import axios from 'axios';
import { getDatabase } from '../database/setup';

export interface ScholarlyArticle {
  title: string;
  authors?: string;
  abstract?: string;
  url?: string;
  publication_date?: string;
  source?: string;
}

export async function searchScholarlyArticles(
  query: string,
  options?: { dateFrom?: string; dateTo?: string }
): Promise<ScholarlyArticle[]> {
  try {
    const db = getDatabase();
    const settings = db.prepare('SELECT serper_key FROM api_settings WHERE id = 1').get() as any;
    
    if (!settings || !settings.serper_key) {
      throw new Error('Serper API key not configured');
    }
    
    // Decrypt key
    const crypto = require('crypto');
    const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-key-change-in-production-32b';
    
    function decrypt(text: string): string {
      const parts = text.split(':');
      const iv = Buffer.from(parts.shift()!, 'hex');
      const encryptedText = Buffer.from(parts.join(':'), 'hex');
      const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY.padEnd(32, '0').slice(0, 32)), iv);
      let decrypted = decipher.update(encryptedText);
      decrypted = Buffer.concat([decrypted, decipher.final()]);
      return decrypted.toString();
    }
    
    const apiKey = decrypt(settings.serper_key);
    
    // Build search query for scholarly articles
    let searchQuery = `${query} site:scholar.google.com OR site:arxiv.org OR site:researchgate.net`;
    
    if (options?.dateFrom || options?.dateTo) {
      searchQuery += ' ';
      if (options.dateFrom) searchQuery += `after:${options.dateFrom} `;
      if (options.dateTo) searchQuery += `before:${options.dateTo}`;
    }
    
    const response = await axios.post(
      'https://google.serper.dev/search',
      {
        q: searchQuery,
        num: 10
      },
      {
        headers: {
          'X-API-KEY': apiKey,
          'Content-Type': 'application/json'
        }
      }
    );
    
    const articles: ScholarlyArticle[] = [];
    
    if (response.data.organic) {
      for (const result of response.data.organic) {
        articles.push({
          title: result.title,
          abstract: result.snippet,
          url: result.link,
          source: result.source || 'Unknown'
        });
      }
    }
    
    return articles;
  } catch (error) {
    console.error('Serper search error:', error);
    throw new Error('Failed to search scholarly articles');
  }
}




