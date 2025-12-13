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

export async function getRelevantContext(projectId: string, query: string, limit: number = 5, topicId?: string): Promise<ContextSource[]> {
  const db = getDatabase();
  const sources: ContextSource[] = [];
  
  console.log(`🔍 Using keyword-based search for query: "${query.substring(0, 100)}..."`);
  if (topicId) {
    console.log(`📌 Topic-specific chat detected: ${topicId}`);
  }
  
  // Extract keywords from query
  const keywords = query.toLowerCase().match(/\b\w+\b/g) || [];
  const stopWords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'is', 'are', 'was', 'were', 'what', 'when', 'where', 'how', 'why', 'which']);
  const searchKeywords = keywords.filter(k => !stopWords.has(k) && k.length > 2);
  
  console.log(`📋 Search keywords: ${searchKeywords.join(', ')}`);
  
  // Check if query is asking about learning objectives or specific topics
  const queryLower = query.toLowerCase();
  const isLearningObjectivesQuery = /learning\s+objectives?|objectives?|learning\s+goals?|goals?|outcomes?/i.test(query);
  const topicMentions = queryLower.match(/topics?\s*(\d+[-–—]\s*\d+|\d+)|module\s*(\d+[-–—]\s*\d+|\d+)/gi);
  
  if (isLearningObjectivesQuery || topicMentions) {
    console.log(`📚 Query mentions learning objectives or specific topics - searching all topics`);
    
    // Get all topics for the project
    const allTopics = db.prepare('SELECT * FROM topics WHERE project_id = ? ORDER BY order_index').all(projectId) as any[];
    
    for (const topic of allTopics) {
      let shouldInclude = false;
      let matchReason = '';
      
      // If specific topic mentioned, check if this topic matches
      if (topicMentions) {
        const topicName = topic.name.toLowerCase();
        for (const mention of topicMentions) {
          if (topicName.includes(mention.toLowerCase()) || 
              mention.toLowerCase().includes(topicName)) {
            shouldInclude = true;
            matchReason = `matches mentioned topic: ${mention}`;
            break;
          }
        }
      }
      
      // If asking about learning objectives, search in the objectives
      if (isLearningObjectivesQuery && topic.learning_objectives) {
        const objectivesLower = topic.learning_objectives.toLowerCase();
        const matchCount = searchKeywords.filter(kw => objectivesLower.includes(kw)).length;
        if (matchCount >= 1 || shouldInclude) {
          shouldInclude = true;
          matchReason = matchReason || `${matchCount} keyword matches in learning objectives`;
        }
      }
      
      // Include this topic if it's relevant
      if (shouldInclude && topic.learning_objectives) {
        console.log(`  ✓ Including topic: ${topic.name} (${matchReason})`);
        sources.push({
          type: 'file',
          id: `topic-${topic.id}-objectives`,
          name: `${topic.name} - Learning Objectives`,
          content: `Topic: ${topic.name}\n\nLearning Objectives:\n${topic.learning_objectives}\n\n${topic.description || ''}`,
          relevance: 1.0
        });
      }
    }
  }
  
  // If this is a topic-specific chat, include that topic's learning objectives
  if (topicId) {
    const topic = db.prepare('SELECT * FROM topics WHERE id = ?').get(topicId) as any;
    if (topic && topic.learning_objectives) {
      // Check if already included
      const alreadyIncluded = sources.some(s => s.id === `topic-${topicId}-objectives`);
      if (!alreadyIncluded) {
        console.log(`📚 Including topic learning objectives for: ${topic.name}`);
        sources.push({
          type: 'file',
          id: `topic-${topicId}-objectives`,
          name: `${topic.name} - Learning Objectives`,
          content: `Topic: ${topic.name}\n\nLearning Objectives:\n${topic.learning_objectives}\n\n${topic.description || ''}`,
          relevance: 1.0
        });
      }
    }
  }
  
  // Check if this is a syllabus-only query (about grading, policies, schedule, etc.)
  const syllabusOnlyKeywords = ['grade', 'grading', 'graded', 'weight', 'weighting', 'weighted', 'breakdown', 'mark', 'marks', 'percent', 'percentage', 
    'exam', 'exams', 'test', 'tests', 'midterm', 'final', 'assignment', 'assignments', 'evaluation', 'evaluate', 'assess', 'assessment',
    'policy', 'policies', 'schedule', 'scheduled', 'deadline', 'deadlines', 'late', 'absence', 'attendance', 'prerequisite', 'prerequisites',
    'instructor', 'professor', 'office', 'hours', 'contact', 'email', 'textbook', 'textbooks', 'book', 'books', 'required', 'materials',
    'syllabus', 'outline', 'overview', 'description', 'worth', 'counted', 'counts'];
  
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
      CASE WHEN topic_id = ? THEN 0 ELSE 1 END,
      upload_date DESC
  `).all(projectId, topicId || null) as any[];
  
  console.log(`📁 Searching through ${files.length} files`);
  
  // Collect relevant topic IDs (either from chat context or mentioned in query)
  const relevantTopicIds = new Set<string>();
  if (topicId) {
    relevantTopicIds.add(topicId);
  }
  
  // If specific topics mentioned in query, find their IDs
  if (topicMentions) {
    const allTopics = db.prepare('SELECT * FROM topics WHERE project_id = ?').all(projectId) as any[];
    for (const topic of allTopics) {
      const topicName = topic.name.toLowerCase();
      for (const mention of topicMentions) {
        if (topicName.includes(mention.toLowerCase()) || mention.toLowerCase().includes(topicName)) {
          relevantTopicIds.add(topic.id);
          console.log(`📍 Found mentioned topic: ${topic.name}`);
        }
      }
    }
  }
  
  // Include files from relevant topics
  if (relevantTopicIds.size > 0) {
    for (const tId of relevantTopicIds) {
      const topicFiles = files.filter(f => f.topic_id === tId);
      console.log(`📁 Found ${topicFiles.length} files for relevant topic`);
      
      // Include all topic files (they're already relevant)
      for (const file of topicFiles) {
        console.log(`📄 Including topic file: ${file.original_name} (${file.extracted_text.length} chars)`);
        sources.push({
          type: 'file',
          id: file.id,
          name: file.original_name,
          content: file.extracted_text.substring(0, 8000), // More content for topic files
          relevance: 1.0
        });
      }
    }
  }
  
  // Include syllabus if it's a syllabus-only query OR if we don't have enough sources yet
  const syllabus = files.find(f => f.category === 'syllabus');
  if (syllabus && (isSyllabusQuery || sources.length < 2)) {
    console.log(`📋 Including syllabus: ${syllabus.original_name} (${syllabus.extracted_text.length} chars)`);
    sources.push({
      type: 'file',
      id: syllabus.id,
      name: syllabus.original_name,
      content: syllabus.extracted_text, // Send FULL syllabus
      relevance: isSyllabusQuery ? 1.0 : 0.7
    });
  }
  
  // If this is a syllabus-only query, return just the syllabus
  if (isSyllabusQuery && !topicId) {
    console.log(`✅ Returning ${sources.length} context sources (syllabus-focused)`);
    return sources;
  }
  
  // If we already have enough sources from topic files, return early
  if (topicId && sources.length >= limit) {
    console.log(`✅ Returning ${sources.length} context sources (topic-specific)`);
    return sources;
  }
  
  // Otherwise, score and add other relevant files based on keywords
  const alreadyIncludedIds = new Set(sources.map(s => s.id));
  const remainingFiles = files.filter(f => 
    !alreadyIncludedIds.has(f.id) && 
    f.category !== 'syllabus' && 
    (!topicId || f.topic_id !== topicId) // Exclude already-added topic files
  );
  
  const scoredFiles = remainingFiles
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
    .filter(item => item.score >= (topicId ? 3 : 10)) // Lower threshold (3) for topic chats
    .sort((a, b) => b.score - a.score);
  
  const threshold = topicId ? 3 : 10;
  console.log(`📊 Found ${scoredFiles.length} other files with keyword matches (score >= ${threshold})`);
  
  // Add other relevant files (up to limit)
  const remainingSlots = limit - sources.length;
  const otherFiles = scoredFiles.slice(0, remainingSlots);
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
    console.log(`📄 No additional files meet the relevance threshold (score >= ${threshold})`);
  }
  
  console.log(`✅ Returning ${sources.length} context sources${topicId ? ' (topic-aware)' : ''}`);
  
  return sources;
}

// Note: getContextText removed - context is now included directly in ContextSource.content



