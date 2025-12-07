import { Router, Request, Response } from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';
import { getDatabase } from '../database/setup';
import { AppError } from '../middleware/errorHandler';
import { File } from '../types';
import { extractTextFromFile } from '../services/file-processor';
import { generateEmbeddings } from '../services/embeddings';

const router = Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = process.env.UPLOAD_DIR || './uploads';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE || '52428800') // 50MB default
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'text/plain',
      'text/markdown',
      'image/png',
      'image/jpeg',
      'image/jpg'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});

// Get all files for a project
router.get('/project/:projectId', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const files = db.prepare(`
      SELECT * FROM files 
      WHERE project_id = ? 
      ORDER BY upload_date DESC
    `).all(req.params.projectId) as File[];
    
    res.json(files);
  } catch (error) {
    throw new AppError(500, 'Failed to fetch files');
  }
});

// Get files for a topic
router.get('/topic/:topicId', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const files = db.prepare(`
      SELECT * FROM files 
      WHERE topic_id = ? 
      ORDER BY upload_date DESC
    `).all(req.params.topicId) as File[];
    
    res.json(files);
  } catch (error) {
    throw new AppError(500, 'Failed to fetch files');
  }
});

// Upload file
router.post('/upload', upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      throw new AppError(400, 'No file uploaded');
    }
    
    const { project_id, topic_id, assignment_id, category } = req.body;
    
    if (!project_id) {
      throw new AppError(400, 'Project ID is required');
    }
    
    const db = getDatabase();
    const id = uuidv4();
    const now = Date.now();
    
    // Move file to organized directory structure
    const uploadDir = process.env.UPLOAD_DIR || './uploads';
    let targetDir = path.join(uploadDir, project_id);
    
    if (category === 'syllabus') {
      targetDir = path.join(targetDir, 'syllabus');
    } else if (topic_id) {
      targetDir = path.join(targetDir, 'topics', topic_id);
    } else if (assignment_id) {
      targetDir = path.join(targetDir, 'assignments', assignment_id);
    } else {
      targetDir = path.join(targetDir, 'resources');
    }
    
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }
    
    const targetPath = path.join(targetDir, req.file.filename);
    fs.renameSync(req.file.path, targetPath);
    
    // Extract text from file
    let extractedText = '';
    let pageCount: number | undefined;
    
    try {
      console.log(`📄 Extracting text from ${req.file.originalname} (${req.file.mimetype})`);
      const extracted = await extractTextFromFile(targetPath, req.file.mimetype);
      extractedText = extracted.text;
      pageCount = extracted.pageCount;
      
      console.log(`✅ Extracted ${extractedText.length} characters from ${req.file.originalname}`);
      if (extractedText.length > 0) {
        console.log(`First 500 chars: ${extractedText.substring(0, 500)}...`);
        
        // Check for common grading-related keywords
        const keywords = ['grade', 'grading', 'weight', 'percent', '%', 'mark', 'assessment', 'evaluation', 'exam', 'assignment'];
        const foundKeywords = keywords.filter(kw => extractedText.toLowerCase().includes(kw));
        if (foundKeywords.length > 0) {
          console.log(`📊 Found grading-related keywords: ${foundKeywords.join(', ')}`);
          
          // Try to find and show the grading section
          const gradingMatch = extractedText.match(/.{0,300}(?:grade|grading|weight|assessment|evaluation).{0,300}/i);
          if (gradingMatch) {
            console.log(`📋 Grading section preview:\n${gradingMatch[0]}`);
          }
        } else {
          console.warn(`⚠️ No grading-related keywords found in extracted text`);
        }
      } else {
        console.warn(`⚠️ No text extracted from ${req.file.originalname}`);
      }
    } catch (error) {
      console.error('❌ Text extraction error:', error);
    }
    
    const stmt = db.prepare(`
      INSERT INTO files (id, project_id, topic_id, assignment_id, file_type, category, original_name, stored_name, 
                        file_path, file_size, mime_type, page_count, extracted_text, upload_date, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id,
      project_id,
      topic_id || null,
      assignment_id || null,
      path.extname(req.file.originalname),
      category || 'other',
      req.file.originalname,
      req.file.filename,
      targetPath,
      req.file.size,
      req.file.mimetype,
      pageCount || null,
      extractedText,
      now,
      now
    );
    
    const file = db.prepare('SELECT * FROM files WHERE id = ?').get(id) as File;
    
    // Generate embeddings asynchronously
    if (extractedText) {
      generateEmbeddings(id, extractedText, project_id).catch(err => {
        console.error('Embedding generation error:', err);
      });
    }
    
    res.status(201).json(file);
  } catch (error) {
    console.error('❌ File upload error:', error);
    console.error('Error details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      file: req.file?.originalname,
      project_id: req.body.project_id,
    });
    if (error instanceof AppError) throw error;
    throw new AppError(500, `Failed to upload file: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
});

// Delete file
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const file = db.prepare('SELECT * FROM files WHERE id = ?').get(req.params.id) as File;
    
    if (!file) {
      throw new AppError(404, 'File not found');
    }
    
    // Delete physical file
    if (fs.existsSync(file.file_path)) {
      fs.unlinkSync(file.file_path);
    }
    
    // Delete from database
    db.prepare('DELETE FROM files WHERE id = ?').run(req.params.id);
    
    res.json({ message: 'File deleted successfully' });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to delete file');
  }
});

// Download file
router.get('/download/:id', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const file = db.prepare('SELECT * FROM files WHERE id = ?').get(req.params.id) as File;
    
    if (!file) {
      throw new AppError(404, 'File not found');
    }
    
    if (!fs.existsSync(file.file_path)) {
      throw new AppError(404, 'File not found on disk');
    }
    
    res.download(file.file_path, file.original_name);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to download file');
  }
});

// Delete file
router.delete('/:fileId', async (req: Request, res: Response) => {
  try {
    const { fileId } = req.params;
    const db = getDatabase();
    
    const file = db.prepare('SELECT * FROM files WHERE id = ?').get(fileId) as File;
    
    if (!file) {
      throw new AppError(404, 'File not found');
    }
    
    // Delete physical file
    if (fs.existsSync(file.file_path)) {
      fs.unlinkSync(file.file_path);
      console.log(`🗑️ Deleted physical file: ${file.file_path}`);
    }
    
    // Delete from database
    db.prepare('DELETE FROM files WHERE id = ?').run(fileId);
    console.log(`✅ Deleted file from database: ${file.original_name}`);
    
    // TODO: Delete embeddings from ChromaDB if they exist
    
    res.json({ success: true, message: 'File deleted successfully' });
  } catch (error) {
    console.error('❌ File deletion error:', error);
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to delete file');
  }
});

export default router;



