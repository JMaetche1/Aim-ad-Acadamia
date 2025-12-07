import { useState } from 'react';
import { ChevronLeft, ChevronRight, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

interface Question {
  id: string;
  question_text: string;
  question_type: string;
  options?: string;
  correct_answer: string;
  explanation: string;
  difficulty: string;
  order_index: number;
}

interface PracticeTest {
  id: string;
  title: string;
  description?: string;
  questions?: Question[];
}

interface PracticeTestViewerProps {
  test: PracticeTest;
  onClose: () => void;
}

export default function PracticeTestViewer({ test, onClose }: PracticeTestViewerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [showResults, setShowResults] = useState(false);

  if (!test.questions || test.questions.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">No questions available for this test.</p>
        <Button onClick={onClose} className="mt-4">Back to Study Tools</Button>
      </div>
    );
  }

  const currentQuestion = test.questions[currentIndex];
  const options = currentQuestion.options ? currentQuestion.options.split('|||') : [];

  const handleAnswer = (answer: string) => {
    setAnswers({ ...answers, [currentIndex]: answer });
  };

  const handleNext = () => {
    if (currentIndex < test.questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleSubmit = () => {
    setShowResults(true);
  };

  const calculateScore = () => {
    let correct = 0;
    test.questions?.forEach((q, idx) => {
      const userAnswer = answers[idx];
      const correctAnswer = q.correct_answer;

      if (!userAnswer) return;

      if (q.question_type === 'select_many') {
        // Compare arrays (order doesn't matter)
        const userAnswers = userAnswer.split('|||').sort();
        const correctAnswers = correctAnswer.split('|||').sort();
        if (JSON.stringify(userAnswers) === JSON.stringify(correctAnswers)) {
          correct++;
        }
      } else if (q.question_type === 'matching') {
        // Compare all matches
        if (userAnswer === correctAnswer) {
          correct++;
        }
      } else {
        // Standard comparison for multiple_choice and true_false
        if (userAnswer.toLowerCase().trim() === correctAnswer.toLowerCase().trim()) {
          correct++;
        }
      }
    });
    return { correct, total: test.questions?.length || 0 };
  };

  if (showResults) {
    const { correct, total } = calculateScore();
    const percentage = Math.round((correct / total) * 100);

    return (
      <div className="space-y-6">
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-bold">Test Results</h2>
          <div className="text-6xl font-bold text-primary">{percentage}%</div>
          <p className="text-lg">
            You got <span className="font-bold text-green-600">{correct}</span> out of{' '}
            <span className="font-bold">{total}</span> correct
          </p>
        </div>

        <div className="space-y-4">
          {test.questions?.map((q, idx) => {
            const userAnswer = answers[idx];
            let isCorrect = false;

            if (q.question_type === 'select_many') {
              const userAnswers = userAnswer?.split('|||').sort() || [];
              const correctAnswers = q.correct_answer.split('|||').sort();
              isCorrect = JSON.stringify(userAnswers) === JSON.stringify(correctAnswers);
            } else if (q.question_type === 'matching') {
              isCorrect = userAnswer === q.correct_answer;
            } else {
              isCorrect = userAnswer?.toLowerCase().trim() === q.correct_answer.toLowerCase().trim();
            }

            return (
              <Card key={q.id} className={`p-4 ${isCorrect ? 'border-green-500' : 'border-red-500'}`}>
                <div className="flex items-start gap-3">
                  <div className="mt-1">
                    {isCorrect ? (
                      <Check className="h-5 w-5 text-green-600" />
                    ) : (
                      <X className="h-5 w-5 text-red-600" />
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <p className="font-medium">Question {idx + 1}: {q.question_text}</p>
                      <Badge variant="outline" className="text-xs">{q.question_type.replace('_', ' ')}</Badge>
                    </div>
                    {!isCorrect && (
                      <>
                        <p className="text-sm text-red-600">
                          Your answer: {userAnswer?.replace(/\|\|\|/g, ', ') || 'No answer'}
                        </p>
                        <p className="text-sm text-green-600">
                          Correct answer: {q.correct_answer.replace(/\|\|\|/g, ', ')}
                        </p>
                      </>
                    )}
                    {isCorrect && (
                      <p className="text-sm text-green-600">✓ Correct!</p>
                    )}
                    <p className="text-sm text-muted-foreground italic">{q.explanation}</p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        <div className="flex gap-2">
          <Button onClick={onClose} variant="outline" className="flex-1">
            Back to Study Tools
          </Button>
          <Button
            onClick={() => {
              setShowResults(false);
              setAnswers({});
              setCurrentIndex(0);
            }}
            className="flex-1"
          >
            Retake Test
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Progress */}
      <div className="flex items-center justify-between text-sm">
        <Badge variant="outline">{currentQuestion.difficulty}</Badge>
        <span className="text-muted-foreground">
          Question {currentIndex + 1} of {test.questions.length}
        </span>
      </div>

      {/* Question */}
      <Card className="p-6">
        <h3 className="text-lg font-medium mb-4">{currentQuestion.question_text}</h3>

        {currentQuestion.question_type === 'multiple_choice' && (
          <div className="space-y-2">
            {options.map((option, idx) => (
              <label
                key={idx}
                className={`flex items-center p-3 border rounded-lg cursor-pointer transition-colors ${
                  answers[currentIndex] === option
                    ? 'border-primary bg-primary/5'
                    : 'hover:border-primary/50'
                }`}
              >
                <input
                  type="radio"
                  name={`question-${currentIndex}`}
                  value={option}
                  checked={answers[currentIndex] === option}
                  onChange={(e) => handleAnswer(e.target.value)}
                  className="mr-3"
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
        )}

        {currentQuestion.question_type === 'true_false' && (
          <div className="space-y-2">
            {['True', 'False'].map((option) => (
              <label
                key={option}
                className={`flex items-center p-3 border rounded-lg cursor-pointer transition-colors ${
                  answers[currentIndex] === option
                    ? 'border-primary bg-primary/5'
                    : 'hover:border-primary/50'
                }`}
              >
                <input
                  type="radio"
                  name={`question-${currentIndex}`}
                  value={option}
                  checked={answers[currentIndex] === option}
                  onChange={(e) => handleAnswer(e.target.value)}
                  className="mr-3"
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
        )}

        {currentQuestion.question_type === 'select_many' && (
          <div className="space-y-2">
            {options.map((option, idx) => {
              const currentAnswers = answers[currentIndex]?.split('|||') || [];
              const isSelected = currentAnswers.includes(option);
              
              return (
                <label
                  key={idx}
                  className={`flex items-center p-3 border rounded-lg cursor-pointer transition-colors ${
                    isSelected ? 'border-primary bg-primary/5' : 'hover:border-primary/50'
                  }`}
                >
                  <input
                    type="checkbox"
                    value={option}
                    checked={isSelected}
                    onChange={(e) => {
                      let newAnswers = [...currentAnswers];
                      if (e.target.checked) {
                        newAnswers.push(option);
                      } else {
                        newAnswers = newAnswers.filter(a => a !== option);
                      }
                      handleAnswer(newAnswers.join('|||'));
                    }}
                    className="mr-3"
                  />
                  <span>{option}</span>
                </label>
              );
            })}
            <p className="text-xs text-muted-foreground mt-2">Select all that apply</p>
          </div>
        )}

        {currentQuestion.question_type === 'matching' && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground mb-3">Match the items:</p>
            {options.map((option, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <span className="flex-1 p-2 border rounded bg-muted">{option.split('::')[0]}</span>
                <span className="text-muted-foreground">→</span>
                <select
                  value={answers[currentIndex]?.split('|||')[idx] || ''}
                  onChange={(e) => {
                    const currentMatches = answers[currentIndex]?.split('|||') || new Array(options.length).fill('');
                    currentMatches[idx] = e.target.value;
                    handleAnswer(currentMatches.join('|||'));
                  }}
                  className="flex-1 p-2 border rounded bg-background"
                >
                  <option value="">Select match...</option>
                  {options.map((opt, i) => (
                    <option key={i} value={opt.split('::')[1]}>
                      {opt.split('::')[1]}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Button
          onClick={handlePrevious}
          variant="outline"
          disabled={currentIndex === 0}
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          Previous
        </Button>

        {currentIndex === test.questions.length - 1 ? (
          <Button onClick={handleSubmit} disabled={Object.keys(answers).length === 0}>
            Submit Test
          </Button>
        ) : (
          <Button onClick={handleNext}>
            Next
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        )}
      </div>

      <Button onClick={onClose} variant="ghost" className="w-full">
        Exit Test
      </Button>
    </div>
  );
}

