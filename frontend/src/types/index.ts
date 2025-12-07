export interface Project {
  id: string;
  name: string;
  code?: string;
  semester?: string;
  instructor?: string;
  description?: string;
  term?: string;
  created_at: number;
  updated_at: number;
}

export interface Topic {
  id: string;
  project_id: string;
  parent_id?: string;
  name: string;
  description?: string;
  learning_objectives?: string;
  estimated_study_time?: number;
  order_index: number;
  completed: boolean;
  created_at: number;
  updated_at: number;
}

export interface File {
  id: string;
  project_id: string;
  topic_id?: string;
  assignment_id?: string;
  file_type: string;
  category: 'syllabus' | 'notes' | 'slides' | 'assignment' | 'resource' | 'other';
  original_name: string;
  stored_name: string;
  file_path: string;
  file_size: number;
  mime_type?: string;
  page_count?: number;
  extracted_text?: string;
  embedding_status: 'pending' | 'processing' | 'completed' | 'failed';
  upload_date: number;
  created_at: number;
}

export interface Assignment {
  id: string;
  project_id: string;
  topic_id?: string;
  name: string;
  type?: string;
  description?: string;
  due_date?: number;
  status: 'not_started' | 'in_progress' | 'completed';
  created_at: number;
  updated_at: number;
}

export interface Chat {
  id: string;
  project_id: string;
  topic_id?: string;
  title: string;
  model: string;
  created_at: number;
  updated_at: number;
}

export interface Message {
  id: string;
  chat_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  model?: string;
  input_tokens: number;
  output_tokens: number;
  cost: number;
  context_sources?: string;
  created_at: number;
}

export interface APISettings {
  id: number;
  openai_key?: string;
  anthropic_key?: string;
  gemini_key?: string;
  serper_key?: string;
  default_model: string;
  updated_at: number;
}

export interface UsageLog {
  id: string;
  project_id?: string;
  chat_id?: string;
  message_id?: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  cost: number;
  timestamp: number;
}

export interface Flashcard {
  id: string;
  project_id: string;
  topic_id?: string;
  deck_name?: string;
  front: string;
  back: string;
  type: 'term_definition' | 'question_answer' | 'concept_explanation';
  mastery_level: number;
  last_reviewed?: number;
  review_count: number;
  created_at: number;
}

export interface PracticeTest {
  id: string;
  project_id: string;
  topic_id?: string;
  title: string;
  description?: string;
  created_at: number;
  questions?: TestQuestion[];
}

export interface TestQuestion {
  id: string;
  test_id: string;
  question_text: string;
  question_type: 'multiple_choice' | 'true_false' | 'short_answer' | 'essay' | 'fill_blank';
  options?: string;
  correct_answer: string;
  explanation?: string;
  difficulty: 'basic' | 'intermediate' | 'advanced';
  order_index: number;
}

export interface TestAttempt {
  id: string;
  test_id: string;
  score?: number;
  total_questions: number;
  correct_answers: number;
  answers: string;
  completed_at: number;
}

export interface ScholarlyArticle {
  id: string;
  project_id: string;
  title: string;
  authors?: string;
  abstract?: string;
  url?: string;
  publication_date?: string;
  source?: string;
  saved_at: number;
}

export interface ProjectStats {
  topics: number;
  files: number;
  chats: number;
  totalCost: number;
}

export interface UsageSummary {
  totalRequests: number;
  totalTokens: number;
  totalCost: number;
  byModel?: Record<string, { count: number; tokens: number; cost: number }>;
  byDate?: Record<string, { tokens: number; cost: number; requests: number }>;
}



