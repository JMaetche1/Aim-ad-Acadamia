import initSqlJs, { Database as SqlJsDatabase } from 'sql.js';
import fs from 'fs';
import path from 'path';

const DB_PATH = process.env.DATABASE_PATH || './data/database.db';

let db: SqlJsDatabase | null = null;
let SQL: any = null;

export async function initializeSQL() {
  if (!SQL) {
    SQL = await initSqlJs();
  }
  return SQL;
}

// Wrapper class to make sql.js work like better-sqlite3
class DatabaseWrapper {
  private db: SqlJsDatabase;

  constructor(db: SqlJsDatabase) {
    this.db = db;
  }

  prepare(sql: string): StatementWrapper {
    return new StatementWrapper(this.db, sql);
  }

  exec(sql: string): void {
    this.db.exec(sql);
    this.save();
  }

  save(): void {
    const data = this.db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
  }

  close(): void {
    this.save();
    this.db.close();
  }
}

class StatementWrapper {
  private db: SqlJsDatabase;
  private sql: string;

  constructor(db: SqlJsDatabase, sql: string) {
    this.db = db;
    this.sql = sql;
  }

  run(...params: any[]) {
    try {
      const stmt = this.db.prepare(this.sql);
      
      // Bind parameters if provided
      if (params.length > 0) {
        stmt.bind(params);
      }
      
      stmt.step();
      const changes = this.db.getRowsModified();
      stmt.free();
      
      // Save database after write operation
      console.log('💾 Saving database to disk...');
      const data = this.db.export();
      const buffer = Buffer.from(data);
      fs.writeFileSync(DB_PATH, buffer);
      console.log('✅ Database saved! File size:', buffer.length);
      
      return { changes };
    } catch (error) {
      console.error('❌ SQL Error in run():', error);
      console.error('  SQL:', this.sql);
      console.error('  Params:', params);
      throw error;
    }
  }

  get(...params: any[]) {
    try {
      const stmt = this.db.prepare(this.sql);
      
      if (params.length > 0) {
        stmt.bind(params);
      }
      
      if (stmt.step()) {
        const row: any = {};
        const columns = stmt.getColumnNames();
        const values = stmt.get();
        for (let i = 0; i < columns.length; i++) {
          row[columns[i]] = values[i];
        }
        stmt.free();
        return row;
      }
      
      stmt.free();
      return undefined;
    } catch (error) {
      console.error('❌ SQL Error in get():', error);
      console.error('  SQL:', this.sql);
      console.error('  Params:', params);
      throw error;
    }
  }

  all(...params: any[]) {
    try {
      const stmt = this.db.prepare(this.sql);
      
      if (params.length > 0) {
        stmt.bind(params);
      }
      
      const results: any[] = [];
      while (stmt.step()) {
        const row: any = {};
        const columns = stmt.getColumnNames();
        const values = stmt.get();
        for (let i = 0; i < columns.length; i++) {
          row[columns[i]] = values[i];
        }
        results.push(row);
      }
      
      stmt.free();
      return results;
    } catch (error) {
      console.error('❌ SQL Error in all():', error);
      console.error('  SQL:', this.sql);
      console.error('  Params:', params);
      throw error;
    }
  }
}

let dbWrapper: DatabaseWrapper | null = null;

export function getDatabase(): DatabaseWrapper {
  if (!dbWrapper) {
    throw new Error('Database not initialized. Call setupDatabase() first.');
  }
  return dbWrapper;
}

export async function setupDatabase(): Promise<void> {
  // Initialize SQL.js
  await initializeSQL();
  
  // Ensure data directory exists
  const dataDir = path.dirname(DB_PATH);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  // Load existing database or create new one
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  // Create wrapper
  dbWrapper = new DatabaseWrapper(db);

  // Read and execute schema
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf-8');
  
  // Execute schema statements
  dbWrapper.exec(schema);
  
  // Run migrations
  try {
    // Add topic_id to chats table if it doesn't exist
    const tableInfo = db.exec("PRAGMA table_info(chats)");
    const hasTopicId = tableInfo.some((result: any) => 
      result.values.some((row: any) => row[1] === 'topic_id')
    );
    
    if (!hasTopicId) {
      console.log('🔄 Running migration: Adding topic_id to chats table');
      dbWrapper.exec('ALTER TABLE chats ADD COLUMN topic_id TEXT');
      console.log('✅ Migration completed');
    }
  } catch (error) {
    console.log('ℹ️ Migrations skipped or already applied');
  }
  
  console.log('✅ Database initialized successfully');
}

export function saveDatabase(): void {
  if (dbWrapper) {
    dbWrapper.save();
  }
}

export function closeDatabase(): void {
  if (dbWrapper) {
    dbWrapper.close();
    dbWrapper = null;
    db = null;
  }
}
