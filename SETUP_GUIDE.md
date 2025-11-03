# Setup Guide - Galaxy.ai ChatGPT Clone

## 🔑 Environment Variables Setup

### Step 1: Create `.env` file

Create a file named `.env` in the root directory of your project with the following content:

```env
# Clerk Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
CLERK_SECRET_KEY=your_clerk_secret_key

# OpenRouter API
OPENROUTER_API_KEY=your_openrouter_api_key

# MongoDB (optional for now)
MONGODB_URI=your_mongodb_connection_string

# mem0 API (Optional - for conversation memory/context)
# If not provided, the app will still work using MongoDB-only storage
MEM0_API_KEY=your_mem0_api_key
MEM0_BASE_URL=https://api.mem0.ai/v1

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Step 2: Get Clerk API Keys (FREE)

1. Go to https://clerk.com
2. Sign up for a free account
3. Create a new application
4. Go to **API Keys** section
5. Copy your **Publishable Key** and **Secret Key**
6. Paste them into your `.env` file

### Step 3: Get OpenRouter API Key (FREE)

1. Go to https://openrouter.ai
2. Sign up for a free account
3. Go to **Keys** section
4. Create a new API key
5. Copy the key and paste it into your `.env` file

### Step 4: Get mem0 API Key

**Note:** mem0 is optional! The app works with MongoDB-only storage. mem0 adds enhanced conversation memory/context capabilities.

**Important:** mem0 is primarily a Python SDK. If you encounter authentication errors (401 Unauthorized), you may need to:
1. Check if mem0 has a REST API available for your account
2. Verify the API key format in your mem0 dashboard
3. Contact mem0 support if the REST API is not available for your plan

**Setup Steps:**
1. Go to https://mem0.ai
2. Sign up for an account
3. Go to **API Keys** or **Settings** section
4. Create/generate an API key
5. Copy the key and paste it into your `.env` file as `MEM0_API_KEY=your_key_here`
6. (Optional) If you're using Organizations & Projects for multi-tenant support:
   - Get your Organization ID from mem0 dashboard
   - Get your Project ID from mem0 dashboard
   - Add to `.env`: `MEM0_ORG_ID=your_org_id` and `MEM0_PROJECT_ID=your_project_id`
7. (Optional) Set `MEM0_BASE_URL` if using a custom endpoint

**Note:** Organizations and projects are optional. You can use mem0 without them for single-user applications.

**Troubleshooting Authentication Errors:**
- If you get "token_not_valid" error (401), verify:
  - The API key is correct (no extra spaces)
  - The key hasn't expired
  - Your mem0 account has REST API access enabled
  - Try regenerating the API key

**Without mem0:** The app uses MongoDB to store all conversations and messages, which works perfectly fine.

**With mem0:** The app uses both MongoDB (for storage) and mem0 (for intelligent context retrieval), enabling the AI to recall relevant past conversations across different sessions.

### Step 5: Restart Development Server

After adding the keys, restart your dev server:

```bash
# Stop the current server (Ctrl+C)
# Then restart:
npm run dev
```

## 🚀 Quick Start (Without Keys - Testing UI Only)

If you want to test the UI without setting up keys immediately, you can temporarily disable auth:

1. Comment out the auth check in `app/page.tsx` and `app/(chat)/chat/page.tsx`
2. Or use placeholder keys (the app will show errors but UI will load)

## 📝 Example .env File

```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxxxxxxxxxxxx
CLERK_SECRET_KEY=sk_test_xxxxxxxxxxxxx
OPENROUTER_API_KEY=sk-or-v1-xxxxxxxxxxxxx
MONGODB_URI=mongodb+srv://user:password@cluster.mongodb.net/dbname
MEM0_API_KEY=your_mem0_api_key_here
MEM0_BASE_URL=https://api.mem0.ai/v1
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

**Note:** Make sure `.env` is in your `.gitignore` file (it should be by default) to keep your keys secure!

