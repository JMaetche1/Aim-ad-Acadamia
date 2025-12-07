# Changelog - AiM ad Acadamia

All notable changes and updates to this project.

## [1.0.0] - December 2025 - Initial Release

### 🎉 Core Features
- **Multi-AI Support**: GPT-5 series, GPT-4.1, O-series, Claude 3.5, Gemini 3 Pro
- **Course Management**: Create, organize, and manage university courses
- **Topic Hierarchy**: Organize materials by topics with learning objectives
- **Smart Context Retrieval**: Keyword-based search with relevance scoring
- **Real-time Chat**: Streaming AI responses with live cost tracking in CAD
- **File Management**: Upload, view, and delete PDFs, Word docs, PowerPoint, text files

### 📚 Study Tools
- **Interactive Flashcards**: 3D flip animation, navigation, scrollable content
- **Auto-Graded Practice Tests**: Multiple choice, true/false, select many, matching
- **Context-Aware Generation**: Uses learning objectives and course materials
- **Bloom's Taxonomy**: Challenging questions that require course knowledge

### 🎨 User Interface
- **Modern Design**: Apple/Google-inspired clean interface
- **Responsive**: Works on desktop and mobile
- **Live Model Switching**: Change AI models directly in chat
- **Compact UI**: Auto-expanding inputs, minimal icons
- **Secure Keys**: Masked API keys with update/delete options
- **Usage Tracking**: Real-time token and cost monitoring

### 🛠️ Technical
- **Backend**: Node.js + Express + TypeScript
- **Frontend**: React 18 + Vite + TailwindCSS
- **Database**: sql.js (embedded SQLite) for zero-config
- **Context Search**: Intelligent keyword-based relevance scoring
- **File Processing**: PDF, Word, PowerPoint text extraction
- **Security**: AES-256 encryption, rate limiting, input sanitization

## Key Implementation Decisions

### Why sql.js Instead of better-sqlite3?
- **Zero Configuration**: No native compilation required (no Visual Studio Build Tools)
- **Windows Compatible**: Works out-of-the-box on Windows without setup
- **Cross-Platform**: Consistent behavior across all operating systems
- **Sufficient Performance**: Fast enough for single-user applications

### Why Keyword Search Instead of Vector Embeddings?
- **No External Dependencies**: No ChromaDB server or external services required
- **Instant Setup**: Works immediately without configuration
- **Predictable**: Transparent keyword matching with clear relevance scoring
- **Efficient**: Only sends relevant materials (syllabus for policy questions, etc.)
- **Cost-Effective**: No embedding generation costs

### Smart Context Strategy
- **Syllabus-Only Keywords**: Automatically detects grading/policy questions
- **Relevance Threshold**: Requires 10+ keyword matches for non-syllabus files
- **Full Syllabus**: Always sends complete syllabus text for comprehensive answers
- **Focused Context**: Topic-level chats use only relevant topic materials

## Migration Notes

### From ChromaDB to Keyword Search
- Removed all ChromaDB dependencies
- Implemented keyword-based relevance scoring
- Added syllabusOnly keyword detection
- Maintained backward compatibility with existing file structure

### From better-sqlite3 to sql.js
- Rewrote database wrapper for sql.js async API
- Updated all queries to use proper parameter binding
- Added proper error handling for undefined/null values
- Implemented database persistence with file saving/loading

## Future Enhancements (Potential)

### Could Add
- [ ] OCR support for scanned PDFs
- [ ] More question types (short answer with AI grading)
- [ ] Flashcard spaced repetition tracking
- [ ] Study session analytics and insights
- [ ] Export study materials to various formats
- [ ] Collaboration features (share courses/flashcards)
- [ ] Mobile app (React Native)

### Decided Against
- ❌ **Vector Embeddings**: Too complex, keyword search works well
- ❌ **External Vector DB**: Adds deployment complexity
- ❌ **Native SQLite**: Requires build tools, sql.js is simpler
- ❌ **Cloud Storage**: Keep everything local for privacy

## Known Limitations

### PDF Extraction
- **Scanned PDFs**: Cannot extract text from image-based PDFs (no OCR)
- **Complex Layouts**: Tables and graphics may not extract properly
- **Solution**: Use text-based PDFs or re-export from Word/Google Docs

### Context Size
- **Full Syllabus**: Sent in its entirety (can be large)
- **Chunked Files**: Non-syllabus files limited to 5000 chars
- **Token Limits**: Very large courses may hit model context limits
- **Solution**: Use topic-level chats for focused context

### Database
- **Single-User**: sql.js is not designed for concurrent access
- **In-Memory**: Database loaded into memory (fine for local use)
- **Backup**: Manual backup of database.db file required

## Security Considerations

### API Keys
- **Encrypted Storage**: AES-256-CBC encryption at rest
- **Masked Display**: Keys never shown after initial save
- **Environment Variables**: Encryption key in .env file
- **User Control**: Easy update/delete of individual keys

### Rate Limiting
- **Development**: Bypassed for localhost
- **Production**: 100 requests per 15 minutes per IP
- **Prevents Abuse**: Protects against API key theft/misuse

### File Uploads
- **Size Limits**: 50MB default (configurable)
- **Type Validation**: Only allowed file types accepted
- **Directory Structure**: Files organized by project/topic
- **No Execution**: Files stored as data, never executed

---

**Version 1.0.0 - Stable and ready for university students! 🎓**


