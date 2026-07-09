# Weavebot

> A no-code, visual AI pipeline builder. Drag and drop nodes onto a canvas, wire them together, and run GenAI workflows — no code required.

Weavebot lets non-technical users compose automation pipelines (Input → LLM → Gmail, RAG chatbots, Airtable → Sheets, etc.) on an infinite canvas. Pipelines are stored as `{ nodes, edges }` JSON and executed server-side as a **Directed Acyclic Graph** with topological sorting and `{{variable}}` interpolation between nodes.

---

## Table of Contents

1. [What's Working](#whats-working)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Prerequisites](#prerequisites)
5. [Run Locally (from GitHub)](#run-locally-from-github)
6. [Environment Setup for Newbies](#environment-setup-for-newbies)
   - [MongoDB via MongoDB Atlas (Web)](#option-a-mongodb-atlas-web-recommended)
   - [MongoDB Locally (Docker / Native)](#option-b-mongodb-locally)
   - [Backend `.env`](#backend-env-weavebot-backendenv)
   - [Frontend `.env`](#frontend-env-weavebot-frontendenv)
   - [LLM Provider Keys (optional)](#llm-provider-keys-optional)
7. [API Reference](#api-reference)
8. [Node Types](#node-types)
9. [Troubleshooting](#troubleshooting)
10. [Contributing](#contributing)
11. [License](#license)

---

## What's Working

| Area | Status | Notes |
|------|--------|-------|
| **Auth** | ✅ Working | Register, login, JWT access (15 min) + refresh (7 day) rotation, `/auth/me`. |
| **Pipelines (CRUD)** | ✅ Working | Create / list / get / update / delete pipelines per user. |
| **Pipeline Execution Engine** | ✅ Working | DAG build → Kahn topological sort (cycle detection) → `resMap` → `{{variable}}` interpolation. Implicit dependency edges are added for variable references so ordering is always correct. |
| **Node Execution** | ✅ Working | `input`, `output`, `text`, `file`, `api` (real HTTP), `discord` (real webhook), `llm` (OpenAI / Anthropic / Gemini / Perplexity / Llama over HTTP), `knowledge` (RAG). |
| **Knowledge Base (RAG)** | ✅ Working | Upload PDF/TXT/JSON/CSV → chunked → stored. `/knowledge/{id}/query` returns top-k relevant chunks (lexical scoring, no external embedding service required). |
| **Automations** | ✅ Working | Create/list/delete automations, `GET /automations/{id}/run`, and a public `POST /webhooks/automation/{webhook_id}` trigger that executes the linked pipeline. |
| **Templates Marketplace** | ✅ Working | 24 forkable prebuilt pipelines across Gmail / Discord / Assistant / Gen AI categories. |
| **Onboarding Tour** | ✅ Working | 5-step gold-bordered product walkthrough on first canvas load. |
| **Google / Notion / Airtable nodes** | ⚠️ Partial | Rendered and saved; execution returns a clear "credentials not configured" message until OAuth/API keys are wired up (Phase 5 integrations). |
| **Celery / Redis background jobs** | ❌ Not started | Automations currently execute synchronously on trigger. |

---

## Tech Stack

### Frontend (`weavebot-frontend/`)
- **React 18** + **Vite 5**
- **React Router v6** — routing
- **@xyflow/react v12** — the node canvas
- **Zustand** — global state (auth + canvas)
- **Custom fetch-based API client** (`src/api/axios.js`) with a JWT interceptor and silent token refresh
- **Plain CSS** (design system in `src/styles.css`) — no UI framework

### Backend (`weavebot-backend/`)
- **FastAPI** (Python) + **Uvicorn**
- **Motor** (async MongoDB driver) + **PyMongo**
- **httpx** — outbound HTTP for LLM / API / Discord nodes
- **pypdf** — PDF text extraction for knowledge bases
- **JWT auth** — custom HS256 implementation in `utils.py` (access + refresh token rotation)
- **Password hashing** — PBKDF2-HMAC-SHA256 (salt + iterations) in `utils.py`
- **python-multipart** — file uploads

### Database
- **MongoDB** — `users`, `refresh_tokens`, `pipelines`, `automations`, `knowledge_bases` collections.

> The application source lives in two folders: **`weavebot-backend/`** and **`weavebot-frontend/`**. (The repository root also contains a separate `src/` TanStack scaffold that is **not** part of the running app — ignore it.)

---

## Project Structure

```
weavebot-backend/
├── main.py                 # FastAPI app, lifespan, CORS, router includes
├── database.py             # Motor client connect/close/get_db + ensure_db
├── utils.py                # JWT helpers, password hash/verify
├── engine.py               # Pipeline execution engine (DAG, topo sort, resMap, interpolation)
├── requirements.txt
├── .env                    # (gitignored) Mongo URI, JWT secret, LLM keys
├── routers/
│   ├── auth.py             # register, login, refresh, me
│   ├── pipelines.py        # CRUD + /run (uses engine.py)
│   ├── knowledge.py        # upload/chunk + /query (RAG)
│   └── automations.py      # CRUD + /run + webhook (uses engine.py)
└── uploads/knowledge/      # uploaded source files

weavebot-frontend/
├── src/
│   ├── api/axios.js        # fetch client + JWT interceptor + silent refresh
│   ├── store/              # Zustand: authStore.js, canvasStore.js
│   ├── components/
│   │   ├── Sidebar.jsx     # node palette (category tabs + tiles)
│   │   ├── NodeFields.jsx  # inline node config (rendered inside the node card)
│   │   ├── Onboarding.jsx  # 5-step tour modal
│   │   └── nodes/          # one component per node type
│   ├── templates.js        # prebuilt marketplace templates
│   └── pages/              # Login, Register, Dashboard, Canvas, Knowledge, Automations, Templates
└── vite.config.js
```

---

## Prerequisites

- **Node.js 18+** and npm
- **Python 3.10+**
- A **MongoDB** database — either [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) (free, cloud) or a local MongoDB instance.

---

## Run Locally (from GitHub)

```bash
# 1. Clone the repository
git clone https://github.com/Dishanthg/ai-workflow.git
cd ai-workflow
```

### Backend

```bash
cd weavebot-backend

# (recommended) create a virtual environment
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS / Linux:
source .venv/bin/activate

# install dependencies
pip install -r requirements.txt

# create your .env file (see "Environment Setup for Newbies" below)
# then start the API
uvicorn main:app --reload --port 8000
```

The API will be available at **http://localhost:8000** (interactive docs at `/docs`).

### Frontend

```bash
cd weavebot-frontend

npm install

# optional: create .env (defaults to http://localhost:8000 if omitted)
# echo "VITE_API_URL=http://localhost:8000" > .env

npm run dev
```

The app will be available at **http://localhost:5173**. Open it, register an account, and start building.

> Frontend dev server (5173) → Backend API (8000). CORS is already configured for `http://localhost:5173`.

---

## Environment Setup for Newbies

Both `weavebot-backend/.env` and `weavebot-frontend/.env` are **gitignored** — you create them locally. Never commit real secrets.

### Option A — MongoDB Atlas (Web, recommended)

1. Go to **https://www.mongodb.com/cloud/atlas/register** and create a free account.
2. Create a **Shared Cluster** (the free `M0` tier is fine).
3. Under **Security → Database Access**, click **Add New Database User**. Pick a username + password and give it **Read and write** role. **Save the password** — you'll need it.
4. Under **Security → Network Access**, click **Add IP Address** → choose **Allow Access From Anywhere** (`0.0.0.0/0`). (For production, restrict to your IP.)
5. Go to your cluster → **Connect → Drivers** → copy the connection string. It looks like:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
6. Replace `<username>` and `<password>` with the credentials from step 3.
7. Put it in `weavebot-backend/.env` as `MONGO_URI` (see template below).

### Option B — MongoDB Locally

**With Docker** (easiest):
```bash
docker run -d --name weavebot-mongo -p 27017:27017 mongo:7
```
Then use `MONGO_URI=mongodb://localhost:27017`.

**Without Docker** — install [MongoDB Community Server](https://www.mongodb.com/try/download/community), start `mongod`, and use `MONGO_URI=mongodb://localhost:27017`.

### Backend `.env` (`weavebot-backend/.env`)

Create the file and paste:

```env
# --- Database ---
# Atlas example (fill in your username/password/cluster):
MONGO_URI=mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
# Local example:
# MONGO_URI=mongodb://localhost:27017

DB_NAME=weavebot

# --- Auth ---
# Use a long random string in production. Generate one with:
#   python -c "import secrets; print(secrets.token_urlsafe(48))"
JWT_SECRET=change-me-to-a-long-random-string
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=7

# --- LLM provider keys (optional — only needed for the LLM nodes you use) ---
OPENAI_API_KEY=
ANTHROPIC_API_KEY=
GEMINI_API_KEY=
PERPLEXITY_API_KEY=
LLAMA_API_KEY=
LLAMA_API_BASE=https://api.together.xyz/v1/chat/completions
```

The backend creates the database and collections automatically on first run — no manual setup needed.

### Frontend `.env` (`weavebot-frontend/.env`)

Usually optional (it defaults to `http://localhost:8000`):

```env
VITE_API_URL=http://localhost:8000
```

### LLM Provider Keys (optional)

LLM nodes call the provider's REST API directly using the key from `.env`. Without a key, the node returns a clear error instead of crashing the pipeline. Add only the keys for the providers you plan to use.

---

## API Reference

All routes except `/auth/register` and `/auth/login` require a `Bearer <access_token>` header.

### Auth
```
POST   /auth/register
POST   /auth/login
POST   /auth/refresh        # body: { "refreshToken": "..." }
GET    /auth/me
```

### Pipelines
```
GET    /pipelines
POST   /pipelines           # body: { name, nodes[], edges[] }
GET    /pipelines/{id}
PUT    /pipelines/{id}
DELETE /pipelines/{id}
POST   /pipelines/{id}/run  # body: { "inputs": { "fieldName": "value" } }
```

### Knowledge Bases
```
GET    /knowledge
POST   /knowledge           # multipart: name + files[]
GET    /knowledge/{id}
DELETE /knowledge/{id}
POST   /knowledge/{id}/add-documents
POST   /knowledge/{id}/query  # body: { "query": "...", "top_k": 5 }
```

### Automations
```
GET    /automations
POST   /automations         # body: { name, pipeline_id, trigger_type }
GET    /automations/{id}
GET    /automations/{id}/run
DELETE /automations/{id}
POST   /webhooks/automation/{webhook_id}   # public trigger
```

---

## Node Types

**Core:** `input` (runtime value, referenced via `{{fieldName}}`), `output`, `text` (supports `{{variable}}`), `file`.

**LLM:** `openai`, `anthropic`, `gemini`, `llama`, `perplexity`, `aws` — each with `system` / `prompt` handles and a `response` output.

**Integrations:** `gmail`, `discord`, `gdocs`, `gmeet`, `notion`, `airtable`, `gsheets`, `gforms`, `api`, `knowledge`.

**Variable interpolation:** anywhere you write `{{name}}`, Weavebot replaces it with the output of the node whose `fieldName` (or id) is `name`. The engine guarantees the referenced node runs first.

---

## Troubleshooting

**`pymongo.errors...` / can't connect to MongoDB**
- Double-check `MONGO_URI` in `weavebot-backend/.env`.
- Atlas: ensure the DB user password is correct and `0.0.0.0/0` (or your IP) is whitelisted under Network Access.
- Local: confirm `mongod`/`docker` is running on port 27017.

**CORS error in the browser**
- The backend allows `http://localhost:5173`. If you serve the frontend from another origin, update `allow_origins` in `main.py`.

**Login works but requests 401 after 15 min**
- The frontend auto-refreshes the access token using the refresh token. If refresh fails, clear `localStorage` and log in again.

**LLM node returns "provider is not configured"**
- Add the matching `…_API_KEY` to `weavebot-backend/.env` and restart the backend.

**Pipeline run returns a clear error for Gmail/Notion/Airtable**
- Expected for now — those integrations need connected credentials (Phase 5).

---

## Contributing

1. Fork the repo and create a feature branch: `git checkout -b feature/my-feature`
2. Commit: `git commit -m "Add feature"`
3. Push: `git push origin feature/my-feature`
4. Open a Pull Request.

Please keep `.env` files out of commits (they are gitignored).

---

## License

MIT — free to use for personal and commercial projects.
