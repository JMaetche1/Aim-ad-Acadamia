import { useState } from 'react';
import { Search, X, ExternalLink, BookOpen, ChevronDown, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';

interface Article {
  title: string;
  authors: string;
  url: string;
  snippet: string;
}

interface ArticleSearchProps {
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  articles: Article[];
  onViewArticles: () => void;
}

export default function ArticleSearch({
  enabled,
  onToggle,
  searchQuery,
  onSearchQueryChange,
  articles,
  onViewArticles,
}: ArticleSearchProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="relative">
      {/* Compact Toggle Button */}
      <button
        onClick={() => {
          if (!enabled) {
            onToggle(true);
            setExpanded(true);
          } else {
            setExpanded(!expanded);
          }
        }}
        className={`
          flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all
          ${enabled 
            ? 'bg-gradient-to-r from-purple-500/10 to-blue-500/10 text-primary border border-primary/20 shadow-sm' 
            : 'bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground'
          }
        `}
      >
        <div className="relative">
          <Search className="h-4 w-4" />
          {enabled && (
            <div className="absolute -top-1 -right-1 h-2 w-2 bg-green-500 rounded-full animate-pulse" />
          )}
        </div>
        <span className="hidden sm:inline">Scholar Search</span>
        {enabled && articles.length > 0 && (
          <Badge variant="secondary" className="text-xs px-1.5 py-0">
            {articles.length}
          </Badge>
        )}
        <ChevronDown className={`h-3 w-3 transition-transform ${expanded ? 'rotate-180' : ''}`} />
      </button>

      {/* Expanded Panel */}
      {enabled && expanded && (
        <div className="absolute top-full left-0 right-0 mt-2 z-10 bg-background border border-border rounded-lg shadow-lg p-4 space-y-3 animate-in slide-in-from-top-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Scholarly Article Search</span>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                onToggle(false);
                setExpanded(false);
                onSearchQueryChange('');
              }}
              className="h-6 w-6 p-0"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>

          <div className="space-y-2">
            <Input
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Search terms (e.g., statistical significance, ANOVA methods)"
              className="text-sm"
              autoFocus
            />
            <p className="text-xs text-muted-foreground">
              AI will search peer-reviewed articles and use them to enhance answers
            </p>
          </div>

          {articles.length > 0 && (
            <div className="pt-2 border-t">
              <Button
                size="sm"
                variant="outline"
                onClick={onViewArticles}
                className="w-full"
              >
                <BookOpen className="h-3 w-3 mr-2" />
                View {articles.length} Article{articles.length > 1 ? 's' : ''} Found
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface ArticlesDialogProps {
  open: boolean;
  onClose: () => void;
  articles: Article[];
}

export function ArticlesDialog({ open, onClose, articles }: ArticlesDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent onClose={onClose} className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Scholarly Articles Found ({articles.length})</DialogTitle>
        </DialogHeader>
        <div className="max-h-[60vh] overflow-y-auto space-y-3 p-4">
          {articles.map((article, idx) => (
            <Card key={idx} className="p-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-medium text-sm leading-tight flex-1">
                    {article.title}
                  </h3>
                  {article.url && (
                    <a
                      href={article.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline shrink-0"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </div>
                {article.authors && (
                  <p className="text-xs text-muted-foreground">{article.authors}</p>
                )}
                {article.snippet && (
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {article.snippet}
                  </p>
                )}
              </div>
            </Card>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

