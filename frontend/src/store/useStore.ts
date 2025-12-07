import { create } from 'zustand';
import { Project, Chat, APISettings } from '../types';
import api from '../services/api';

interface Store {
  // Theme
  theme: 'light' | 'dark';
  toggleTheme: () => void;

  // Current selections
  currentProject: Project | null;
  currentChat: Chat | null;
  setCurrentProject: (project: Project | null) => void;
  setCurrentChat: (chat: Chat | null) => void;

  // Projects
  projects: Project[];
  loadProjects: () => Promise<void>;
  createProject: (data: Partial<Project>) => Promise<Project>;
  updateProject: (id: string, data: Partial<Project>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;

  // Chats
  chats: Chat[];
  loadChats: (projectId: string) => Promise<void>;
  createChat: (projectId: string, title: string, model: string, topicId?: string) => Promise<Chat>;
  deleteChat: (id: string) => Promise<void>;

  // Settings
  apiSettings: APISettings | null;
  loadSettings: () => Promise<void>;
  updateSettings: (settings: Partial<APISettings>) => Promise<void>;

  // UI State
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
}

export const useStore = create<Store>((set, get) => ({
  // Theme
  theme: (localStorage.getItem('theme') as 'light' | 'dark') || 'light',
  toggleTheme: () => {
    const newTheme = get().theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('theme', newTheme);
    set({ theme: newTheme });
  },

  // Current selections
  currentProject: null,
  currentChat: null,
  setCurrentProject: (project) => set({ currentProject: project }),
  setCurrentChat: (chat) => set({ currentChat: chat }),

  // Projects
  projects: [],
  loadProjects: async () => {
    console.log('📡 Fetching projects from API...');
    try {
      const projects = await api.getProjects();
      console.log('✅ Projects fetched:', projects);
      set({ projects });
    } catch (error) {
      console.error('❌ Error loading projects:', error);
      throw error;
    }
  },
  createProject: async (data) => {
    const project = await api.createProject(data);
    set({ projects: [...get().projects, project] });
    return project;
  },
  updateProject: async (id, data) => {
    await api.updateProject(id, data);
    await get().loadProjects();
  },
  deleteProject: async (id) => {
    await api.deleteProject(id);
    set({ projects: get().projects.filter(p => p.id !== id) });
    if (get().currentProject?.id === id) {
      set({ currentProject: null });
    }
  },

  // Chats
  chats: [],
  loadChats: async (projectId) => {
    const chats = await api.getChatsByProject(projectId);
    set({ chats });
  },
  createChat: async (projectId, title, model, topicId) => {
    const chat = await api.createChat({ project_id: projectId, topic_id: topicId, title, model });
    set({ chats: [chat, ...get().chats] });
    return chat;
  },
  deleteChat: async (id) => {
    await api.deleteChat(id);
    set({ chats: get().chats.filter(c => c.id !== id) });
    if (get().currentChat?.id === id) {
      set({ currentChat: null });
    }
  },

  // Settings
  apiSettings: null,
  loadSettings: async () => {
    const settings = await api.getSettings();
    set({ apiSettings: settings });
  },
  updateSettings: async (settings) => {
    await api.updateSettings(settings);
    await get().loadSettings();
  },

  // UI State
  sidebarOpen: true,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
}));



