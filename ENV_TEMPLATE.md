# Environment Variables Template

## Backend Configuration

Create a file named `.env` in the `backend/` directory with the following contents:

```env
# Server Configuration
PORT=3001
NODE_ENV=development

# Database
DATABASE_PATH=./data/database.db

# File Upload
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=52428800

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Security - REQUIRED
# Generate a secure random 32-character string:
# Windows PowerShell: -join ((65..90) + (97..122) + (48..57) | Get-Random -Count 32 | % {[char]$_})
# macOS/Linux: openssl rand -base64 32
ENCRYPTION_KEY=your-secure-32-character-random-key-here
```

## Important Security Notes

1. **NEVER commit the `.env` file to git** - it's already in `.gitignore`
2. **Generate a unique encryption key** - use the commands above
3. **Keep your `.env` file private** - it will contain sensitive configuration
4. **Backup securely** - if you backup this file, keep it encrypted

## API Keys

API keys are **NOT** stored in the `.env` file. Instead:

1. Start the application
2. Navigate to Settings (⚙️ icon)
3. Enter your API keys in the UI
4. They will be encrypted and stored in the database

This is more secure because:
- Keys are encrypted before storage
- Keys never appear in environment variables
- You can update/delete keys easily through the UI
- No risk of committing keys to git

## Production Configuration

For production deployment, consider:

```env
NODE_ENV=production
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
MAX_FILE_SIZE=52428800
```

And ensure you:
- Use a strong, unique `ENCRYPTION_KEY`
- Set up HTTPS/TLS
- Configure a firewall
- Set up database backups
- Monitor disk space

See [SECURITY.md](SECURITY.md) for complete security guidelines.


