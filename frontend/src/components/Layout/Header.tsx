import { Link } from 'react-router-dom';
import { Menu, Moon, Sun, Settings } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Button } from '@/components/ui/Button';

export default function Header() {
  const { theme, toggleTheme, sidebarOpen, setSidebarOpen } = useStore();

  return (
    <header className="h-14 border-b border-border bg-card flex items-center px-4 gap-4">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </Button>

      <Link to="/dashboard" className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center">
          <span className="text-primary-foreground font-bold text-lg">A</span>
        </div>
        <h1 className="text-lg font-semibold hidden sm:block bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
          AiM ad Acadamia
        </h1>
      </Link>

      <div className="flex-1" />

      <Button variant="ghost" size="icon" onClick={toggleTheme}>
        {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
      </Button>

      <Link to="/settings">
        <Button variant="ghost" size="icon">
          <Settings className="h-5 w-5" />
        </Button>
      </Link>
    </header>
  );
}



