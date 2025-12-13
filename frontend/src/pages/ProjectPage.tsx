import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { MessageSquare, FolderTree, FileText, Plus, GraduationCap, Trash2, X } from 'lucide-react';
import api from '@/services/api';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { Badge } from '@/components/ui/Badge';
import { useStore } from '@/store/useStore';
import toast from 'react-hot-toast';
import { formatDate } from '@/lib/utils';
import TopicsManager from '@/components/Project/TopicsManager';
import { useState as useReactState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

export default function ProjectPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { createChat, currentProject, setCurrentProject, deleteProject } = useStore();
  const [deletingProject, setDeletingProject] = useState(false);

  const { data: project, isLoading: loadingProject } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => api.getProject(projectId!),
    enabled: !!projectId,
  });

  const { data: topics } = useQuery({
    queryKey: ['topics', projectId],
    queryFn: () => api.getTopicsByProject(projectId!),
    enabled: !!projectId,
  });

  const { data: chats } = useQuery({
    queryKey: ['chats', projectId],
    queryFn: () => api.getChatsByProject(projectId!),
    enabled: !!projectId,
  });

  const { data: stats } = useQuery({
    queryKey: ['project-stats', projectId],
    queryFn: () => api.getProjectStats(projectId!),
    enabled: !!projectId,
  });

  const handleNewChat = async () => {
    if (!projectId) return;
    
    try {
      // Get default model from settings
      const settings = await api.getSettings();
      const model = settings?.default_model || 'claude-3-5-sonnet-20241022';
      
      const chat = await createChat(projectId, 'New Chat', model);
      navigate(`/chat/${chat.id}`);
    } catch (error) {
      toast.error('Failed to create chat');
    }
  };

  const handleDeleteProject = async () => {
    if (!projectId) return;
    
    if (!confirm('Are you sure you want to delete this course? This action cannot be undone.')) {
      return;
    }

    setDeletingProject(true);
    try {
      await deleteProject(projectId);
      toast.success('Course deleted successfully');
      navigate('/dashboard');
    } catch (error) {
      toast.error('Failed to delete course');
    } finally {
      setDeletingProject(false);
    }
  };

  if (loadingProject) {
    return (
      <div className="flex items-center justify-center h-full">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-muted-foreground">Course not found</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-bold">{project.name}</h1>
              {project.code && (
                <Badge variant="secondary">{project.code}</Badge>
              )}
            </div>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              {project.instructor && <span>{project.instructor}</span>}
              {project.semester && <span>{project.semester}</span>}
              {project.term && <span>{project.term}</span>}
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleNewChat}>
              <MessageSquare className="h-4 w-4 mr-2" />
              New Chat
            </Button>
            <Button
              variant="destructive"
              size="icon"
              onClick={handleDeleteProject}
              disabled={deletingProject}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {project.description && (
          <p className="text-muted-foreground">{project.description}</p>
        )}
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Topics</p>
                  <p className="text-2xl font-bold">{stats.topics}</p>
                </div>
                <FolderTree className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Files</p>
                  <p className="text-2xl font-bold">{stats.files}</p>
                </div>
                <FileText className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Chats</p>
                  <p className="text-2xl font-bold">{stats.chats}</p>
                </div>
                <MessageSquare className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Cost</p>
                  <p className="text-2xl font-bold">${stats.totalCost.toFixed(2)}</p>
                </div>
                <GraduationCap className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Recent Chats */}
      <Card className="mb-8">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Recent Chats</CardTitle>
            <Button size="sm" onClick={handleNewChat}>
              <Plus className="h-4 w-4 mr-1" />
              New
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {chats && chats.length > 0 ? (
            <div className="space-y-2">
              {chats.slice(0, 5).map((chat) => (
                <div
                  key={chat.id}
                  className="flex items-center justify-between p-3 hover:bg-accent rounded-lg cursor-pointer transition-colors"
                  onClick={() => navigate(`/chat/${chat.id}`)}
                >
                  <div className="flex items-center gap-3">
                    <MessageSquare className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="font-medium">{chat.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatDate(chat.updated_at)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">
              No chats yet. Start a conversation to get help with this course.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Course Materials Section */}
      <Card>
        <CardHeader>
          <CardTitle>Course Materials</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <UploadMaterialCard
              title="Syllabus"
              description="Course syllabus and outline"
              icon={<FileText className="h-8 w-8" />}
              category="syllabus"
              projectId={projectId!}
            />
            <UploadMaterialCard
              title="General Resources"
              description="Textbooks, readings, references"
              icon={<FileText className="h-8 w-8" />}
              category="resource"
              projectId={projectId!}
            />
            <UploadMaterialCard
              title="Course Policies"
              description="Grading, attendance, policies"
              icon={<FileText className="h-8 w-8" />}
              category="other"
              projectId={projectId!}
            />
          </div>
        </CardContent>
      </Card>

      {/* Topics Manager */}
      <TopicsManager projectId={projectId!} />

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8">
        <Card
          className="hover:shadow-lg transition-shadow cursor-pointer"
          onClick={() => navigate(`/study-tools/${projectId}`)}
        >
          <CardContent className="p-6 text-center">
            <GraduationCap className="h-12 w-12 mx-auto text-primary mb-4" />
            <h3 className="font-semibold mb-2">Study Tools</h3>
            <p className="text-sm text-muted-foreground">
              Generate flashcards and practice tests
            </p>
          </CardContent>
        </Card>

        <Card
          className="hover:shadow-lg transition-shadow cursor-pointer"
          onClick={handleNewChat}
        >
          <CardContent className="p-6 text-center">
            <MessageSquare className="h-12 w-12 mx-auto text-primary mb-4" />
            <h3 className="font-semibold mb-2">Start Chatting</h3>
            <p className="text-sm text-muted-foreground">
              Ask questions about your course materials
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

interface UploadMaterialCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  category: string;
  projectId: string;
}

function UploadMaterialCard({ title, description, icon, category, projectId }: UploadMaterialCardProps) {
  const [uploading, setUploading] = useState(false);
  const queryClient = useQueryClient();

  const { data: allFiles, error: filesError } = useQuery({
    queryKey: ['files', projectId],
    queryFn: () => api.getFilesByProject(projectId),
  });

  if (filesError) {
    console.error(`Error loading files for project ${projectId}:`, filesError);
  }

  const categoryFiles = allFiles?.filter((f: any) => f.category === category) || [];

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    console.log(`📤 Uploading ${files.length} file(s) to category: ${category}`);
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        console.log(`  - Uploading: ${file.name}`);
        await api.uploadFile(file, projectId, category);
      }
      toast.success(`${files.length} file(s) uploaded successfully!`);
      queryClient.invalidateQueries({ queryKey: ['files', projectId] });
      queryClient.invalidateQueries({ queryKey: ['project-stats', projectId] });
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(`Failed to upload files: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteFile = async (fileId: string, fileName: string) => {
    if (!confirm(`Delete "${fileName}"?`)) return;

    try {
      await api.deleteFile(fileId);
      toast.success('File deleted successfully!');
      queryClient.invalidateQueries({ queryKey: ['files', projectId] });
      queryClient.invalidateQueries({ queryKey: ['project-stats', projectId] });
    } catch (error) {
      toast.error('Failed to delete file');
    }
  };

  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardContent className="p-6">
        <div className="text-center mb-4">
          <div className="flex justify-center text-primary mb-3">{icon}</div>
          <h3 className="font-semibold mb-2">{title}</h3>
          <p className="text-sm text-muted-foreground mb-4">{description}</p>
          <Button 
            type="button" 
            size="sm" 
            variant="outline" 
            disabled={uploading}
            onClick={(e) => {
              e.preventDefault();
              console.log(`🖱️ Upload button clicked for category: ${category}`);
              const input = document.getElementById(`upload-${category}`);
              if (input) {
                console.log(`✅ Found file input element, triggering click...`);
                input.click();
              } else {
                console.error(`❌ Could not find file input element: upload-${category}`);
              }
            }}
          >
            {uploading ? 'Uploading...' : 'Upload Files'}
          </Button>
        </div>
        <input
          id={`upload-${category}`}
          type="file"
          multiple
          onChange={handleFileUpload}
          className="hidden"
          disabled={uploading}
          accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.md,.jpg,.jpeg,.png"
        />
        
        {categoryFiles.length > 0 && (
          <div className="mt-4 pt-4 border-t space-y-2">
            {categoryFiles.map((file: any) => (
              <div key={file.id} className="flex items-center justify-between p-2 bg-accent/50 rounded text-sm">
                <span className="truncate flex-1">{file.original_name}</span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDeleteFile(file.id, file.original_name)}
                  className="h-6 w-6 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
