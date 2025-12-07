# AiM ad Acadamia

> *A perfect palindrome for the perfect AI academic assistant*

A comprehensive AI-powered study assistant for university courses with support for multiple cutting-edge AI models, intelligent context management, and robust study tools.

## ⚠️ Security Notice

**Before using this application:**
1. Generate a secure encryption key (instructions below)
2. Never commit your `.env` file or database to git
3. Your API keys are encrypted and stored locally only
4. See [SECURITY.md](SECURITY.md) for complete security information

**This is local-first software** - all data stays on your machine, no cloud services used.

## ✨ Features

### 🎓 Core Features
- **Multi-Course Management**: Organize materials by course with hierarchical topic structure
- **AI Chat Interface**: ChatGPT-like interface with real-time streaming responses
- **Latest AI Models**: GPT-5 series, GPT-4.1, O-series, Claude 3.5, Gemini 3 Pro & Deep Think
- **Smart Context Retrieval**: Intelligent keyword-based search that only sends relevant course materials
- **Topic-Level Chats**: Create chats focused on specific topics with targeted context
- **Real-Time Cost Tracking**: Monitor usage and costs in CAD with live updates during conversations
- **File Management**: Upload, view, and delete PDFs, Word docs, PowerPoint, and text files
- **Scholarly Article Search**: Powered by Serper API for finding peer-reviewed research

### 📚 Study Tools
- **Interactive Flashcards**: 3D flip animation, full-text display, navigation through card decks
- **Auto-Graded Practice Tests**: Multiple choice, true/false, select many, and matching questions
- **Context-Aware Generation**: Study tools use learning objectives and course materials
- **Challenging Questions**: Bloom's Taxonomy-based questions that require course knowledge
- **Usage Tracking**: Monitor tokens and costs for all study tool generations

### 🎨 Modern UI/UX
- **Clean Design**: Apple/Google-inspired interface with smooth animations
- **Responsive Layout**: Works seamlessly on desktop and mobile
- **Live Model Switching**: Change AI models directly from chat interface
- **Compact UI Elements**: Auto-expanding chat input, minimal icons, efficient space usage
- **Secure API Keys**: Masked keys with separate update/delete actions
- **File Preview**: View uploaded files directly in the interface

## 🛠️ Tech Stack

### Backend
- **Runtime**: Node.js 24+ (LTS) + TypeScript
- **Framework**: Express with async/await
- **Database**: sql.js (embedded SQLite) for zero-config setup
- **Context Search**: Keyword-based relevance scoring (no external dependencies)
- **AI SDKs**: OpenAI, Anthropic, Google Generative AI
- **File Processing**: pdf-parse, mammoth, text extraction with metadata
- **Security**: AES-256-CBC encryption, rate limiting, Helmet.js, CORS

### Frontend
- **Framework**: React 18 + TypeScript
- **Build Tool**: Vite 5 with HMR
- **Styling**: Tailwind CSS + shadcn/ui components
- **State Management**: Zustand
- **Data Fetching**: TanStack Query (React Query) v5
- **Routing**: React Router v6
- **Markdown**: react-markdown with syntax highlighting and GitHub Flavored Markdown

## 🚀 Getting Started

### Prerequisites
- **Node.js 24+** (LTS) - [Download](https://nodejs.org/)
- **npm** (comes with Node.js)
- **PowerShell** execution policy set (Windows):
  ```powershell
  Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
  ```
- **API keys** for at least one AI provider:
  - [OpenAI](https://platform.openai.com/api-keys)
  - [Anthropic](https://console.anthropic.com/) (optional)
  - [Google AI Studio](https://makersuite.google.com/app/apikey) (optional)
  - [Serper](https://serper.dev/) (optional, for scholarly search)

### Quick Installation

1. **Install all dependencies** (from project root):
```bash
npm run install:all
```

2. **Set up environment** (create `backend/.env`):

**⚠️ SECURITY CRITICAL:** Generate a unique encryption key before first use!

```powershell
# Windows PowerShell - Run this first to generate your key
-join ((65..90) + (97..122) + (48..57) | Get-Random -Count 32 | % {[char]$_})
```

```bash
# macOS/Linux
openssl rand -base64 32
```

Then create `backend/.env` with your generated key:
```env
PORT=3001
NODE_ENV=development
DATABASE_PATH=./data/database.db
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=52428800
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# ⚠️ REPLACE THIS with your generated key above!
ENCRYPTION_KEY=your-secure-32-character-random-string-here
```

**📖 See [SECURITY.md](SECURITY.md) for complete security guidelines**

3. **Start the application**:
```bash
npm run dev
```

Both backend (port 3001) and frontend (port 5173) will start automatically and the browser will open.

### Initial Setup

1. Navigate to **Settings** (⚙️ in header)
2. Enter your API keys - they will be encrypted and masked after saving
3. Select your default AI model
4. Click "Save Settings"

## 📖 Usage Guide

### Creating a Course

1. Click "**New Course**" from the dashboard
2. Fill in course details:
   - **Course Name** (required) - e.g., "Advanced Biological Analysis"
   - **Course Code** - e.g., "AUBIO 315"
   - **Semester** - e.g., "Fall 2025"
   - **Instructor** - Professor's name
   - **Description** - Brief overview
3. Click "**Create Course**"

### Uploading Course Materials

**Syllabus & General Files:**
1. Navigate to a course
2. Use the **Course Materials** cards:
   - **Syllabus** - Course outline, grading, policies
   - **General Resources** - Textbooks, references
   - **Course Policies** - Additional policies
3. Click "**Upload Files**", select your files
4. Files are automatically extracted and indexed
5. Hover over files to **delete** them (X button)

**Topic-Specific Files:**
1. Click "**Manage Topics**" in a course
2. Create topics with learning objectives
3. Click the **upload icon** on any topic
4. Select files specific to that topic
5. Expand topics to view and delete files

**Supported formats:** PDF, Word (.docx), PowerPoint (.pptx), Text (.txt, .md)

### Chatting with AI

1. **Start a chat**:
   - **Course-level**: "New Chat" button (uses all course materials)
   - **Topic-level**: Click "Chat" icon on any topic (focused context)

2. **Change model** anytime using dropdown at top of chat

3. **Attach files** directly to messages using 📎 button

4. **Enable scholarly search** (🔬 icon) to include peer-reviewed articles

5. **Monitor costs** with the compact usage tracker (auto-updates)

### Generating Study Tools

1. Navigate to "**Study Tools**" in a course

2. **Select scope**:
   - **Entire Course** - Uses all topics
   - **Specific Topics** - Select one or more topics

3. **Flashcards**:
   - Set deck name and card count (5-100)
   - AI generates from learning objectives + materials
   - **Interactive use**: Click to flip, navigate with arrows
   - Full text display with scrollable content

4. **Practice Tests**:
   - Set title, question count, and difficulty
   - Choose auto-gradable question types only
   - **Take test**: Answer all questions, submit for instant grading
   - View score, correct answers, and explanations

## 📂 Project Structure

```
aim-ad-acadamia/
├── backend/
│   ├── src/
│   │   ├── routes/           # API endpoints (projects, chats, messages, files, etc.)
│   │   ├── services/         # Business logic
│   │   │   ├── ai/          # OpenAI, Anthropic, Gemini integrations
│   │   │   ├── embeddings.ts # Keyword-based context retrieval
│   │   │   ├── file-processor.ts # PDF/Word text extraction
│   │   │   ├── cost-tracking.ts  # Usage analytics
│   │   │   └── study-tools.ts    # Flashcard & test generation
│   │   ├── database/         # sql.js setup and schema
│   │   ├── middleware/       # Error handling, rate limiting
│   │   ├── types/            # TypeScript interfaces
│   │   └── index.ts          # Express server entry point
│   ├── data/                 # SQLite database (auto-created)
│   ├── uploads/              # User-uploaded files (auto-created)
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   │   ├── ui/          # Base components (Button, Card, etc.)
│   │   │   ├── Chat/        # Chat-specific (UsageTracker, ArticleSearch)
│   │   │   ├── StudyTools/  # FlashcardViewer, PracticeTestViewer
│   │   │   └── Project/     # TopicsManager, file management
│   │   ├── pages/            # Route pages (Dashboard, ChatPage, etc.)
│   │   ├── services/         # API client (axios)
│   │   ├── store/            # Zustand state management
│   │   ├── lib/              # Utilities and helpers
│   │   └── App.tsx           # Root component with routing
│   ├── package.json
│   └── vite.config.ts
├── package.json              # Root scripts (install:all, dev)
└── README.md                 # This file
```

## 💰 AI Model Pricing

Costs are tracked in **CAD** with live updates during chat.

### OpenAI (per 1M tokens)
**GPT-5 Series (December 2025):**
- GPT-5.1: $6 (in) / $18 (out)
- GPT-5 Pro: $5 (in) / $15 (out)
- GPT-5: $4 (in) / $12 (out)
- GPT-5 Mini: $0.30 (in) / $1.00 (out)
- GPT-5 Nano: $0.08 (in) / $0.30 (out)

**Other Models:**
- GPT-4.1: $2.50 (in) / $10 (out)
- O3: $10 (in) / $40 (out)
- O1: $15 (in) / $60 (out)

### Anthropic (per 1M tokens)
- Claude 3.5 Sonnet: $3 (in) / $15 (out)
- Claude 3 Opus: $15 (in) / $75 (out)
- Claude 3 Sonnet: $3 (in) / $15 (out)
- Claude 3 Haiku: $0.25 (in) / $1.25 (out)

### Google Gemini (per 1M tokens)
- Gemini 3 Pro: $0.50 (in) / $1.50 (out)
- Gemini 3 Deep Think: $1.50 (in) / $6 (out)
- Gemini 1.5 Pro: $1.25 (in) / $5 (out)
- Gemini 1.5 Flash: $0.075 (in) / $0.30 (out)

*Prices converted to CAD at 1.4x USD. Check provider websites for current rates.*

## 🔒 Security

- **Encrypted API Keys**: AES-256-CBC encryption, keys never visible after saving
- **Masked Display**: Keys show as "Key Configured" with update/delete options
- **Rate Limiting**: 100 requests per 15 minutes (bypassed for localhost in dev)
- **File Validation**: Type and size checks on all uploads
- **Input Sanitization**: All user inputs are validated and sanitized
- **CORS & Headers**: Helmet.js security headers, restricted CORS
- **No External Services**: All data stored locally, no third-party dependencies

## 🐛 Troubleshooting

### Backend won't start
- **Dependencies**: Run `npm install` in `backend/` directory
- **Environment**: Ensure `backend/.env` exists with `ENCRYPTION_KEY`
- **Port conflict**: Check if port 3001 is already in use
- **Database**: Delete `backend/data/database.db` to reset (will lose data)

### Frontend issues
- **Dependencies**: Run `npm install` in `frontend/` directory
- **Backend connection**: Verify backend is running on port 3001
- **CORS errors**: Check that backend `NODE_ENV` is set to `development`
- **Stale cache**: Clear browser cache and hard refresh (Ctrl+Shift+R)

### File uploads not working
- **File size**: Default max is 50MB (check `MAX_FILE_SIZE` in `.env`)
- **File type**: Must be .pdf, .docx, .pptx, .txt, or .md
- **Permissions**: Ensure `uploads/` directory is writable
- **Console logs**: Check browser console for specific errors

### AI not using context / wrong answers
- **Check logs**: Backend terminal shows what content is sent to AI
- **Syllabus uploaded**: Ensure syllabus is uploaded in "Syllabus" category
- **PDF extraction**: Check if text was extracted (backend logs show character count)
- **Scanned PDFs**: If PDF is an image, text extraction won't work (needs OCR)

### Model selector not working
- **Restart backend**: Stop and restart `npm run dev`
- **Check logs**: Should see "Model changed successfully to: ..." in backend
- **Browser console**: Check for errors when selecting model

## 🔄 Development

### Building for Production

**Backend:**
```bash
cd backend
npm run build
npm start
```

**Frontend:**
```bash
cd frontend
npm run build
# Serve the dist/ folder with any static server
```

### Production Environment

Set these in production `.env`:
```env
NODE_ENV=production
ENCRYPTION_KEY=your-production-32-char-key
DATABASE_PATH=/var/app/data/database.db
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

## 📜 License

MIT License - See LICENSE file for details

## 🙏 Acknowledgments

- **OpenAI** for GPT models and embeddings
- **Anthropic** for Claude models
- **Google** for Gemini models
- **Serper** for scholarly search API
- **shadcn/ui** for beautiful component designs
- **Tailwind CSS** for utility-first styling

---

**Made with ❤️ for university students**
