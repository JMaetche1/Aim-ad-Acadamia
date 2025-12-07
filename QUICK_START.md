# 🚀 Quick Start Guide - AiM ad Acadamia

Get up and running in 5 minutes!

## Prerequisites Check

Before starting, ensure you have:

✅ **Node.js 24+** installed
```bash
node --version  # Should show v24.x.x or higher
```

✅ **PowerShell execution policy** set (Windows only)
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

✅ **At least one API key**:
- OpenAI: https://platform.openai.com/api-keys
- Anthropic: https://console.anthropic.com/ (optional)
- Google: https://makersuite.google.com/app/apikey (optional)

## Installation (3 Steps)

### 1. Install Dependencies

From the project root directory:

```bash
npm run install:all
```

This installs both backend and frontend dependencies in one command.

### 2. Create Environment File

Create `backend/.env` with this content:

```env
PORT=3001
NODE_ENV=development
DATABASE_PATH=./data/database.db
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=52428800
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
ENCRYPTION_KEY=change-this-to-32-random-characters
```

**Generate a secure encryption key:**
```powershell
# Windows PowerShell
-join ((65..90) + (97..122) + (48..57) | Get-Random -Count 32 | % {[char]$_})
```

### 3. Start the Application

From the project root:

```bash
npm run dev
```

Both servers start automatically:
- Backend: http://localhost:3001
- Frontend: http://localhost:5173 (opens automatically)

## First-Time Setup

### 1. Configure API Keys

1. Click the **⚙️ Settings** icon in the header
2. Enter your API key(s):
   - **OpenAI**: Required for GPT models and embeddings
   - **Anthropic**: Optional for Claude models
   - **Google**: Optional for Gemini models
   - **Serper**: Optional for scholarly article search
3. Select your **default model** (e.g., GPT-5 Mini for cost-effective usage)
4. Click **Save Settings**

Your keys are encrypted and will never be visible again after saving.

### 2. Create Your First Course

1. Click **"New Course"** from the dashboard
2. Fill in the details:
   ```
   Course Name: Advanced Biological Analysis
   Course Code: AUBIO 315
   Semester: Fall 2025
   Instructor: Dr. Smith
   ```
3. Click **"Create Course"**

### 3. Upload Course Materials

#### Upload Syllabus:
1. In the course page, find the **"Syllabus"** card
2. Click **"Upload Files"**
3. Select your syllabus PDF
4. Wait for extraction (you'll see character count in backend logs)

#### Create Topics:
1. Click **"Manage Topics"**
2. Click **"Add Topic"**
3. Fill in:
   ```
   Topic Name: Week 1: Introduction to Statistics
   Description: Basic statistical concepts
   Learning Objectives: 
   - Understand descriptive statistics
   - Calculate mean, median, mode
   ```
4. Click **"Create Topic"**
5. Click the **upload icon** on the topic to add lecture slides/notes

### 4. Start Chatting

1. Click **"New Chat"** or the **chat icon** on a specific topic
2. Ask a question: *"What is the grading breakdown for this course?"*
3. Watch the AI respond with context from your syllabus!
4. Monitor costs with the usage tracker at the top

## Common First-Time Issues

### ❌ "npm is not recognized"
**Solution**: Install Node.js from https://nodejs.org/ (LTS version)

### ❌ "cannot be loaded because running scripts is disabled"
**Solution**: Run PowerShell as Administrator and execute:
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### ❌ Backend crashes immediately
**Solution**: Check you created `backend/.env` with an `ENCRYPTION_KEY`

### ❌ "Failed to create course" or database errors
**Solution**: Delete `backend/data/database.db` and restart the backend

### ❌ File upload says "Extracted 0 characters"
**Solution**: Your PDF might be scanned/image-based. Try a text-based PDF or Word document.

### ❌ AI responses are generic/not using context
**Solution**: 
1. Check backend logs to see if files were extracted successfully
2. Ensure files are uploaded to the correct category (Syllabus, Topic, etc.)
3. Look for "Including syllabus" or "Including: filename" in logs during chat

## Quick Tips

### 💰 Cost Management
- Use **GPT-5 Nano** or **GPT-5 Mini** for most questions (very cheap)
- Use **GPT-5.1** or **Claude 3.5 Sonnet** for complex reasoning
- Costs show in **CAD** with live updates during chat

### 📚 Efficient Context
- **Grading/policy questions**: Only syllabus is sent (saves tokens)
- **Topic questions**: Only relevant materials sent (smart keyword matching)
- Files need **10+ keyword matches** to be included (prevents irrelevant context)

### 🎓 Study Tools
- Generate flashcards from **specific topics** for targeted review
- Practice tests use **learning objectives** - make sure to fill them in!
- All question types are **auto-gradable** (no manual grading needed)

### 🔍 Scholarly Search
- Click **🔬** icon in chat to enable
- Enter search terms in the box that appears above chat input
- Articles are fetched and included in AI's context
- Click **"View X Articles"** to see full list with abstracts

### 💾 Data Location
- **Database**: `backend/data/database.db` (SQLite file)
- **Uploaded files**: `backend/uploads/` (organized by project/topic)
- **Backups**: Copy these folders to backup your data

## Next Steps

✅ **Add more courses** and organize your semester
✅ **Create topic hierarchy** for better organization
✅ **Generate flashcards** for upcoming exams
✅ **Create practice tests** to test your knowledge
✅ **Use topic-level chats** for focused study sessions

## Getting Help

### Check Logs
- **Backend**: Terminal running `npm run dev` (shows file extraction, context retrieval)
- **Frontend**: Browser console (F12) - shows API errors, UI issues

### Common Solutions
1. **Restart both servers** (Ctrl+C, then `npm run dev`)
2. **Clear browser cache** (Ctrl+Shift+Delete)
3. **Delete and re-upload** problematic files
4. **Reset database** (delete `backend/data/database.db`)

### Diagnostic Questions
When something's not working, check:
- ✅ Is the backend running? (Terminal should show "Server running on port 3001")
- ✅ Are API keys configured? (Check Settings page)
- ✅ Was the file extracted? (Backend logs show character count)
- ✅ Is context being sent? (Backend logs show "Including: filename")

---

**You're all set! 🎉 Start organizing your courses and let AI help you study smarter.**
