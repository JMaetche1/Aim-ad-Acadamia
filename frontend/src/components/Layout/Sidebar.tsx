import { Link, useNavigate } from 'react-router-dom';
import { Plus, BookOpen, MessageSquare, GraduationCap } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useState } from 'react';
import CreateProjectDialog from '@/components/Project/CreateProjectDialog';
import { cn } from '@/lib/utils';

export default function Sidebar() {
  const { projects, currentProject, setCurrentProject, sidebarOpen } = useStore();
  const [showCreateProject, setShowCreateProject] = useState(false);
  const navigate = useNavigate();

  const handleProjectClick = (project: any) => {
    setCurrentProject(project);
    navigate(`/project/${project.id}`);
  };

  return (
    <>
      <aside
        className={cn(
          'w-64 border-r border-border bg-card flex flex-col transition-all',
          !sidebarOpen && 'hidden lg:flex'
        )}
      >
        <div className="p-4 border-b border-border">
          <Button
            onClick={() => setShowCreateProject(true)}
            className="w-full"
            size="sm"
          >
            <Plus className="h-4 w-4 mr-2" />
            New Course
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase mb-2">
            Your Courses
          </h3>
          
          {projects.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No courses yet. Create your first course to get started!
            </p>
          ) : (
            projects.map((project) => (
              <Card
                key={project.id}
                className={cn(
                  'p-3 cursor-pointer hover:bg-accent transition-colors',
                  currentProject?.id === project.id && 'bg-accent'
                )}
                onClick={() => handleProjectClick(project)}
              >
                <div className="flex items-start gap-2">
                  <BookOpen className="h-4 w-4 mt-0.5 text-primary flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-medium truncate">{project.name}</h4>
                    {project.code && (
                      <p className="text-xs text-muted-foreground truncate">{project.code}</p>
                    )}
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>

        <div className="p-4 border-t border-border space-y-1">
          <Link to="/dashboard">
            <Button variant="ghost" className="w-full justify-start" size="sm">
              <GraduationCap className="h-4 w-4 mr-2" />
              Dashboard
            </Button>
          </Link>
        </div>
      </aside>

      <CreateProjectDialog open={showCreateProject} onOpenChange={setShowCreateProject} />
    </>
  );
}




