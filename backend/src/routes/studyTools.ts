import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database/setup';
import { AppError } from '../middleware/errorHandler';
import { generateFlashcards, generatePracticeTest } from '../services/study-tools';

const router = Router();

// === FLASHCARDS ===

// Get flashcards for a project or topic
router.get('/flashcards/project/:projectId', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const { topicId } = req.query;
    
    let query = 'SELECT * FROM flashcards WHERE project_id = ?';
    const params: any[] = [req.params.projectId];
    
    if (topicId) {
      query += ' AND topic_id = ?';
      params.push(topicId);
    }
    
    query += ' ORDER BY created_at DESC';
    
    const flashcards = db.prepare(query).all(...params);
    res.json(flashcards);
  } catch (error) {
    throw new AppError(500, 'Failed to fetch flashcards');
  }
});

// Generate flashcards
router.post('/flashcards/generate', async (req: Request, res: Response) => {
  try {
    const { project_id, topic_id, count, deck_name } = req.body;
    
    if (!project_id) {
      throw new AppError(400, 'Project ID is required');
    }
    
    const flashcards = await generateFlashcards(project_id, topic_id, count || 20, deck_name);
    res.json(flashcards);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to generate flashcards');
  }
});

// Create flashcard manually
router.post('/flashcards', (req: Request, res: Response) => {
  try {
    const { project_id, topic_id, deck_name, front, back, type } = req.body;
    
    if (!project_id || !front || !back) {
      throw new AppError(400, 'Project ID, front, and back are required');
    }
    
    const db = getDatabase();
    const id = uuidv4();
    
    const stmt = db.prepare(`
      INSERT INTO flashcards (id, project_id, topic_id, deck_name, front, back, type, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(id, project_id, topic_id || null, deck_name || null, front, back, type || 'term_definition', Date.now());
    
    const flashcard = db.prepare('SELECT * FROM flashcards WHERE id = ?').get(id);
    res.status(201).json(flashcard);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to create flashcard');
  }
});

// Update flashcard
router.put('/flashcards/:id', (req: Request, res: Response) => {
  try {
    const { front, back, mastery_level } = req.body;
    const db = getDatabase();
    
    const stmt = db.prepare(`
      UPDATE flashcards 
      SET front = ?, back = ?, mastery_level = ?, last_reviewed = ?
      WHERE id = ?
    `);
    
    stmt.run(front, back, mastery_level || 0, Date.now(), req.params.id);
    
    const flashcard = db.prepare('SELECT * FROM flashcards WHERE id = ?').get(req.params.id);
    res.json(flashcard);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to update flashcard');
  }
});

// Delete flashcard
router.delete('/flashcards/:id', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const stmt = db.prepare('DELETE FROM flashcards WHERE id = ?');
    const result = stmt.run(req.params.id);
    
    if (result.changes === 0) {
      throw new AppError(404, 'Flashcard not found');
    }
    
    res.json({ message: 'Flashcard deleted successfully' });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to delete flashcard');
  }
});

// === PRACTICE TESTS ===

// Get practice tests for a project
router.get('/tests/project/:projectId', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const tests = db.prepare(`
      SELECT * FROM practice_tests 
      WHERE project_id = ? 
      ORDER BY created_at DESC
    `).all(req.params.projectId);
    
    res.json(tests);
  } catch (error) {
    throw new AppError(500, 'Failed to fetch practice tests');
  }
});

// Get test with questions
router.get('/tests/:id', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const test = db.prepare('SELECT * FROM practice_tests WHERE id = ?').get(req.params.id);
    
    if (!test) {
      throw new AppError(404, 'Test not found');
    }
    
    const questions = db.prepare(`
      SELECT * FROM test_questions 
      WHERE test_id = ? 
      ORDER BY order_index ASC
    `).all(req.params.id);
    
    res.json({ ...test, questions });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to fetch test');
  }
});

// Generate practice test
router.post('/tests/generate', async (req: Request, res: Response) => {
  try {
    const { project_id, topic_id, title, question_count, difficulty, question_types } = req.body;
    
    if (!project_id) {
      throw new AppError(400, 'Project ID is required');
    }
    
    const test = await generatePracticeTest({
      project_id,
      topic_id,
      title: title || 'Practice Test',
      question_count: question_count || 10,
      difficulty: difficulty || 'medium',
      question_types: question_types || ['multiple_choice', 'true_false']
    });
    
    res.json(test);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to generate practice test');
  }
});

// Submit test attempt
router.post('/tests/:id/attempt', (req: Request, res: Response) => {
  try {
    const { answers } = req.body;
    
    if (!answers) {
      throw new AppError(400, 'Answers are required');
    }
    
    const db = getDatabase();
    const testId = req.params.id;
    
    // Get all questions for the test
    const questions = db.prepare(`
      SELECT * FROM test_questions 
      WHERE test_id = ? 
      ORDER BY order_index ASC
    `).all(testId) as any[];
    
    // Grade the test
    let correctAnswers = 0;
    const gradedAnswers = questions.map((q, index) => {
      const userAnswer = answers[index];
      const isCorrect = userAnswer === q.correct_answer;
      if (isCorrect) correctAnswers++;
      
      return {
        question_id: q.id,
        user_answer: userAnswer,
        correct_answer: q.correct_answer,
        is_correct: isCorrect,
        explanation: q.explanation
      };
    });
    
    const score = (correctAnswers / questions.length) * 100;
    
    // Save attempt
    const attemptId = uuidv4();
    const stmt = db.prepare(`
      INSERT INTO test_attempts (id, test_id, score, total_questions, correct_answers, answers, completed_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      attemptId,
      testId,
      score,
      questions.length,
      correctAnswers,
      JSON.stringify(gradedAnswers),
      Date.now()
    );
    
    const attempt = db.prepare('SELECT * FROM test_attempts WHERE id = ?').get(attemptId);
    res.json({ ...attempt, graded_answers: gradedAnswers });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to submit test attempt');
  }
});

// Get test attempts
router.get('/tests/:id/attempts', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const attempts = db.prepare(`
      SELECT * FROM test_attempts 
      WHERE test_id = ? 
      ORDER BY completed_at DESC
    `).all(req.params.id);
    
    res.json(attempts);
  } catch (error) {
    throw new AppError(500, 'Failed to fetch test attempts');
  }
});

// Delete test
router.delete('/tests/:id', (req: Request, res: Response) => {
  try {
    const db = getDatabase();
    const stmt = db.prepare('DELETE FROM practice_tests WHERE id = ?');
    const result = stmt.run(req.params.id);
    
    if (result.changes === 0) {
      throw new AppError(404, 'Test not found');
    }
    
    res.json({ message: 'Test deleted successfully' });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(500, 'Failed to delete test');
  }
});

export default router;



