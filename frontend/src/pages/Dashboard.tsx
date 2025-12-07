import { useNavigate } from 'react-router-dom';
import { useStore } from '@/store/useStore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { BookOpen, MessageSquare, Plus } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { useState } from 'react';
import CreateProjectDialog from '@/components/Project/CreateProjectDialog';

export default function Dashboard() {
  const { projects } = useStore();
  const navigate = useNavigate();
  const [showCreateProject, setShowCreateProject] = useState(false);

  console.log('📊 Dashboard render - Projects:', projects);

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2 bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
            Welcome to AiM ad Acadamia
          </h1>
          <p className="text-muted-foreground">
            Your AI-powered academic companion • Manage courses, chat with AI, and master your studies
          </p>
        </div>
        <Button onClick={() => setShowCreateProject(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Course
        </Button>
      </div>

      {projects.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No courses yet</h3>
            <p className="text-muted-foreground mb-4">
              Create your first course to start organizing your study materials
            </p>
            <Button onClick={() => setShowCreateProject(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Course
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <Card
              key={project.id}
              className="hover:shadow-lg transition-shadow cursor-pointer"
              onClick={() => navigate(`/project/${project.id}`)}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <BookOpen className="h-5 w-5 text-primary" />
                  {project.code && (
                    <span className="text-xs font-mono text-muted-foreground">
                      {project.code}
                    </span>
                  )}
                </div>
                <CardTitle className="mt-2">{project.name}</CardTitle>
                <CardDescription>
                  {project.instructor && `${project.instructor} • `}
                  {project.semester || 'No semester set'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {project.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                    {project.description}
                  </p>
                )}
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MessageSquare className="h-4 w-4" />
                  <span>Created {formatDate(project.created_at)}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <CreateProjectDialog open={showCreateProject} onOpenChange={setShowCreateProject} />
    </div>
  );
}



