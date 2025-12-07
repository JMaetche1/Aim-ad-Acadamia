import { useParams } from 'react-router-dom';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { useState, useRef, useEffect } from 'react';
import { Send, Loader2, FolderTree, BookOpen, Paperclip, X, Search } from 'lucide-react';
import api from '@/services/api';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { formatTokens, formatCost } from '@/lib/utils';
import toast from 'react-hot-toast';
import UsageTracker from '@/components/Chat/UsageTracker';
import { ArticlesDialog } from '@/components/Chat/ArticleSearch';

export default function ChatPage() {
  const { chatId } = useParams<{ chatId: string }>();
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState('');
  const [attachedFiles, setAttachedFiles] = useState<Array<{ id: string; name: string }>>([]);
  const [uploading, setUploading] = useState(false);
  const [articleSearchEnabled, setArticleSearchEnabled] = useState(false);
  const [articleSearchQuery, setArticleSearchQuery] = useState('');
  const [searchedArticles, setSearchedArticles] = useState<any[]>([]);
  const [showArticlesDialog, setShowArticlesDialog] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const { data: chat, isLoading: loadingChat } = useQuery({
    queryKey: ['chat', chatId],
    queryFn: () => api.getChat(chatId!),
    enabled: !!chatId,
  });

  const { data: messages = [], isLoading: loadingMessages } = useQuery({
    queryKey: ['messages', chatId],
    queryFn: () => api.getMessagesByChat(chatId!),
    enabled: !!chatId,
  });

  const { data: project } = useQuery({
    queryKey: ['project', chat?.project_id],
    queryFn: () => api.getProject(chat!.project_id),
    enabled: !!chat?.project_id,
  });

  const { data: topic } = useQuery({
    queryKey: ['topic', chat?.topic_id],
    queryFn: () => api.getTopic(chat!.topic_id!),
    enabled: !!chat?.topic_id,
  });

  const updateChatMutation = useMutation({
    mutationFn: ({ id, model }: { id: string; model: string }) => {
      console.log(`🔄 Changing model to: ${model}`);
      return api.updateChat(id, { model });
    },
    onSuccess: (data) => {
      console.log(`✅ Model changed successfully to: ${data.model}`);
      queryClient.invalidateQueries({ queryKey: ['chat', chatId] });
      toast.success(`Model changed to ${data.model}`);
    },
    onError: (error) => {
      console.error('❌ Failed to change model:', error);
      toast.error('Failed to change model');
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingMessage]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !chat) return;

    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const uploaded = await api.uploadFile(file, chat.project_id, 'resource');
        setAttachedFiles(prev => [...prev, { id: uploaded.id, name: file.name }]);
      }
      toast.success(`${files.length} file(s) attached`);
    } catch (error) {
      toast.error('Failed to attach files');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSend = async () => {
    if (!input.trim() || !chatId || sending) return;

    const userMessage = input.trim();
    setInput('');
    setSending(true);
    setStreamingMessage('');

    try {
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: chatId,
          content: userMessage,
          project_id: chat?.project_id,
          search_articles: articleSearchEnabled,
          article_query: articleSearchQuery || userMessage,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error('No response stream');
      }

      let fullMessage = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));

              if (data.type === 'chunk') {
                fullMessage += data.content;
                setStreamingMessage(fullMessage);
              } else if (data.type === 'articles') {
                setSearchedArticles(data.articles || []);
              } else if (data.type === 'complete') {
                // Refresh messages
                queryClient.invalidateQueries({ queryKey: ['messages', chatId] });
                queryClient.invalidateQueries({ queryKey: ['chat-usage', chatId] });
                setStreamingMessage('');
              } else if (data.type === 'error') {
                toast.error(data.message);
              }
            } catch (e) {
              // Ignore parse errors for incomplete chunks
            }
          }
        }
      }
    } catch (error) {
      toast.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  if (loadingChat || loadingMessages) {
    return (
      <div className="flex items-center justify-center h-full">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!chat) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-muted-foreground">Chat not found</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="border-b border-border p-4">
        <div className="container mx-auto max-w-4xl">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h1 className="text-lg font-semibold">{chat.title}</h1>
              
              {/* Context Indicator */}
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <BookOpen className="h-3 w-3" />
                  <span>{project?.name || 'Loading...'}</span>
                </div>
                
                {topic && (
                  <>
                    <span className="text-muted-foreground">/</span>
                    <div className="flex items-center gap-1.5 text-xs">
                      <FolderTree className="h-3 w-3 text-primary" />
                      <Badge variant="secondary" className="text-xs">
                        {topic.name}
                      </Badge>
                    </div>
                  </>
                )}
                
                {!topic && (
                  <Badge variant="outline" className="text-xs">
                    Full Course Context
                  </Badge>
                )}
              </div>
            </div>

            {/* Model Switcher */}
            <div className="ml-4">
              <Select
                value={chat?.model || 'gpt-5-mini'}
                onChange={(e) => {
                  if (chat) {
                    console.log(`Model selector changed to: ${e.target.value}`);
                    updateChatMutation.mutate({ id: chat.id, model: e.target.value });
                  }
                }}
                disabled={!chat || updateChatMutation.isPending}
                className="text-xs h-8"
              >
                <optgroup label="GPT-5 Series">
                  <option value="gpt-5.1">GPT-5.1</option>
                  <option value="gpt-5-pro">GPT-5 Pro</option>
                  <option value="gpt-5">GPT-5</option>
                  <option value="gpt-5-mini">GPT-5 Mini</option>
                  <option value="gpt-5-nano">GPT-5 Nano</option>
                </optgroup>
                <optgroup label="Other">
                  <option value="gpt-4.1">GPT-4.1</option>
                  <option value="o3">O3</option>
                  <option value="claude-3-5-sonnet-20241022">Claude 3.5 Sonnet</option>
                  <option value="gemini-3-pro">Gemini 3 Pro</option>
                </optgroup>
              </Select>
            </div>
          </div>

          {/* Compact Usage Tracker */}
          <div className="mt-3">
            <UsageTracker chatId={chat.id} compact />
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="container mx-auto max-w-4xl space-y-6">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <Card
                className={`max-w-[80%] p-4 ${
                  message.role === 'user'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-card'
                }`}
              >
                <div className="markdown-content">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    rehypePlugins={[rehypeHighlight]}
                  >
                    {message.content}
                  </ReactMarkdown>
                </div>
                
                {message.role === 'assistant' && (
                  <div className="mt-3 pt-3 border-t border-border flex items-center gap-4 text-xs text-muted-foreground">
                    <span>{formatTokens(message.input_tokens + message.output_tokens)} tokens</span>
                    <span>{formatCost(message.cost)}</span>
                  </div>
                )}
              </Card>
            </div>
          ))}

          {/* Streaming message */}
          {streamingMessage && (
            <div className="flex justify-start">
              <Card className="max-w-[80%] p-4 bg-card">
                <div className="markdown-content">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    rehypePlugins={[rehypeHighlight]}
                  >
                    {streamingMessage}
                  </ReactMarkdown>
                </div>
                <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>Generating...</span>
                </div>
              </Card>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input */}
      <div className="border-t border-border p-4">
        <div className="container mx-auto max-w-4xl">
          {/* Attached Files */}
          {attachedFiles.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {attachedFiles.map((file, idx) => (
                <Badge key={idx} variant="secondary" className="text-xs pr-1">
                  <span>{file.name}</span>
                  <button
                    onClick={() => setAttachedFiles(prev => prev.filter((_, i) => i !== idx))}
                    className="ml-1 hover:bg-background rounded p-0.5"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}

          {/* Scholar Search Input - Shows when enabled */}
          {articleSearchEnabled && (
            <div className="flex gap-2 mb-3">
              <Input
                value={articleSearchQuery}
                onChange={(e) => setArticleSearchQuery(e.target.value)}
                placeholder="🔬 Scholar search terms (e.g., ANOVA statistical methods)"
                className="flex-1 text-sm"
              />
              {searchedArticles.length > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowArticlesDialog(true)}
                  className="shrink-0"
                >
                  <BookOpen className="h-3 w-3 mr-1" />
                  View {searchedArticles.length}
                </Button>
              )}
            </div>
          )}

          <div className="flex gap-2 items-end">
            {/* File Attachment Button */}
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="shrink-0"
              title="Attach files"
            >
              <Paperclip className="h-4 w-4" />
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFileSelect}
              className="hidden"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.md,.jpg,.jpeg,.png"
            />

            {/* Input */}
            <Textarea
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                // Auto-resize
                e.target.style.height = 'auto';
                e.target.style.height = Math.min(e.target.scrollHeight, 200) + 'px';
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                  // Reset height after send
                  setTimeout(() => {
                    e.target.style.height = 'auto';
                  }, 0);
                }
              }}
              placeholder="Ask a question..."
              className="resize-none min-h-[40px] max-h-[200px]"
              rows={1}
              disabled={sending}
            />

            {/* Scholar Search Toggle */}
            <Button
              type="button"
              size="icon"
              variant={articleSearchEnabled ? "default" : "ghost"}
              onClick={() => setArticleSearchEnabled(!articleSearchEnabled)}
              className={`shrink-0 ${articleSearchEnabled ? 'bg-gradient-to-r from-purple-500 to-blue-500' : ''}`}
              title={articleSearchEnabled ? "Scholar search enabled" : "Enable scholar search"}
            >
              <Search className="h-4 w-4" />
            </Button>

            {/* Send Button */}
            <Button
              onClick={handleSend}
              disabled={!input.trim() || sending}
              size="icon"
              className="shrink-0"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </div>

          <p className="text-xs text-muted-foreground mt-2">
            Press Enter to send • Shift+Enter for new line
          </p>
        </div>
      </div>

      {/* Articles Dialog */}
      <ArticlesDialog
        open={showArticlesDialog}
        onClose={() => setShowArticlesDialog(false)}
        articles={searchedArticles}
      />
    </div>
  );
}



