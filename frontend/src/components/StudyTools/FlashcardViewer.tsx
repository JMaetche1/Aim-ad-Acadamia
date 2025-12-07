import { useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Flashcard } from '@/types';

interface FlashcardViewerProps {
  flashcards: Flashcard[];
}

export default function FlashcardViewer({ flashcards }: FlashcardViewerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  if (flashcards.length === 0) {
    return (
      <p className="text-center text-muted-foreground py-8">
        No flashcards yet. Generate some to start studying!
      </p>
    );
  }

  const currentCard = flashcards[currentIndex];

  const handleNext = () => {
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % flashcards.length);
  };

  const handlePrevious = () => {
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev - 1 + flashcards.length) % flashcards.length);
  };

  const handleFlip = () => {
    setIsFlipped(!isFlipped);
  };

  return (
    <div className="space-y-4">
      {/* Card Counter */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{flashcards.length} flashcards available</span>
        <span>Card {currentIndex + 1} of {flashcards.length}</span>
      </div>

      {/* Flashcard */}
      <div 
        className="relative h-80 cursor-pointer perspective-1000"
        onClick={handleFlip}
      >
        <div
          className={`relative w-full h-full transition-transform duration-500 preserve-3d ${
            isFlipped ? 'rotate-y-180' : ''
          }`}
          style={{
            transformStyle: 'preserve-3d',
            transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          }}
        >
          {/* Front of card */}
          <Card
            className={`absolute inset-0 backface-hidden bg-primary/5 border-2 border-primary/20 hover:border-primary/40 transition-colors overflow-hidden ${
              isFlipped ? 'invisible' : 'visible'
            }`}
            style={{ backfaceVisibility: 'hidden' }}
          >
            <div className="h-full flex flex-col p-6">
              <div className="text-xs font-medium text-primary uppercase tracking-wide text-center mb-4">
                Question
              </div>
              <div className="flex-1 overflow-y-auto px-4 my-2">
                <div className="flex items-center justify-center min-h-full">
                  <p className="text-lg font-medium leading-relaxed text-center break-words whitespace-pre-wrap max-w-full">
                    {currentCard.front}
                  </p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground text-center mt-4">
                Click to reveal answer
              </p>
            </div>
          </Card>

          {/* Back of card */}
          <Card
            className={`absolute inset-0 backface-hidden bg-green-500/5 border-2 border-green-500/20 overflow-hidden ${
              !isFlipped ? 'invisible' : 'visible'
            }`}
            style={{
              backfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
            }}
          >
            <div className="h-full flex flex-col p-6">
              <div className="text-xs font-medium text-green-600 dark:text-green-400 uppercase tracking-wide text-center mb-4">
                Answer
              </div>
              <div className="flex-1 overflow-y-auto px-4 my-2">
                <p className="text-base leading-relaxed break-words whitespace-pre-wrap max-w-full">
                  {currentCard.back}
                </p>
              </div>
              <p className="text-xs text-muted-foreground text-center mt-4">
                Click to flip back
              </p>
            </div>
          </Card>
        </div>
      </div>

      {/* Navigation Controls */}
      <div className="flex items-center justify-between gap-2">
        <Button
          onClick={(e) => {
            e.stopPropagation();
            handlePrevious();
          }}
          variant="outline"
          size="sm"
          disabled={flashcards.length <= 1}
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          Previous
        </Button>

        <Button
          onClick={(e) => {
            e.stopPropagation();
            setIsFlipped(false);
          }}
          variant="ghost"
          size="sm"
          title="Reset flip"
        >
          <RotateCcw className="h-4 w-4" />
        </Button>

        <Button
          onClick={(e) => {
            e.stopPropagation();
            handleNext();
          }}
          variant="outline"
          size="sm"
          disabled={flashcards.length <= 1}
        >
          Next
          <ChevronRight className="h-4 w-4 ml-1" />
        </Button>
      </div>

      {/* Keyboard Shortcuts Hint */}
      <p className="text-xs text-center text-muted-foreground">
        Tip: Click card to flip • Use arrow buttons to navigate
      </p>
    </div>
  );
}

