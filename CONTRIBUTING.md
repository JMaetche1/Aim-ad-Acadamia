# Contributing to AiM ad Acadamia

Thank you for your interest in improving AiM ad Acadamia! This guide will help you understand the codebase and make contributions.

## 🏗️ Code Structure

### Backend Architecture

```
backend/src/
├── routes/          # Express route handlers (API endpoints)
├── services/        # Business logic
│   ├── ai/         # AI provider integrations
│   ├── embeddings.ts    # Context retrieval
│   ├── file-processor.ts # Text extraction
│   └── cost-tracking.ts  # Usage analytics
├── database/       # Database setup and schema
├── middleware/     # Express middleware
└── types/          # TypeScript interfaces
```

**Key Files:**
- `routes/messages.ts` - Chat message handling and AI streaming
- `services/embeddings.ts` - Keyword-based context retrieval
- `services/ai/*.ts` - AI provider implementations
- `database/setup.ts` - sql.js wrapper with persistence

### Frontend Architecture

```
frontend/src/
├── pages/          # Route components
├── components/     # Reusable UI components
│   ├── ui/        # Base components
│   ├── Chat/      # Chat-specific
│   ├── StudyTools/ # Flashcards, tests
│   └── Project/   # Course management
├── services/       # API client (axios)
├── store/          # Zustand state management
└── lib/            # Utilities
```

**Key Files:**
- `pages/ChatPage.tsx` - Main chat interface
- `components/StudyTools/` - Flashcard and test viewers
- `services/api.ts` - API client with all endpoints
- `store/useStore.ts` - Global state management

## 🛠️ Development Setup

### Prerequisites
- Node.js 24+ (LTS)
- npm
- Code editor (VS Code recommended)

### Getting Started
```bash
# Install dependencies
npm run install:all

# Start development servers
npm run dev
```

## 📝 Coding Guidelines

### TypeScript
- **Always use types**: Define interfaces for all data structures
- **Avoid `any`**: Use `unknown` and type guards if type is unclear
- **Null safety**: Handle `undefined` and `null` explicitly

### Backend Patterns

**API Routes:**
```typescript
// ✅ Good - proper error handling
router.get('/:id', async (req, res) => {
  try {
    const item = db.prepare('SELECT * FROM items WHERE id = ?').get(req.params.id);
    if (!item) {
      throw new AppError(404, 'Item not found');
    }
    res.json(item);
  } catch (error) {
    // Error middleware handles AppError
    throw error;
  }
});
```

**Database Queries:**
```typescript
// ✅ Good - convert undefined to null for sql.js
const topicId = topic_id || null;
stmt.run(id, name, topicId, Date.now());

// ❌ Bad - sql.js can't handle undefined
stmt.run(id, name, topic_id, Date.now());
```

**Async Functions:**
```typescript
// ✅ Good - proper async/await with error handling
async function generateFlashcards(...) {
  try {
    const response = await aiService.generateCompletion(prompt);
    return JSON.parse(response);
  } catch (error) {
    console.error('Generation failed:', error);
    throw new AppError(500, 'Failed to generate flashcards');
  }
}
```

### Frontend Patterns

**React Hooks:**
```typescript
// ✅ Good - proper dependency array
useEffect(() => {
  loadData();
}, []); // Empty array = run once

// ✅ Good - cleanup
useEffect(() => {
  const timer = setInterval(update, 1000);
  return () => clearInterval(timer);
}, [update]);
```

**React Query:**
```typescript
// ✅ Good - proper query key and error handling
const { data, isLoading, error } = useQuery({
  queryKey: ['items', itemId],
  queryFn: () => api.getItem(itemId),
  enabled: !!itemId,
});

// ✅ Good - mutation with optimistic updates
const mutation = useMutation({
  mutationFn: api.updateItem,
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['items'] });
  },
});
```

**Error Handling:**
```typescript
// ✅ Good - user-friendly error messages
try {
  await api.uploadFile(file);
  toast.success('File uploaded!');
} catch (error) {
  console.error('Upload failed:', error);
  toast.error(`Failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
}
```

## 🧪 Testing Changes

### Manual Testing Checklist

**When modifying context retrieval:**
- [ ] Upload a syllabus with grading info
- [ ] Ask about grading → Should only use syllabus
- [ ] Ask about topic content → Should include relevant files
- [ ] Check backend logs for context sources used

**When modifying AI integration:**
- [ ] Test with all three providers (OpenAI, Anthropic, Google)
- [ ] Verify streaming responses work
- [ ] Check cost tracking is accurate
- [ ] Test model switching mid-conversation

**When modifying database:**
- [ ] Test with empty database
- [ ] Test with populated database
- [ ] Check data persists after restart
- [ ] Verify no data loss on errors

**When modifying UI:**
- [ ] Test responsive layout (mobile/desktop)
- [ ] Check dark mode compatibility
- [ ] Verify loading states
- [ ] Test error states

## 🐛 Debugging Tips

### Backend Issues

**Check Database:**
```typescript
// Add temporary logging
const result = db.prepare('SELECT * FROM table WHERE id = ?').get(id);
console.log('Query result:', result);
```

**Trace AI Requests:**
```typescript
// In services/ai/*.ts
console.log('Prompt:', prompt.substring(0, 200));
console.log('Response:', response.substring(0, 200));
```

**Monitor Context:**
```typescript
// In services/embeddings.ts
console.log('Context sources:', sources.map(s => ({
  name: s.name,
  contentLength: s.content?.length
})));
```

### Frontend Issues

**React Query DevTools:**
```typescript
// Add to App.tsx during development
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

<ReactQueryDevtools initialIsOpen={false} />
```

**Check Network:**
- Open Browser DevTools (F12)
- Go to Network tab
- Filter by XHR/Fetch
- Check request/response payloads

**Component State:**
```typescript
// Add temporary logging
console.log('Current state:', { input, sending, messages });
```

## 📦 Adding New Features

### Adding a New AI Model

1. **Update pricing** in `services/ai/*.ts`:
```typescript
const pricing: Record<string, { input: number; output: number }> = {
  'new-model': { input: 0.001 / 1000, output: 0.002 / 1000 },
  // ...
};
```

2. **Add to Settings** in `pages/SettingsPage.tsx`:
```typescript
<option value="new-model">New Model</option>
```

3. **Test cost tracking** to ensure accurate billing

### Adding a New File Type

1. **Add extractor** in `services/file-processor.ts`:
```typescript
if (mimeType === 'application/new-type') {
  return await extractFromNewType(filePath);
}
```

2. **Update allowed types** in `routes/files.ts` and frontend file inputs

3. **Test extraction** with sample files

### Adding a New Study Tool

1. **Backend generation** in `services/study-tools.ts`
2. **Frontend viewer** in `components/StudyTools/`
3. **Route** in `routes/studyTools.ts`
4. **UI integration** in `pages/StudyToolsPage.tsx`

## 🔒 Security Considerations

### API Keys
- **Never log decrypted keys**
- **Always encrypt before storing**
- **Mask in UI after saving**

### User Input
- **Validate all inputs** on backend
- **Sanitize file names** before storage
- **Check file sizes** before processing
- **Limit rate of requests** per user

### File Uploads
- **Validate MIME types**
- **Scan for malicious content** (if possible)
- **Isolate uploaded files** from executable paths
- **Set appropriate permissions**

## 📄 Documentation

### When to Update Docs

**README.md** - When adding major features or changing setup
**QUICK_START.md** - When changing installation steps
**CHANGELOG.md** - For all user-facing changes
**Code Comments** - For complex logic or non-obvious decisions

### Comment Style

```typescript
// ✅ Good - explains WHY
// Convert undefined to null because sql.js doesn't handle undefined
const value = input || null;

// ❌ Bad - explains WHAT (obvious from code)
// Set value to null if input is falsy
const value = input || null;
```

## 🤝 Pull Request Guidelines

If this project ever becomes collaborative:

1. **Branch naming**: `feature/description` or `fix/description`
2. **Commit messages**: Clear and descriptive
3. **Test thoroughly**: Manual testing checklist
4. **Update docs**: If user-facing changes
5. **No breaking changes**: Without major version bump

## 💡 Getting Help

### Common Issues

**"Database locked" errors:**
- sql.js doesn't support concurrent access
- Ensure only one operation at a time

**"Module not found" errors:**
- Run `npm install` in affected directory
- Check import paths are correct

**Context not working:**
- Check file extraction in backend logs
- Verify keywords match query terms
- Ensure files are in correct category

### Resources

- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [React Documentation](https://react.dev/)
- [TanStack Query](https://tanstack.com/query/latest)
- [Express Guide](https://expressjs.com/en/guide/routing.html)

---

**Happy coding! 🎉**


