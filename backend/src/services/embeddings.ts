import { getDatabase } from '../database/setup';
import { ContextSource } from '../types';
import { splitIntoChunks } from './file-processor';
import path from 'path';
import fs from 'fs';

// Simple keyword-based search - no external dependencies
export async function generateEmbeddings(fileId: string, text: string, projectId: string): Promise<void> {
  try {
    const db = getDatabase();
    console.log(`✅ File indexed for search: ${fileId} (${text.length} chars)`);
    
    // Mark as completed - we're using direct text search instead of embeddings
    db.prepare('UPDATE files SET embedding_status = ? WHERE id = ?').run('completed', fileId);
  } catch (error) {
    console.error('❌ Error indexing file:', error);
    const db = getDatabase();
    db.prepare('UPDATE files SET embedding_status = ? WHERE id = ?').run('failed', fileId);
  }
}

export async function getRelevantContext(projectId: string, query: string, limit: number = 5): Promise<ContextSource[]> {
  const db = getDatabase();
  const sources: ContextSource[] = [];
  
  console.log(`🔍 Using keyword-based search for query: "${query.substring(0, 100)}..."`);
  
  // Extract keywords from query
  const keywords = query.toLowerCase().match(/\b\w+\b/g) || [];
  const stopWords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'is', 'are', 'was', 'were', 'what', 'when', 'where', 'how', 'why', 'which']);
  const searchKeywords = keywords.filter(k => !stopWords.has(k) && k.length > 2);
  
  console.log(`📋 Search keywords: ${searchKeywords.join(', ')}`);
  
  // Check if this is a syllabus-only query (about grading, policies, schedule, etc.)
  const syllabusOnlyKeywords = ['grade', 'grading', 'graded', 'weight', 'weighting', 'weighted', 'breakdown', 'mark', 'marks', 'percent', 'percentage', 
    'exam', 'exams', 'test', 'tests', 'midterm', 'final', 'assignment', 'assignments', 'evaluation', 'evaluate', 'assess', 'assessment',
    'policy', 'policies', 'schedule', 'scheduled', 'deadline', 'deadlines', 'late', 'absence', 'attendance', 'prerequisite', 'prerequisites',
    'instructor', 'professor', 'office', 'hours', 'contact', 'email', 'textbook', 'textbooks', 'book', 'books', 'required', 'materials',
    'syllabus', 'outline', 'overview', 'description', 'objectives', 'goals', 'outcomes', 'worth', 'counted', 'counts'];
  
  const isSyllabusQuery = searchKeywords.some(kw => syllabusOnlyKeywords.includes(kw));
  
  if (isSyllabusQuery) {
    const matchedKeywords = searchKeywords.filter(kw => syllabusOnlyKeywords.includes(kw));
    console.log(`📋 Detected syllabus-only query (matched: ${matchedKeywords.join(', ')}) - returning only syllabus`);
  }
  
  // Get all files for the project
  const files = db.prepare(`
    SELECT * FROM files 
    WHERE project_id = ? AND extracted_text IS NOT NULL AND extracted_text != ''
    ORDER BY 
      CASE WHEN category = 'syllabus' THEN 0 ELSE 1 END,
      upload_date DESC
  `).all(projectId) as any[];
  
  console.log(`📁 Searching through ${files.length} files`);
  
  // Always include syllabus first if it exists
  const syllabus = files.find(f => f.category === 'syllabus');
  if (syllabus) {
    console.log(`📋 Including syllabus: ${syllabus.original_name} (${syllabus.extracted_text.length} chars)`);
    sources.push({
      type: 'file',
      id: syllabus.id,
      name: syllabus.original_name,
      content: syllabus.extracted_text, // Send FULL syllabus
      relevance: 1.0
    });
  }
  
  // If this is a syllabus-only query, return just the syllabus
  if (isSyllabusQuery) {
    console.log(`✅ Returning ${sources.length} context source (syllabus only)`);
    return sources;
  }
  
  // Otherwise, score and add other relevant files
  const scoredFiles = files
    .filter(f => f.category !== 'syllabus') // Exclude syllabus (already added)
    .map(file => {
      const text = file.extracted_text.toLowerCase();
      let score = 0;
      
      // Count keyword occurrences
      for (const keyword of searchKeywords) {
        const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
        const matches = text.match(regex);
        if (matches) {
          score += matches.length;
        }
      }
      
      return { file, score };
    })
    .filter(item => item.score >= 10) // Require at least 10 keyword matches to be considered relevant
    .sort((a, b) => b.score - a.score);
  
  console.log(`📊 Found ${scoredFiles.length} other files with strong keyword matches (score >= 10)`);
  
  // Add other relevant files (up to limit - 1, since syllabus already added)
  const otherFiles = scoredFiles.slice(0, limit - 1);
  if (otherFiles.length > 0) {
    console.log(`📄 Including ${otherFiles.length} additional files based on keyword relevance:`);
    for (const item of otherFiles) {
      console.log(`  - ${item.file.original_name} (score: ${item.score}, ${item.file.extracted_text.length} chars)`);
      sources.push({
        type: 'file',
        id: item.file.id,
        name: item.file.original_name,
        content: item.file.extracted_text.substring(0, 5000),
        relevance: item.score / (scoredFiles[0]?.score || 1)
      });
    }
  } else {
    console.log(`📄 No additional files meet the relevance threshold (score >= 10)`);
  }
  
  console.log(`✅ Returning ${sources.length} context sources (${sources.length === 1 ? 'syllabus only' : 'syllabus + ' + (sources.length - 1) + ' files'})`);
  
  return sources;
}

// Note: getContextText removed - context is now included directly in ContextSource.content



