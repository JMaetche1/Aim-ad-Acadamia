import axios from 'axios';
import {
  Project,
  Topic,
  File,
  Chat,
  Message,
  APISettings,
  UsageLog,
  Flashcard,
  PracticeTest,
  ScholarlyArticle,
  ProjectStats,
  UsageSummary,
} from '../types';

const BASE_URL = '/api';

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Projects
export const getProjects = async (): Promise<Project[]> => {
  const { data } = await axiosInstance.get('/projects');
  return data;
};

export const getProject = async (id: string): Promise<Project> => {
  const { data } = await axiosInstance.get(`/projects/${id}`);
  return data;
};

export const createProject = async (project: Partial<Project>): Promise<Project> => {
  const { data } = await axiosInstance.post('/projects', project);
  return data;
};

export const updateProject = async (id: string, project: Partial<Project>): Promise<Project> => {
  const { data } = await axiosInstance.put(`/projects/${id}`, project);
  return data;
};

export const deleteProject = async (id: string): Promise<void> => {
  await axiosInstance.delete(`/projects/${id}`);
};

export const getProjectStats = async (id: string): Promise<ProjectStats> => {
  const { data } = await axiosInstance.get(`/projects/${id}/stats`);
  return data;
};

// Topics
export const getTopicsByProject = async (projectId: string): Promise<Topic[]> => {
  const { data } = await axiosInstance.get(`/topics/project/${projectId}`);
  return data;
};

export const getTopic = async (id: string): Promise<Topic> => {
  const { data } = await axiosInstance.get(`/topics/${id}`);
  return data;
};

export const createTopic = async (topic: Partial<Topic>): Promise<Topic> => {
  const { data } = await axiosInstance.post('/topics', topic);
  return data;
};

export const updateTopic = async (id: string, topic: Partial<Topic>): Promise<Topic> => {
  const { data } = await axiosInstance.put(`/topics/${id}`, topic);
  return data;
};

export const deleteTopic = async (id: string): Promise<void> => {
  await axiosInstance.delete(`/topics/${id}`);
};

export const reorderTopics = async (topics: Array<{ id: string; order_index: number }>): Promise<void> => {
  await axiosInstance.post('/topics/reorder', { topics });
};

// Files
export const getFilesByProject = async (projectId: string): Promise<File[]> => {
  const { data } = await axiosInstance.get(`/files/project/${projectId}`);
  return data;
};

export const getFilesByTopic = async (topicId: string): Promise<File[]> => {
  const { data } = await axiosInstance.get(`/files/topic/${topicId}`);
  return data;
};

export const uploadFile = async (
  file: globalThis.File,
  projectId: string,
  category: string,
  topicId?: string,
  assignmentId?: string
): Promise<File> => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('project_id', projectId);
  formData.append('category', category);
  if (topicId) formData.append('topic_id', topicId);
  if (assignmentId) formData.append('assignment_id', assignmentId);

  const { data } = await axiosInstance.post('/files/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return data;
};

export const deleteFile = async (id: string): Promise<void> => {
  await axiosInstance.delete(`/files/${id}`);
};

export const downloadFile = async (id: string): Promise<Blob> => {
  const { data } = await axiosInstance.get(`/files/download/${id}`, {
    responseType: 'blob',
  });
  return data;
};

// Chats
export const getChatsByProject = async (projectId: string): Promise<Chat[]> => {
  const { data } = await axiosInstance.get(`/chats/project/${projectId}`);
  return data;
};

export const getChat = async (id: string): Promise<Chat> => {
  const { data } = await axiosInstance.get(`/chats/${id}`);
  return data;
};

export const createChat = async (chat: Partial<Chat>): Promise<Chat> => {
  const { data } = await axiosInstance.post('/chats', chat);
  return data;
};

export const updateChat = async (id: string, chat: Partial<Chat>): Promise<Chat> => {
  const { data } = await axiosInstance.put(`/chats/${id}`, chat);
  return data;
};

export const deleteChat = async (id: string): Promise<void> => {
  await axiosInstance.delete(`/chats/${id}`);
};

// Messages
export const getMessagesByChat = async (chatId: string): Promise<Message[]> => {
  const { data } = await axiosInstance.get(`/messages/chat/${chatId}`);
  return data;
};

// Settings
export const getSettings = async (): Promise<APISettings> => {
  const { data } = await axiosInstance.get('/settings');
  return data;
};

export const updateSettings = async (settings: Partial<APISettings>): Promise<void> => {
  await axiosInstance.put('/settings', settings);
};

export const testApiKey = async (provider: string, apiKey: string): Promise<{ valid: boolean; error?: string }> => {
  const { data } = await axiosInstance.post('/settings/test', { provider, api_key: apiKey });
  return data;
};

// Usage
export const getProjectUsage = async (
  projectId: string,
  startDate?: number,
  endDate?: number
): Promise<{ logs: UsageLog[]; summary: UsageSummary }> => {
  const params: any = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const { data } = await axiosInstance.get(`/usage/project/${projectId}`, { params });
  return data;
};

export const getChatUsage = async (chatId: string): Promise<{ logs: UsageLog[]; summary: UsageSummary }> => {
  const { data } = await axiosInstance.get(`/usage/chat/${chatId}`);
  return data;
};

export const getOverallUsage = async (
  startDate?: number,
  endDate?: number
): Promise<{ summary: UsageSummary }> => {
  const params: any = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const { data } = await axiosInstance.get('/usage/overall', { params });
  return data;
};

// Study Tools - Flashcards
export const getFlashcards = async (projectId: string, topicId?: string): Promise<Flashcard[]> => {
  const params: any = {};
  if (topicId) params.topicId = topicId;

  const { data } = await axiosInstance.get(`/study-tools/flashcards/project/${projectId}`, { params });
  return data;
};

export const generateFlashcards = async (
  projectId: string,
  topicId: string | undefined,
  count: number,
  deckName?: string
): Promise<Flashcard[]> => {
  const { data } = await axiosInstance.post('/study-tools/flashcards/generate', {
    project_id: projectId,
    topic_id: topicId,
    count,
    deck_name: deckName,
  });
  return data;
};

export const createFlashcard = async (flashcard: Partial<Flashcard>): Promise<Flashcard> => {
  const { data } = await axiosInstance.post('/study-tools/flashcards', flashcard);
  return data;
};

export const updateFlashcard = async (id: string, flashcard: Partial<Flashcard>): Promise<Flashcard> => {
  const { data } = await axiosInstance.put(`/study-tools/flashcards/${id}`, flashcard);
  return data;
};

export const deleteFlashcard = async (id: string): Promise<void> => {
  await axiosInstance.delete(`/study-tools/flashcards/${id}`);
};

// Study Tools - Practice Tests
export const getPracticeTests = async (projectId: string): Promise<PracticeTest[]> => {
  const { data } = await axiosInstance.get(`/study-tools/tests/project/${projectId}`);
  return data;
};

export const getPracticeTest = async (id: string): Promise<PracticeTest> => {
  const { data } = await axiosInstance.get(`/study-tools/tests/${id}`);
  return data;
};

export const generatePracticeTest = async (options: {
  project_id: string;
  topic_id?: string;
  title: string;
  question_count: number;
  difficulty: string;
  question_types: string[];
}): Promise<PracticeTest> => {
  const { data } = await axiosInstance.post('/study-tools/tests/generate', options);
  return data;
};

export const submitTestAttempt = async (testId: string, answers: any): Promise<any> => {
  const { data } = await axiosInstance.post(`/study-tools/tests/${testId}/attempt`, { answers });
  return data;
};

export const getTestAttempts = async (testId: string): Promise<any[]> => {
  const { data } = await axiosInstance.get(`/study-tools/tests/${testId}/attempts`);
  return data;
};

export const deletePracticeTest = async (id: string): Promise<void> => {
  await axiosInstance.delete(`/study-tools/tests/${id}`);
};

// Scholarly Articles
export const searchArticles = async (
  query: string,
  dateFrom?: string,
  dateTo?: string
): Promise<ScholarlyArticle[]> => {
  const { data } = await axiosInstance.post('/search/articles', { query, dateFrom, dateTo });
  return data;
};

export const saveArticle = async (article: Partial<ScholarlyArticle>): Promise<ScholarlyArticle> => {
  const { data } = await axiosInstance.post('/search/articles/save', article);
  return data;
};

export const getSavedArticles = async (projectId: string): Promise<ScholarlyArticle[]> => {
  const { data } = await axiosInstance.get(`/search/articles/project/${projectId}`);
  return data;
};

export const deleteArticle = async (id: string): Promise<void> => {
  await axiosInstance.delete(`/search/articles/${id}`);
};

export default {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
  getProjectStats,
  getTopicsByProject,
  getTopic,
  createTopic,
  updateTopic,
  deleteTopic,
  reorderTopics,
  getFilesByProject,
  getFilesByTopic,
  uploadFile,
  deleteFile,
  downloadFile,
  getChatsByProject,
  getChat,
  createChat,
  updateChat,
  deleteChat,
  getMessagesByChat,
  getSettings,
  updateSettings,
  testApiKey,
  getProjectUsage,
  getChatUsage,
  getOverallUsage,
  getFlashcards,
  generateFlashcards,
  createFlashcard,
  updateFlashcard,
  deleteFlashcard,
  getPracticeTests,
  getPracticeTest,
  generatePracticeTest,
  submitTestAttempt,
  getTestAttempts,
  deletePracticeTest,
  searchArticles,
  saveArticle,
  getSavedArticles,
  deleteArticle,
};




