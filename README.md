# Books & Friends — Web App

React + Vite front end for **Books & Friends**. Uses Supabase for auth and data.

## Setup

### 1. Environment

Copy `.env.example` to `.env` and set:

- `VITE_SUPABASE_URL` — your Supabase project URL  
- `VITE_SUPABASE_ANON_KEY` — your Supabase anon/publishable key (safe for the browser)

Or use the existing `.env` if it’s already configured.

### 2. Database (Supabase)

Run the schema and RLS in your Supabase project:

1. Open [Supabase Dashboard](https://supabase.com/dashboard) → your project → **SQL Editor**.
2. Copy the contents of the repo’s `supabase/migrations/001_schema.sql` (in the project root, not inside `web`).
3. Run the script.

This creates: `profiles`, `reading_sessions`, `session_members`, `member_progress`, `comments`, `reactions`, RLS policies, and a trigger to create a profile on sign-up.

### 3. Run the app

```bash
npm install
npm run dev
```

Open the URL shown (e.g. http://localhost:5173). Sign up, create a reading session, invite others to join, track progress, and discuss in the flat thread with emoji reactions.

## Build

```bash
npm run build
```

Output is in `dist/`. Deploy that folder to any static host (Vercel, Netlify, etc.).
