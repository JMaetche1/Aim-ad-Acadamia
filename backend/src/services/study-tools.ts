import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database/setup';
import { getAIService } from './ai';
import { getRelevantContext, getContextText } from './embeddings';
import { trackUsage } from './cost-tracking';

export async function generateFlashcards(
  projectId: string,
  topicId: string | undefined,
  count: number,
  deckName?: string
): Promise<any[]> {
  const db = getDatabase();
  
  // Get project info
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId) as any;
  
  // Build context from topics and files
  let topicInfo = '';
  let learningObjectives = '';
  let topicFiles: any[] = [];
  
  if (topicId) {
    // Get specific topic
    const topic = db.prepare('SELECT * FROM topics WHERE id = ?').get(topicId) as any;
    if (topic) {
      topicInfo = `Topic: ${topic.name}\n${topic.description || ''}\n`;
      if (topic.learning_objectives) {
        learningObjectives = `Learning Objectives:\n${topic.learning_objectives}\n\n`;
      }
      // Get files for this topic
      topicFiles = db.prepare('SELECT * FROM files WHERE topic_id = ?').all(topicId) as any[];
    }
  } else {
    // Get all topics for the course
    const topics = db.prepare('SELECT * FROM topics WHERE project_id = ?').all(projectId) as any[];
    if (topics.length > 0) {
      topicInfo = `Course Topics:\n`;
      for (const topic of topics) {
        topicInfo += `- ${topic.name}: ${topic.description || ''}\n`;
        if (topic.learning_objectives) {
          learningObjectives += `\n${topic.name} - Learning Objectives:\n${topic.learning_objectives}\n`;
        }
      }
      // Get all files for the project
      topicFiles = db.prepare('SELECT * FROM files WHERE project_id = ?').all(projectId) as any[];
    }
  }
  
  // Build content from files
  let fileContent = '';
  for (const file of topicFiles.slice(0, 5)) { // Limit to 5 files to avoid token limits
    if (file.extracted_text) {
      fileContent += `\n### ${file.original_name}\n${file.extracted_text.substring(0, 3000)}\n`;
    }
  }
  
  // Generate flashcards using AI
  const aiService = await getAIService('gpt-5-mini'); // Use faster model for flashcard generation
  
  const prompt = `Generate ${count} high-quality flashcards for studying this university course material.

COURSE: ${project.name}

${topicInfo}

${learningObjectives}

COURSE MATERIALS:
${fileContent || 'Use general knowledge about the topic.'}

INSTRUCTIONS:
1. Focus on the learning objectives if provided
2. Create flashcards that test understanding, not just memorization
3. Use content from the provided course materials
4. Make questions clear and answers concise but complete

Create flashcards in JSON format:
[
  {
    "front": "Question or term",
    "back": "Answer or definition",
    "type": "question_answer"
  }
]

Return ONLY the JSON array, no other text.`;

  const response = await aiService.generateCompletion(prompt);
  
  // Estimate token usage for cost tracking
  const inputTokens = Math.ceil(prompt.length / 4); // Rough estimate: 4 chars per token
  const outputTokens = Math.ceil(response.length / 4);
  const cost = aiService.calculateCost(inputTokens, outputTokens);
  
  // Track usage
  await trackUsage({
    project_id: projectId,
    model: 'gpt-5-mini',
    input_tokens: inputTokens,
    output_tokens: outputTokens,
    cost,
    operation_type: 'flashcard_generation'
  });
  
  // Parse JSON response
  let flashcards;
  try {
    // Extract JSON from response (in case there's surrounding text)
    const jsonMatch = response.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      flashcards = JSON.parse(jsonMatch[0]);
    } else {
      throw new Error('No JSON found in response');
    }
  } catch (error) {
    console.error('Failed to parse flashcards:', error);
    throw new Error('Failed to generate flashcards');
  }
  
  // Save flashcards to database
  const savedFlashcards = [];
  for (const card of flashcards) {
    const id = uuidv4();
    
    // Convert undefined to null for SQL
    const topicIdValue = topicId || null;
    const deckNameValue = deckName || null;
    
    db.prepare(`
      INSERT INTO flashcards (id, project_id, topic_id, deck_name, front, back, type, created_at, mastery_level, review_count)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0)
    `).run(id, projectId, topicIdValue, deckNameValue, card.front, card.back, card.type || 'term_definition', Date.now());
    
    savedFlashcards.push(db.prepare('SELECT * FROM flashcards WHERE id = ?').get(id));
  }
  
  return savedFlashcards;
}

export async function generatePracticeTest(options: {
  project_id: string;
  topic_id?: string;
  title: string;
  question_count: number;
  difficulty: string;
  question_types: string[];
}): Promise<any> {
  const db = getDatabase();
  
  // Get project info
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(options.project_id) as any;
  
  // Build context from topics and files
  let topicInfo = '';
  let learningObjectives = '';
  let topicFiles: any[] = [];
  
  if (options.topic_id) {
    const topic = db.prepare('SELECT * FROM topics WHERE id = ?').get(options.topic_id) as any;
    if (topic) {
      topicInfo = `Topic: ${topic.name}\n${topic.description || ''}\n`;
      if (topic.learning_objectives) {
        learningObjectives = `Learning Objectives to Test:\n${topic.learning_objectives}\n\n`;
      }
      topicFiles = db.prepare('SELECT * FROM files WHERE topic_id = ?').all(options.topic_id) as any[];
    }
  } else {
    const topics = db.prepare('SELECT * FROM topics WHERE project_id = ?').all(options.project_id) as any[];
    if (topics.length > 0) {
      topicInfo = `Course Topics:\n`;
      for (const topic of topics) {
        topicInfo += `- ${topic.name}: ${topic.description || ''}\n`;
        if (topic.learning_objectives) {
          learningObjectives += `\n${topic.name} Objectives:\n${topic.learning_objectives}\n`;
        }
      }
      topicFiles = db.prepare('SELECT * FROM files WHERE project_id = ?').all(options.project_id) as any[];
    }
  }
  
  // Build content from files
  let fileContent = '';
  for (const file of topicFiles.slice(0, 5)) {
    if (file.extracted_text) {
      fileContent += `\n### ${file.original_name}\n${file.extracted_text.substring(0, 3000)}\n`;
    }
  }
  
  // Generate test using AI
  const aiService = await getAIService('gpt-5-mini');
  
  const prompt = `You are creating a ${options.difficulty} practice test with ${options.question_count} questions for university students.

COURSE: ${project.name}

${topicInfo}

${learningObjectives}

COURSE MATERIALS:
${fileContent || 'Use general knowledge about the topic.'}

CRITICAL REQUIREMENTS FOR HIGH-QUALITY QUESTIONS:

1. DEPTH OF UNDERSTANDING: Questions MUST test comprehension of course materials, not general knowledge
   - Reference specific concepts, theories, or examples from the materials
   - Require students to apply what they learned, not just recall facts
   
2. AVOID TRIVIAL QUESTIONS:
   - NO "What is the name of..." questions
   - NO definitions that are too simple
   - NO questions answerable without reading the materials
   
3. PLAUSIBLE DISTRACTORS (for multiple choice):
   - Wrong answers should be believable and related to the topic
   - Should appeal to students who partially understand the material
   - Avoid obviously incorrect or unrelated options
   
4. BLOOM'S TAXONOMY LEVELS (aim for higher levels):
   - AVOID: Remember (simple recall)
   - PREFER: Understand, Apply, Analyze, Evaluate
   - Example: Instead of "Define X", ask "How would you apply X in scenario Y?"

5. REFERENCE LEARNING OBJECTIVES:
   - Each question should map to one of the learning objectives
   - Test whether students achieved the learning outcomes

QUESTION TYPES (AUTO-GRADABLE ONLY): ${options.question_types.filter(t => t !== 'short_answer' && t !== 'essay').join(', ')}

FORMAT SPECIFICATIONS:
- multiple_choice: 1 correct + 3 plausible wrong answers
- true_false: Complex statements requiring analysis (not simple facts)
- select_many: 2-3 correct answers out of 4-5 options (format: "A|||B|||C" for correct answers)
  * IMPORTANT: DO NOT mention how many answers are correct in the question text
  * Just ask the question - the UI will display "Select all that apply"
- matching: 4-5 pairs (format: "Term A::Match A|||Term B::Match B|||...")

EXAMPLE PROGRESSION (Simple → Complex):

POOR: "What does ANOVA stand for?"
BETTER: "When would you use ANOVA instead of a t-test?"
BEST: "Given the experimental design in Lab 3, which assumption of ANOVA is most likely to be violated and why?"

IMPORTANT FOR SELECT_MANY QUESTIONS:
❌ WRONG: "Select the 2 factors that affect enzyme activity:"
❌ WRONG: "Choose all 3 correct statements about cell division:"
✅ CORRECT: "Which factors affect enzyme activity?" (don't mention how many are correct)

Create questions in JSON format:
[
  {
    "question_text": "The question (must require course knowledge)",
    "question_type": "multiple_choice" | "true_false" | "select_many" | "matching",
    "options": "Option A|||Option B|||Option C|||Option D" (separated by |||),
    "correct_answer": "The correct answer(s)" (for select_many, separate with |||),
    "explanation": "Why this is correct, referencing course materials",
    "difficulty": "${options.difficulty}"
  }
]

Return ONLY the JSON array, no other text.`;

  const response = await aiService.generateCompletion(prompt);
  
  // Estimate token usage for cost tracking
  const inputTokens = Math.ceil(prompt.length / 4);
  const outputTokens = Math.ceil(response.length / 4);
  const cost = aiService.calculateCost(inputTokens, outputTokens);
  
  // Track usage
  await trackUsage({
    project_id: options.project_id,
    model: 'gpt-5-mini',
    input_tokens: inputTokens,
    output_tokens: outputTokens,
    cost,
    operation_type: 'test_generation'
  });
  
  // Parse JSON response
  let questions;
  try {
    const jsonMatch = response.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      questions = JSON.parse(jsonMatch[0]);
    } else {
      throw new Error('No JSON found in response');
    }
  } catch (error) {
    console.error('Failed to parse test questions:', error);
    throw new Error('Failed to generate practice test');
  }
  
  // Save test to database
  const testId = uuidv4();
  
  db.prepare(`
    INSERT INTO practice_tests (id, project_id, topic_id, title, description, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(testId, options.project_id, options.topic_id || null, options.title, `${options.difficulty} difficulty test`, Date.now());
  
  // Save questions
  questions.forEach((q: any, index: number) => {
    const questionId = uuidv4();
    
    db.prepare(`
      INSERT INTO test_questions (id, test_id, question_text, question_type, options, correct_answer, explanation, difficulty, order_index)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      questionId,
      testId,
      q.question_text,
      q.question_type,
      q.options || null,
      q.correct_answer,
      q.explanation,
      q.difficulty || options.difficulty,
      index
    );
  });
  
  // Return test with questions
  const test = db.prepare('SELECT * FROM practice_tests WHERE id = ?').get(testId);
  const savedQuestions = db.prepare('SELECT * FROM test_questions WHERE test_id = ? ORDER BY order_index ASC').all(testId);
  
  return { ...test, questions: savedQuestions };
}



