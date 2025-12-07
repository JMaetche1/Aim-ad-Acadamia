import { Outlet } from 'react-router-dom';
import { useEffect } from 'react';
import { useStore } from '@/store/useStore';
import Sidebar from './Sidebar';
import Header from './Header';

export default function Layout() {
  const loadProjects = useStore((state) => state.loadProjects);
  const loadSettings = useStore((state) => state.loadSettings);

  useEffect(() => {
    console.log('🔄 Layout mounted - Loading initial data...');
    // Load initial data
    Promise.all([
      loadProjects(),
      loadSettings()
    ])
      .then(() => {
        console.log('✅ Initial data loaded successfully');
      })
      .catch(err => {
        console.error('❌ Failed to load initial data:', err);
      });
  }, []);

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <Header />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-auto bg-background">
          <Outlet />
        </main>
      </div>
    </div>
  );
}



