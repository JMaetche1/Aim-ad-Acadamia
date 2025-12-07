# Pre-Commit Security Checklist

## ⚠️ STOP! Read this before committing to a public repository

This checklist ensures no sensitive information is accidentally exposed.

## 🔍 Files to Check

### 1. Environment Files
- [ ] No `.env` files are being committed
- [ ] No `.env.local`, `.env.production`, etc.
- [ ] ENV_TEMPLATE.md has no real keys (template only)
- [ ] `.gitignore` includes all `.env*` patterns

```bash
# Verify no .env files tracked
git status | grep "\.env"  # Should return nothing
```

### 2. Database Files
- [ ] No `*.db` files are being committed
- [ ] `backend/data/` directory is gitignored
- [ ] No database backups (`.backup`, `.bak`) are tracked

```bash
# Verify no database files tracked
git status | grep "\.db"  # Should return nothing
```

### 3. Upload Directory
- [ ] `backend/uploads/` is gitignored
- [ ] No user-uploaded files are being committed
- [ ] No PDFs, Word docs, or personal files included

```bash
# Verify no uploads tracked
git status | grep "uploads/"  # Should return nothing
```

### 4. API Keys in Code
- [ ] No hardcoded API keys anywhere
- [ ] No `sk-...` patterns in code
- [ ] All keys use `process.env.VARIABLE_NAME`
- [ ] Default encryption key is clearly marked as insecure

```bash
# Search for potential API keys
grep -r "sk-[a-zA-Z0-9]" --exclude-dir=node_modules .
grep -r "api_key.*=.*['\"][a-zA-Z0-9]" --exclude-dir=node_modules .
```

### 5. Personal Information
- [ ] No personal names in code
- [ ] No email addresses in code
- [ ] No phone numbers or addresses
- [ ] No internal company references

```bash
# Search for potential personal info
grep -r "@gmail\|@outlook\|@hotmail" --exclude-dir=node_modules .
```

### 6. Internal Documentation
- [ ] No `*.plan.md` files
- [ ] No internal TODO lists with private info
- [ ] No `.cursor/` directory
- [ ] All documentation is public-facing

```bash
# Verify no internal docs
git status | grep "\.plan\.md\|\.cursor"  # Should return nothing
```

### 7. Dependencies
- [ ] `node_modules/` is gitignored
- [ ] No package-lock.json with private registries
- [ ] All dependencies are from public npm

### 8. Logs and Temporary Files
- [ ] No `*.log` files
- [ ] No temporary test files
- [ ] No debug output files
- [ ] `tmp/` directories are gitignored

```bash
# Verify no logs tracked
git status | grep "\.log"  # Should return nothing
```

## ✅ Verification Commands

Run these commands before committing:

```bash
# 1. Check what will be committed
git status

# 2. Search for common secrets
git grep -i "password\|secret\|api.key\|token" -- ':!BEFORE_COMMIT.md' ':!SECURITY.md' ':!node_modules'

# 3. Check for .env files
find . -name ".env*" -not -path "*/node_modules/*"

# 4. Check for database files
find . -name "*.db" -not -path "*/node_modules/*"

# 5. Verify .gitignore is working
git check-ignore backend/.env backend/data/ backend/uploads/
# Should show these files ARE ignored
```

## 🔒 Security Best Practices

### Default Values to Verify

**Backend files should have:**
- `ENCRYPTION_KEY` with placeholder: ✅ `'default-key-change-in-production-32b'`
- No actual API keys: ✅
- No hardcoded secrets: ✅

### Documentation Should State

- [ ] Users MUST generate their own encryption key
- [ ] API keys entered through UI only (not .env)
- [ ] All data stored locally (not in cloud)
- [ ] .env file must be created by user
- [ ] Link to SECURITY.md for complete guidelines

## 📋 Final Checklist

Before pushing to remote:

- [ ] ✅ Ran all verification commands above
- [ ] ✅ Reviewed `git diff` for sensitive info
- [ ] ✅ Confirmed `.gitignore` is comprehensive
- [ ] ✅ Verified `SECURITY.md` is complete
- [ ] ✅ ENV_TEMPLATE.md has no real keys
- [ ] ✅ README.md warns about security
- [ ] ✅ QUICK_START.md includes security steps
- [ ] ✅ All documentation is public-facing
- [ ] ✅ No personal or internal references
- [ ] ✅ License is appropriate (MIT)

## 🚨 If You Find Something

If you discover sensitive information before committing:

1. **DO NOT COMMIT**
2. Remove the sensitive data
3. Add pattern to `.gitignore` if applicable
4. Verify the pattern works: `git check-ignore <file>`
5. Re-run this checklist

## 🔄 After Initial Push

If you accidentally committed sensitive data:

1. **DO NOT** just delete and recommit (it's still in history)
2. Use `git filter-branch` or BFG Repo-Cleaner
3. Force push (⚠️ breaks clones)
4. Rotate all exposed secrets immediately
5. Consider repo as compromised until secrets rotated

Better solution: **Don't push sensitive data in the first place!**

## ✨ Ready to Commit?

If all checkboxes are ✅ and all commands return clean results:

```bash
git add .
git commit -m "Your commit message"
git push origin main
```

---

**Security is everyone's responsibility. Take your time with this checklist.**


