# Dibyansu Gouda — Portfolio

Dual-host developer portfolio built with **Next.js 16** (App Router, Apple Spatial UI, Neon Postgres + `pgvector`, Upstash Redis, Vercel Blob, Resend, Vercel BotID) on **Vercel** and **FastAPI** (Pydantic V2, Hybrid RAG, Groq Llama 3.3 / Gemini failover, Python AST DSA analyzer) on **Render**.

> **Legacy static archive:** The original HTML/CSS/JS terminal portfolio is preserved on git branch [`legacy-static`](../../tree/legacy-static).

## Repository Layout

```text
.
├── apps/
│   ├── web/            # Next.js 16 frontend + BFF routes + Drizzle schema & seed SQL
│   └── api/            # Python 3.12 FastAPI Hybrid RAG & AI orchestrator
├── .env.example        # Environment variable template for Vercel (apps/web) & Render (apps/api)
├── render.yaml         # Render Blueprint for apps/api
└── README.md
```

## Local Setup

1. **Install dependencies**

   ```powershell
   # Frontend (apps/web)
   cd apps/web
   npm install

   # Backend (apps/api, Python 3.12+)
   cd ../api
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```

2. **Configure environment secrets**

   Copy [`.env.example`](.env.example) into both `apps/web/.env` and `apps/api/.env` and fill in your credentials (`DATABASE_URL`, `DATABASE_RAG_RO_URL`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `BLOB_READ_WRITE_TOKEN`, `GROQ_API_KEY`, `GEMINI_API_KEY`, `RESEND_API_KEY`, matching `INTERNAL_AUTH_SECRET`, `GITHUB_WEBHOOK_SECRET`, `RATE_LIMIT_SALT`, `ADMIN_API_SECRET`).

3. **Bootstrap & seed Neon Postgres**

   ```powershell
   cd apps/web
   npm run db:bootstrap
   ```

   You can also inspect or run [`apps/web/src/db/sql/full_schema_and_seed.sql`](apps/web/src/db/sql/full_schema_and_seed.sql) directly inside the Neon SQL Editor.

4. **Run locally**

   ```powershell
   # Terminal 1 — FastAPI backend
   cd apps/api
   uvicorn app.main:app --reload --port 8000

   # Terminal 2 — Next.js frontend & BFF
   cd apps/web
   npm run dev
   ```

## Verification Commands

- Frontend unit/BFF tests & types (`apps/web`): `npm run typecheck`, `npm test`, `npm run build`
- Backend tests (`apps/api`): `pytest`

## Deployment

- **Render (`apps/api`):** Deploy via [`render.yaml`](render.yaml) (`rootDir: apps/api`, health check `/api/v1/health`) and configure the secret env vars (`DATABASE_URL`, `DATABASE_RAG_RO_URL`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `INTERNAL_AUTH_SECRET`, `GITHUB_WEBHOOK_SECRET`, `ALLOWED_ORIGINS`).
- **Vercel (`apps/web`):** Set Root Directory to `apps/web`, add the `apps/web/.env` environment variables, and point `RENDER_API_URL` to your deployed Render service URL.
