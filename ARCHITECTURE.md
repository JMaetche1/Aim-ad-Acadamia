# System Architecture - AiM ad Acadamia

High-level overview of the system design, architecture decisions, and data flow.

## 🏛️ System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                         Frontend                             │
│  React + TypeScript + Vite + TailwindCSS                    │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Dashboard  │  │  Chat View   │  │ Study Tools  │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Zustand Store (Global State)                        │  │
│  └──────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  TanStack Query (Data Fetching & Caching)            │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ HTTP/REST API
                              │
┌─────────────────────────────────────────────────────────────┐
│                         Backend                              │
│  Node.js + Express + TypeScript                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Routes     │  │   Services   │  │  Middleware  │     │
│  │              │  │              │  │              │     │
│  │ • Projects   │  │ • AI         │  │ • Auth       │     │
│  │ • Chats      │  │ • Files      │  │ • Rate Limit │     │
│  │ • Messages   │  │ • Context    │  │ • Errors     │     │
│  │ • Files      │  │ • Costs      │  │ • CORS       │     │
│  │ • Topics     │  │ • Study      │  │              │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│                              │                               │
│                    ┌─────────┴─────────┐                    │
│                    │                   │                     │
│          ┌─────────▼────────┐ ┌───────▼────────┐           │
│          │  sql.js Database │ │  File Storage  │           │
│          │  (SQLite)        │ │  (Filesystem)  │           │
│          └──────────────────┘ └────────────────┘           │
│                              │                               │
│          ┌─────────────────────────────────┐               │
│          │   External AI APIs               │               │
│          │  • OpenAI (GPT models)          │               │
│          │  • Anthropic (Claude)           │               │
│          │  • Google (Gemini)              │               │
│          │  • Serper (Article Search)      │               │
│          └─────────────────────────────────┘               │
└─────────────────────────────────────────────────────────────┘
```

## 🗂️ Data Models

### Core Entities

```typescript
Project (Course)
├── topics[]
│   ├── files[]
│   └── chats[]
├── files[] (syllabus, resources, policies)
├── chats[]
│   └── messages[]
│       └── usage stats
└── study tools
    ├── flashcards[]
    └── practice tests[]
        └── questions[]
```

### Database Schema

**projects** - Course information
- `id`, `name`, `code`, `semester`, `instructor`, `description`, `term`

**topics** - Hierarchical topic organization
- `id`, `project_id`, `parent_id`, `name`, `description`, `learning_objectives`

**files** - Uploaded course materials
- `id`, `project_id`, `topic_id`, `category`, `original_name`, `extracted_text`

**chats** - Conversation threads
- `id`, `project_id`, `topic_id`, `title`, `model`, `created_at`

**messages** - Chat messages
- `id`, `chat_id`, `role`, `content`, `input_tokens`, `output_tokens`, `cost`

**api_settings** - Encrypted API keys
- `openai_key`, `anthropic_key`, `gemini_key`, `serper_key`, `default_model`

## 🔄 Key Data Flows

### 1. Chat Message Flow

```
User types message
      ↓
Frontend: Send POST /api/messages
      ↓
Backend: Save user message to DB
      ↓
Backend: Get relevant context (keyword search)
      ↓
Backend: Stream AI response via SSE
      ↓
Frontend: Display chunks in real-time
      ↓
Backend: Save assistant message + costs
      ↓
Frontend: Update usage tracker
```

### 2. File Upload Flow

```
User selects file
      ↓
Frontend: Upload via POST /api/files/upload
      ↓
Backend: Validate file (type, size)
      ↓
Backend: Extract text (PDF/Word/etc)
      ↓
Backend: Save file metadata + text to DB
      ↓
Backend: Mark as "completed" (indexed)
      ↓
Frontend: Display file in UI
```

### 3. Context Retrieval Flow

```
User sends message
      ↓
Extract keywords from query
      ↓
Detect if syllabus-only query
  (grading, policy, schedule)
      ↓
If YES → Return only syllabus
      ↓
If NO → Score all files by keyword matches
      ↓
Filter files with score >= 10
      ↓
Return syllabus + top relevant files
      ↓
Inject content into AI system prompt
```

## 🧠 Design Decisions

### Why Keyword Search Over Vector Embeddings?

**Pros:**
- ✅ **Zero Setup**: No external services or configuration
- ✅ **Transparent**: Clear why files are included
- ✅ **Fast**: No embedding generation time
- ✅ **Cost-Effective**: No OpenAI embedding API calls
- ✅ **Predictable**: Consistent results

**Cons:**
- ❌ **Less Semantic**: Doesn't understand synonyms/concepts
- ❌ **Exact Match**: Requires keyword overlap
- ❌ **No Similarity**: Can't find conceptually similar content

**Decision**: Keyword search is sufficient for course materials where:
1. Syllabuses contain clear keywords (grade, exam, policy)
2. Topics have defined learning objectives (keyword-rich)
3. Queries are usually direct (not abstract/metaphorical)
4. Speed and simplicity are more valuable than perfect retrieval

### Why sql.js Over better-sqlite3?

**Pros:**
- ✅ **Zero Config**: No native compilation
- ✅ **Windows Compatible**: No Build Tools required
- ✅ **Cross-Platform**: Same code everywhere
- ✅ **Simple**: Pure JavaScript/WASM

**Cons:**
- ❌ **Performance**: Slower than native
- ❌ **Memory**: Database loaded into memory
- ❌ **Concurrency**: Not designed for multiple users

**Decision**: For a single-user desktop application, sql.js is perfect:
- Performance is sufficient (queries < 50ms)
- Database size is small (< 100MB typical)
- No concurrent access needed
- Eliminates build complexity

### Why Streaming Over Batch Responses?

**Pros:**
- ✅ **Better UX**: Immediate feedback
- ✅ **Perceived Speed**: Feels faster
- ✅ **Cancellable**: Can stop mid-generation
- ✅ **Progressive Display**: See thinking process

**Implementation:**
- Server-Sent Events (SSE) for streaming
- Chunked responses from AI providers
- Real-time token/cost updates
- Clean connection handling

### Smart Context Strategy

**Syllabus-Only Detection:**
```typescript
const syllabusKeywords = [
  'grade', 'grading', 'weight', 'percent',
  'exam', 'test', 'assignment', 'evaluation',
  'policy', 'schedule', 'deadline', 'instructor',
  'office', 'hours', 'textbook', 'syllabus'
];

if (query matches syllabusKeywords) {
  return [syllabus]; // Only ~30k chars
} else {
  return [syllabus, ...topRelevantFiles]; // ~50-100k chars
}
```

**Relevance Scoring:**
```typescript
score = keywordMatches.count;
if (score < 10) exclude; // Not relevant enough
if (file.category === 'syllabus') score *= 10; // Always include
```

## 🔐 Security Architecture

### API Key Management

```
User enters key
      ↓
Frontend: POST /api/settings
      ↓
Backend: Encrypt with AES-256-CBC
      ↓
Backend: Save encrypted key to DB
      ↓
Backend: Return masked key (sk-...abc)
      ↓
Frontend: Display "Key Configured"
```

**Encryption:**
```typescript
// Encrypt (save)
const iv = crypto.randomBytes(16);
const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
const encrypted = cipher.update(text) + cipher.final();
return iv:encrypted;

// Decrypt (use)
const [iv, encrypted] = text.split(':');
const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
const decrypted = decipher.update(encrypted) + decipher.final();
```

### Rate Limiting

```
Request arrives
      ↓
Check IP address
      ↓
If localhost in dev → Allow
      ↓
Otherwise, check request count
      ↓
If > 100 in 15min → 429 Error
      ↓
Otherwise → Allow + increment counter
```

### File Upload Validation

```
File uploaded
      ↓
Check file size (< 50MB)
      ↓
Check MIME type (whitelist)
      ↓
Generate unique filename
      ↓
Move to safe directory
      ↓
Extract text (read-only)
      ↓
Never execute uploaded files
```

## 📊 Cost Tracking Architecture

### Token Counting

```
AI Request
      ↓
Count prompt tokens (estimated: chars / 4)
      ↓
Get actual usage from API response
      ↓
Calculate cost: (input_tokens * in_price) + (output_tokens * out_price)
      ↓
Convert to CAD (*1.4)
      ↓
Save to usage table + message record
```

### Aggregation

- **Per Message**: Exact tokens and cost
- **Per Chat**: SUM(messages.cost)
- **Per Project**: SUM(all chats + study tools)
- **Total**: SUM(all projects)

### Display

- **Real-time**: Updates during streaming
- **Compact**: Small badge at top of chat
- **Detailed**: Full breakdown in statistics

## 🎯 Performance Considerations

### Frontend Optimizations

- **React Query**: Automatic caching and deduplication
- **Lazy Loading**: Code splitting by route
- **Memoization**: useMemo for expensive calculations
- **Optimistic Updates**: Immediate UI feedback

### Backend Optimizations

- **Database Indexing**: Primary keys on all tables
- **Streaming**: Chunked responses reduce memory
- **Async**: Non-blocking I/O for file operations
- **Caching**: In-memory AI service instances

### File Processing

- **Async Extraction**: Don't block upload response
- **Size Limits**: Prevent memory exhaustion
- **Text Only**: Don't store raw file data in DB
- **Selective Loading**: Only load needed text

## 🔮 Scalability Considerations

### Current Limits

- **Users**: Single-user (no concurrent access)
- **Database Size**: ~100MB typical, 1GB max practical
- **File Storage**: Limited by disk space
- **Concurrent Chats**: One per user (session-based)

### To Scale Up

**Multi-User Support:**
1. Replace sql.js with PostgreSQL
2. Add user authentication
3. Implement row-level security
4. Use connection pooling

**Distributed Storage:**
1. Move files to S3/cloud storage
2. Implement CDN for file serving
3. Add file cleanup/archival

**Performance:**
1. Add Redis caching layer
2. Implement proper vector database (if needed)
3. Add background job queue
4. Horizontal scaling with load balancer

## 📐 Code Organization Principles

### Backend

- **Routes**: HTTP handling only, delegate to services
- **Services**: Business logic, reusable functions
- **Middleware**: Cross-cutting concerns (auth, logging)
- **Types**: Shared interfaces, strong typing

### Frontend

- **Pages**: Route-level components
- **Components**: Reusable UI pieces
- **Services**: API communication
- **Store**: Global state (minimal)
- **Lib**: Pure utilities

### Key Principles

1. **Separation of Concerns**: Each module has one responsibility
2. **DRY**: Shared logic in services/utilities
3. **Type Safety**: TypeScript everywhere
4. **Error Handling**: Consistent patterns
5. **Logging**: Strategic console.log for debugging

---

**This architecture supports ~1000 courses, ~10,000 files, ~100,000 messages on a typical laptop.**


