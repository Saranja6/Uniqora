# UNIQORA — Trilingual AI Campus Assistant (University of Vavuniya)

UNIQORA is a Tamil, Sinhala, and English AI campus assistant built with React, TypeScript, Vite, Node.js, Express, Drizzle ORM, PostgreSQL (**Supabase**), and Gemini AI.

---

## Publish with Supabase + Vercel (Step-by-Step)

### Step 1: Create your Supabase database
1. Open [Supabase](https://supabase.com/) and click **New project**.
2. Save the database password you choose.
3. Choose **either** way to create all tables:
   - **Option A (Fastest — no terminal needed):** Open **Supabase Dashboard → SQL Editor → New query**, paste the full contents of [`supabase/schema.sql`](./supabase/schema.sql), and click **Run**.
   - **Option B (CLI):** Put your Supabase URI in `.env` as `DATABASE_URL` and run:
     ```bash
     npm install
     npm run db:push
     ```
4. Go to **Supabase → Connect** (or **Project Settings → Database → Connection string**) and copy the **URI** using the **Session pooler** (or Transaction pooler) — it looks like:
   ```
   postgresql://postgres.PROJECT_REF:YOUR_PASSWORD@aws-0-REGION.pooler.supabase.com:5432/postgres
   ```

### Step 2: Push this code to GitHub
Push this repository to GitHub. `.env` is already ignored by `.gitignore` so secrets are never committed.

### Step 3: Deploy on Vercel
1. Open [Vercel](https://vercel.com/) → **Add New → Project** → import your GitHub repository.
2. In **Settings → Build and Deployment → Node.js Version**, confirm **22.x** (already declared in `package.json`).
3. In **Settings → Environment Variables**, add:

| Variable | Required | Value |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Your Supabase pooler PostgreSQL URI |
| `GEMINI_API_KEY` | Yes | Your Gemini API key |
| `SESSION_SECRET` | Yes | Any random 32+ character string (keeps logins active across serverless instances) |
| `APP_URL` | Yes | Your deployed Vercel URL (e.g. `https://uniqora.vercel.app`) |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Optional | Only if enabling Firebase Google Sign-In on Vercel |

4. Click **Deploy**.
   - `vercel.json` builds the frontend into `dist/` and routes `/api/*` to the Express serverless function at `api/index.ts` (30s timeout for AI/PDF requests).
   - On the first API request against an empty database, UNIQORA automatically seeds initial University of Vavuniya data and the permanent Admin account:
     - **Email:** `admin@campusmate.edu`
     - **Password:** `Admin@2026`
     *(Change this password after signing in for production.)*

### Step 4: Verify your live deployment
- Visit `https://your-app.vercel.app/api/health` → expect `{"ok":true,"service":"uniqora-uov"}`
- Visit `https://your-app.vercel.app/api/health?db=1` → expect `{"ok":true,"service":"uniqora-uov","db":"connected"}`
- Sign in as Admin (`admin@campusmate.edu` / `Admin@2026`), or test Student / Lecturer registration and Admin approval.

---

## Local Development
```bash
npm install
npm run dev
```
