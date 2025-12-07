# Security Policy

## 🔒 For Users

### Before First Use

**CRITICAL: Set a secure encryption key**

1. **Generate a secure random key** (32 characters):
   ```powershell
   # Windows PowerShell
   -join ((65..90) + (97..122) + (48..57) | Get-Random -Count 32 | % {[char]$_})
   ```
   
   ```bash
   # macOS/Linux
   openssl rand -base64 32
   ```

2. **Create `backend/.env` file** with your secure key:
   ```env
   ENCRYPTION_KEY=your-secure-32-character-key-here
   ```

3. **NEVER commit this file to git** (already in .gitignore)

### API Key Security

- ✅ **API keys are encrypted** using AES-256-CBC before storage
- ✅ **Keys are masked** in the UI after saving
- ✅ **Keys never appear in logs** or responses
- ✅ **Keys stored in local database only** (not sent anywhere)
- ⚠️ **Backup your database safely** - it contains encrypted keys

### Data Privacy

All data is stored locally:
- **Database**: `backend/data/database.db`
- **Uploaded files**: `backend/uploads/`
- **No cloud sync** - your data never leaves your machine
- **No analytics** - no tracking or telemetry

### Recommended Practices

1. **Use unique API keys** for this application
2. **Set spending limits** in your AI provider dashboards
3. **Backup your .env file** securely (not in git!)
4. **Backup your database** regularly
5. **Don't share your database file** - it contains encrypted API keys

## 🛡️ For Developers

### Security Checklist Before Contributing

- [ ] No API keys or secrets in code
- [ ] No hardcoded credentials
- [ ] All sensitive data uses environment variables
- [ ] Input validation on all user inputs
- [ ] File upload validation (type, size)
- [ ] Rate limiting on all endpoints
- [ ] SQL injection prevention (parameterized queries)
- [ ] XSS prevention (input sanitization)
- [ ] CORS properly configured
- [ ] Error messages don't leak sensitive info

### Files That MUST Be Gitignored

- `.env` and `.env.*` files
- `*.db` (database files)
- `uploads/` (user files)
- `data/` (database and vector store)
- `*.log` (log files)
- `.cursor/` (Cursor AI project files)
- `*.plan.md` (internal planning docs)

### Code Security Patterns

**✅ Good - Use environment variables:**
```typescript
const key = process.env.ENCRYPTION_KEY || 'default-key-change-in-production-32b';
```

**❌ Bad - Hardcoded secrets:**
```typescript
const key = 'sk-1234567890abcdef'; // NEVER DO THIS
```

**✅ Good - Parameterized queries:**
```typescript
db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
```

**❌ Bad - String concatenation:**
```typescript
db.prepare(`SELECT * FROM users WHERE id = ${userId}`); // SQL injection risk
```

**✅ Good - Input validation:**
```typescript
if (!file || file.size > MAX_SIZE) {
  throw new AppError(400, 'Invalid file');
}
```

**✅ Good - Masked sensitive data:**
```typescript
const masked = `${key.slice(0, 3)}...${key.slice(-6)}`;
```

### Encryption Details

**Algorithm**: AES-256-CBC  
**Key Source**: `ENCRYPTION_KEY` environment variable  
**IV**: Random 16 bytes per encryption  
**Format**: `hex(iv):hex(encrypted_data)`

```typescript
// Encrypt
const iv = crypto.randomBytes(16);
const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
const encrypted = cipher.update(text, 'utf8', 'hex') + cipher.final('hex');
return `${iv.toString('hex')}:${encrypted}`;

// Decrypt
const [ivHex, encryptedHex] = text.split(':');
const iv = Buffer.from(ivHex, 'hex');
const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
return decipher.update(encryptedHex, 'hex', 'utf8') + decipher.final('utf8');
```

### Rate Limiting

- **Development**: Bypassed for localhost
- **Production**: 100 requests per 15 minutes per IP
- **Override**: Set `RATE_LIMIT_WINDOW_MS` and `RATE_LIMIT_MAX_REQUESTS` in .env

### File Upload Security

- **Size limit**: 50MB default (configurable via `MAX_FILE_SIZE`)
- **Type whitelist**: Only `.pdf`, `.docx`, `.pptx`, `.txt`, `.md`
- **Filename sanitization**: UUIDs used for storage
- **Directory isolation**: Files stored in organized subdirectories
- **No execution**: Files only read for text extraction, never executed

## 🚨 Reporting Security Issues

If you discover a security vulnerability:

1. **DO NOT** open a public issue
2. **DO NOT** disclose publicly until fixed
3. **Contact the maintainer** privately
4. Include:
   - Description of the vulnerability
   - Steps to reproduce
   - Potential impact
   - Suggested fix (if any)

## 🔐 Security Features

### Current Implementation

✅ **API Key Encryption** - AES-256-CBC  
✅ **Rate Limiting** - 100 req/15min  
✅ **Input Validation** - All user inputs  
✅ **File Validation** - Type and size checks  
✅ **SQL Injection Prevention** - Parameterized queries  
✅ **XSS Prevention** - Input sanitization  
✅ **CORS** - Configured for localhost  
✅ **Security Headers** - Helmet.js middleware  
✅ **No Telemetry** - No data leaves your machine  

### Security Trade-offs

**Default Encryption Key**:
- Exists as fallback for development
- Clearly marked for change in production
- Documented in README and QUICK_START
- ⚠️ Users MUST change this before real use

**Local Storage**:
- Pro: Complete privacy, no cloud risks
- Con: Users responsible for backups
- Con: No sync between devices

**Single-User Design**:
- Pro: Simpler security model
- Pro: No user authentication needed
- Con: Not suitable for multi-user deployment

## 📋 Production Deployment Checklist

Before deploying to production:

- [ ] Set unique `ENCRYPTION_KEY` in .env
- [ ] Set `NODE_ENV=production`
- [ ] Configure appropriate rate limits
- [ ] Set up HTTPS/TLS
- [ ] Configure firewall rules
- [ ] Set up database backups
- [ ] Set up file storage backups
- [ ] Monitor disk space usage
- [ ] Configure log rotation
- [ ] Test API key encryption/decryption
- [ ] Verify rate limiting works
- [ ] Test file upload limits

## 🔄 Security Updates

- **Dependencies**: Run `npm audit` regularly
- **Node.js**: Keep updated to LTS version
- **Packages**: Update regularly for security patches
- **Monitor**: Watch for security advisories

```bash
# Check for vulnerabilities
npm audit

# Fix automatically (when safe)
npm audit fix

# Update packages
npm update
```

---

**Security is a shared responsibility. Use this software securely and responsibly.**


