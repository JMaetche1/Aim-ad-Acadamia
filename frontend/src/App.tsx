import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useStore } from './store/useStore';
import Layout from './components/Layout/Layout';
import Dashboard from './pages/Dashboard';
import ChatPage from './pages/ChatPage';
import ProjectPage from './pages/ProjectPage';
import StudyToolsPage from './pages/StudyToolsPage';
import SettingsPage from './pages/SettingsPage';

function App() {
  const { theme, loadSettings } = useStore();

  useEffect(() => {
    // Apply theme
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    // Load settings on startup
    loadSettings();
  }, [loadSettings]);

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="project/:projectId" element={<ProjectPage />} />
          <Route path="chat/:chatId" element={<ChatPage />} />
          <Route path="study-tools/:projectId" element={<StudyToolsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;




