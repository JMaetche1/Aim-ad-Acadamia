import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, FolderTree, FileText, Trash2, ChevronRight, ChevronDown, Upload, MessageSquare, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '@/services/api';
import { Topic } from '@/types';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog';
import { Badge } from '@/components/ui/Badge';
import { useStore } from '@/store/useStore';
import toast from 'react-hot-toast';

interface TopicsManagerProps {
  projectId: string;
}

export default function TopicsManager({ projectId }: TopicsManagerProps) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { createChat } = useStore();
  const [showCreateTopic, setShowCreateTopic] = useState(false);
  const [expandedTopics, setExpandedTopics] = useState<Set<string>>(new Set());
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [showUploadDialog, setShowUploadDialog] = useState(false);

  const { data: topics = [] } = useQuery({
    queryKey: ['topics', projectId],
    queryFn: () => api.getTopicsByProject(projectId),
  });

  const { data: files = [] } = useQuery({
    queryKey: ['files', projectId],
    queryFn: () => api.getFilesByProject(projectId),
  });

  const createTopicMutation = useMutation({
    mutationFn: (data: Partial<Topic>) => api.createTopic(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['topics', projectId] });
      toast.success('Topic created!');
      setShowCreateTopic(false);
    },
    onError: () => toast.error('Failed to create topic'),
  });

  const deleteTopicMutation = useMutation({
    mutationFn: (id: string) => api.deleteTopic(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['topics', projectId] });
      toast.success('Topic deleted!');
    },
    onError: () => toast.error('Failed to delete topic'),
  });

  const toggleExpanded = (topicId: string) => {
    const newExpanded = new Set(expandedTopics);
    if (newExpanded.has(topicId)) {
      newExpanded.delete(topicId);
    } else {
      newExpanded.add(topicId);
    }
    setExpandedTopics(newExpanded);
  };

  const handleTopicChat = async (topic: Topic) => {
    try {
      // Get default model from settings
      const settings = await api.getSettings();
      const model = settings?.default_model || 'claude-3-5-sonnet-20241022';
      
      const chat = await createChat(projectId, `Chat: ${topic.name}`, model, topic.id);
      navigate(`/chat/${chat.id}`);
    } catch (error) {
      toast.error('Failed to create chat');
    }
  };

  const renderTopic = (topic: Topic, depth: number = 0) => {
    const childTopics = topics.filter(t => t.parent_id === topic.id);
    const topicFiles = files.filter(f => f.topic_id === topic.id);
    const isExpanded = expandedTopics.has(topic.id);

    return (
      <div key={topic.id} style={{ marginLeft: `${depth * 20}px` }}>
        <div className="flex items-center gap-2 p-2 hover:bg-accent rounded-lg group">
          <button onClick={() => toggleExpanded(topic.id)} className="p-1">
            {childTopics.length > 0 ? (
              isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />
            ) : (
              <div className="w-4" />
            )}
          </button>

          <FolderTree className="h-4 w-4 text-primary" />

          <div 
            className="flex-1 cursor-pointer" 
            onClick={() => setSelectedTopic(topic.id)}
          >
            <p className="font-medium text-sm">{topic.name}</p>
            {topic.description && (
              <p className="text-xs text-muted-foreground">{topic.description}</p>
            )}
          </div>

          <Badge variant="outline" className="text-xs">
            {topicFiles.length} files
          </Badge>

          <Button
            size="sm"
            variant="ghost"
            onClick={() => handleTopicChat(topic)}
            className="opacity-0 group-hover:opacity-100"
            title="Start topic-focused chat"
          >
            <MessageSquare className="h-3 w-3" />
          </Button>

          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setSelectedTopic(topic.id);
              setShowUploadDialog(true);
            }}
            className="opacity-0 group-hover:opacity-100"
            title="Upload files"
          >
            <Upload className="h-3 w-3" />
          </Button>

          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              if (confirm('Delete this topic and all its files?')) {
                deleteTopicMutation.mutate(topic.id);
              }
            }}
            className="opacity-0 group-hover:opacity-100"
            title="Delete topic"
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>

        {isExpanded && (
          <>
            {topicFiles.length > 0 && (
              <div className="ml-8 mt-2 space-y-1">
                {topicFiles.map(file => (
                  <div key={file.id} className="flex items-center justify-between p-2 bg-accent/50 rounded text-sm group">
                    <div className="flex items-center gap-2">
                      <FileText className="h-3 w-3" />
                      <span className="truncate">{file.original_name}</span>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        if (confirm(`Delete "${file.original_name}"?`)) {
                          api.deleteFile(file.id).then(() => {
                            toast.success('File deleted');
                            queryClient.invalidateQueries({ queryKey: ['files', projectId] });
                          }).catch(() => {
                            toast.error('Failed to delete file');
                          });
                        }
                      }}
                      className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 text-destructive hover:text-destructive hover:bg-destructive/10"
                      title="Delete file"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
            {childTopics.map(child => renderTopic(child, depth + 1))}
          </>
        )}
      </div>
    );
  };

  const rootTopics = topics.filter(t => !t.parent_id);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Course Topics</CardTitle>
            <Button size="sm" onClick={() => setShowCreateTopic(true)}>
              <Plus className="h-4 w-4 mr-1" />
              Add Topic
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {rootTopics.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No topics yet. Add your first topic to organize course materials.
            </p>
          ) : (
            <div className="space-y-1">
              {rootTopics.map(topic => renderTopic(topic))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Topic Dialog */}
      <CreateTopicDialog
        open={showCreateTopic}
        onOpenChange={setShowCreateTopic}
        projectId={projectId}
        onSubmit={(data) => createTopicMutation.mutate(data)}
      />

      {/* Upload Files Dialog */}
      <UploadFilesDialog
        open={showUploadDialog}
        onOpenChange={setShowUploadDialog}
        projectId={projectId}
        topicId={selectedTopic}
      />
    </div>
  );
}

interface CreateTopicDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  onSubmit: (data: Partial<Topic>) => void;
}

function CreateTopicDialog({ open, onOpenChange, projectId, onSubmit }: CreateTopicDialogProps) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    learning_objectives: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      project_id: projectId,
      order_index: 0,
    });
    setFormData({ name: '', description: '', learning_objectives: '' });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onClose={() => onOpenChange(false)}>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Create New Topic</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 p-6">
            <div>
              <label className="text-sm font-medium mb-2 block">Topic Name *</label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Week 1: Introduction"
                required
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Description</label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Brief description of what this topic covers..."
                rows={2}
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Learning Objectives</label>
              <Textarea
                value={formData.learning_objectives}
                onChange={(e) => setFormData({ ...formData, learning_objectives: e.target.value })}
                placeholder="What students should learn..."
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Topic</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface UploadFilesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  topicId: string | null;
}

function UploadFilesDialog({ open, onOpenChange, projectId, topicId }: UploadFilesDialogProps) {
  const [uploading, setUploading] = useState(false);
  const [category, setCategory] = useState<string>('notes');
  const queryClient = useQueryClient();

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        await api.uploadFile(file, projectId, category, topicId || undefined);
      }
      toast.success(`${files.length} file(s) uploaded successfully!`);
      queryClient.invalidateQueries({ queryKey: ['files', projectId] });
      onOpenChange(false);
    } catch (error) {
      toast.error('Failed to upload files');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onClose={() => onOpenChange(false)}>
        <DialogHeader>
          <DialogTitle>Upload Files {topicId && 'to Topic'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 p-6">
          <div>
            <label className="text-sm font-medium mb-2 block">File Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-10 px-3 rounded-md border border-input bg-background"
            >
              <option value="notes">Lecture Notes</option>
              <option value="slides">Slide Presentations</option>
              <option value="syllabus">Syllabus</option>
              <option value="assignment">Assignment</option>
              <option value="resource">Resource/Reading</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Select Files</label>
            <input
              type="file"
              multiple
              onChange={handleFileUpload}
              disabled={uploading}
              className="block w-full text-sm text-muted-foreground
                file:mr-4 file:py-2 file:px-4
                file:rounded-md file:border-0
                file:text-sm file:font-semibold
                file:bg-primary file:text-primary-foreground
                hover:file:bg-primary/90"
            />
            <p className="text-xs text-muted-foreground mt-2">
              Supported: PDF, Word, PowerPoint, Text, Markdown, Images (max 50MB)
            </p>
          </div>

          {uploading && (
            <div className="text-center py-4">
              <p className="text-sm text-muted-foreground">Uploading and processing files...</p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

