import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database/setup';

export interface UsageData {
  project_id?: string;
  chat_id?: string;
  message_id?: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  cost: number;
}

export async function trackUsage(data: UsageData): Promise<void> {
  const db = getDatabase();
  const id = uuidv4();
  
  const stmt = db.prepare(`
    INSERT INTO usage_logs (id, project_id, chat_id, message_id, model, input_tokens, output_tokens, cost, timestamp)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  stmt.run(
    id,
    data.project_id,
    data.chat_id || null,
    data.message_id || null,
    data.model,
    data.input_tokens,
    data.output_tokens,
    data.cost,
    Date.now()
  );
}



