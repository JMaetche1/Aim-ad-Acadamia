import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Sparkles, GraduationCap, Plus, ArrowLeft } from 'lucide-react';
import api from '@/services/api';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import FlashcardViewer from '@/components/StudyTools/FlashcardViewer';
import PracticeTestViewer from '@/components/StudyTools/PracticeTestViewer';
import toast from 'react-hot-toast';

export default function StudyToolsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const queryClient = useQueryClient();
  const [showGenerateFlashcards, setShowGenerateFlashcards] = useState(false);
  const [showGenerateTest, setShowGenerateTest] = useState(false);
  const [selectedTest, setSelectedTest] = useState<any>(null);

  const { data: topics = [] } = useQuery({
    queryKey: ['topics', projectId],
    queryFn: () => api.getTopicsByProject(projectId!),
    enabled: !!projectId,
  });

  const { data: flashcards, isLoading: loadingFlashcards } = useQuery({
    queryKey: ['flashcards', projectId],
    queryFn: () => api.getFlashcards(projectId!),
    enabled: !!projectId,
  });

  const { data: tests, isLoading: loadingTests } = useQuery({
    queryKey: ['tests', projectId],
    queryFn: () => api.getPracticeTests(projectId!),
    enabled: !!projectId,
  });

  const { data: selectedTestDetails } = useQuery({
    queryKey: ['test', selectedTest?.id],
    queryFn: () => api.getPracticeTest(selectedTest!.id),
    enabled: !!selectedTest,
  });

  const generateFlashcardsMutation = useMutation({
    mutationFn: ({ topicId, count }: { topicId?: string; count: number }) => 
      api.generateFlashcards(projectId!, topicId, count),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['flashcards', projectId] });
      toast.success('Flashcards generated successfully!');
      setShowGenerateFlashcards(false);
    },
    onError: () => {
      toast.error('Failed to generate flashcards');
    },
  });

  const generateTestMutation = useMutation({
    mutationFn: (options: any) => api.generatePracticeTest(options),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tests', projectId] });
      toast.success('Practice test generated successfully!');
      setShowGenerateTest(false);
    },
    onError: () => {
      toast.error('Failed to generate practice test');
    },
  });

  // Show test viewer if a test is selected
  if (selectedTest && selectedTestDetails) {
    return (
      <div className="container mx-auto p-6 max-w-4xl">
        <Button
          variant="ghost"
          onClick={() => setSelectedTest(null)}
          className="mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Study Tools
        </Button>
        <Card>
          <CardHeader>
            <CardTitle>{selectedTestDetails.title}</CardTitle>
            {selectedTestDetails.description && (
              <p className="text-sm text-muted-foreground mt-1">
                {selectedTestDetails.description}
              </p>
            )}
          </CardHeader>
          <CardContent>
            <PracticeTestViewer
              test={selectedTestDetails}
              onClose={() => setSelectedTest(null)}
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Study Tools</h1>
        <p className="text-muted-foreground">
          Generate flashcards and practice tests from your course materials
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Flashcards */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5" />
                Flashcards
              </CardTitle>
              <Button size="sm" onClick={() => setShowGenerateFlashcards(true)}>
                <Plus className="h-4 w-4 mr-1" />
                Generate
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loadingFlashcards ? (
              <div className="flex justify-center py-8">
                <Spinner />
              </div>
            ) : (
              <FlashcardViewer flashcards={flashcards || []} />
            )}
          </CardContent>
        </Card>

        {/* Practice Tests */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                Practice Tests
              </CardTitle>
              <Button size="sm" onClick={() => setShowGenerateTest(true)}>
                <Plus className="h-4 w-4 mr-1" />
                Generate
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loadingTests ? (
              <div className="flex justify-center py-8">
                <Spinner />
              </div>
            ) : tests && tests.length > 0 ? (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground mb-4">
                  {tests.length} practice test{tests.length > 1 ? 's' : ''} available
                </p>
                {tests.map((test) => (
                  <Card
                    key={test.id}
                    className="p-3 bg-muted hover:bg-accent cursor-pointer transition-colors"
                    onClick={() => setSelectedTest(test)}
                  >
                    <p className="text-sm font-medium">{test.title}</p>
                    {test.description && (
                      <p className="text-xs text-muted-foreground mt-1">{test.description}</p>
                    )}
                  </Card>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                No practice tests yet. Generate one to test your knowledge!
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Generate Flashcards Dialog */}
      <Dialog open={showGenerateFlashcards} onOpenChange={setShowGenerateFlashcards}>
        <DialogContent onClose={() => setShowGenerateFlashcards(false)}>
          <DialogHeader>
            <DialogTitle>Generate Flashcards</DialogTitle>
          </DialogHeader>
          <div className="p-6 space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Topic (Optional)</label>
              <select
                id="flashcard-topic"
                className="w-full h-10 px-3 rounded-md border border-input bg-background"
              >
                <option value="">Entire Course</option>
                {topics.map((topic) => (
                  <option key={topic.id} value={topic.id}>
                    {topic.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Number of Cards</label>
              <Input
                type="number"
                min="5"
                max="50"
                defaultValue="20"
                id="flashcard-count"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowGenerateFlashcards(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                const count = parseInt((document.getElementById('flashcard-count') as HTMLInputElement).value);
                const topicId = (document.getElementById('flashcard-topic') as HTMLSelectElement).value || undefined;
                generateFlashcardsMutation.mutate({ topicId, count });
              }}
              disabled={generateFlashcardsMutation.isPending}
            >
              {generateFlashcardsMutation.isPending ? 'Generating...' : 'Generate'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Generate Test Dialog */}
      <Dialog open={showGenerateTest} onOpenChange={setShowGenerateTest}>
        <DialogContent onClose={() => setShowGenerateTest(false)}>
          <DialogHeader>
            <DialogTitle>Generate Practice Test</DialogTitle>
          </DialogHeader>
          <div className="p-6 space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Topic (Optional)</label>
              <select
                id="test-topic"
                className="w-full h-10 px-3 rounded-md border border-input bg-background"
              >
                <option value="">Entire Course</option>
                {topics.map((topic) => (
                  <option key={topic.id} value={topic.id}>
                    {topic.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Test Title</label>
              <Input id="test-title" placeholder="e.g., Midterm Review" />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Number of Questions</label>
              <Input type="number" min="5" max="50" defaultValue="10" id="test-count" />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Difficulty</label>
              <Select id="test-difficulty">
                <option value="basic">Basic</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowGenerateTest(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                const title = (document.getElementById('test-title') as HTMLInputElement).value;
                const count = parseInt((document.getElementById('test-count') as HTMLInputElement).value);
                const difficulty = (document.getElementById('test-difficulty') as HTMLSelectElement).value;
                const topicId = (document.getElementById('test-topic') as HTMLSelectElement).value || undefined;
                
                generateTestMutation.mutate({
                  project_id: projectId!,
                  topic_id: topicId,
                  title: title || 'Practice Test',
                  question_count: count,
                  difficulty,
                  question_types: ['multiple_choice', 'true_false', 'select_many', 'matching'],
                });
              }}
              disabled={generateTestMutation.isPending}
            >
              {generateTestMutation.isPending ? 'Generating...' : 'Generate'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}



