# SpendFlow – Smart Purchase Approval & Spend Management

**Tagline:** *Smarter Spending. Faster Approvals.*

SpendFlow is a business purchase request, approval workflow, and department budget management platform built for the **Volopay Product & Tech Assignment**. It connects directly to **Claude via the Model Context Protocol (MCP)** over **Streamable HTTP** while keeping **zero AI inside SpendFlow itself**.

> **Core Architecture Principle:**
> **Claude does the thinking and writing. SpendFlow does the saving, editing, managing, and serving.**

---

## Why Businesses Need SpendFlow (Instead of Claude Alone)

Claude can draft and structure purchase requests from plain English, but a chat window is not a business system of record. SpendFlow adds:

- **Permanent online database records** (requests survive after any Claude conversation ends)
- **Human-in-the-loop editing & approval workflows** (managers review, edit, approve, or reject)
- **Department budget tracking & overspend warnings** (alerts when requests exceed available balance)
- **Role-based access control** (`Employee`, `Manager`, `Admin`)
- **Audit trail (`ApprovalHistory`)** recording every creation, edit, approval, and rejection
- **Executive spend analytics** powered by real database calculations

---

## Tech Stack

- **Frontend:** React.js, Vite, Tailwind CSS, Lucide React, Recharts (deployable to Vercel)
- **Backend:** Python 3.11+, FastAPI, SQLAlchemy, PyJWT (deployable to Render)
- **Database:** SQLite for local development (`backend/data/spendflow.db`), PostgreSQL-ready via `DATABASE_URL`
- **MCP Server:** Official Python MCP SDK (`mcp`) using **Streamable HTTP** transport mounted at `/mcp`

---

## Project Structure

```text
Spendflow/
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI entrypoint + mounted Streamable HTTP MCP endpoint (/mcp)
│   │   ├── mcp_server.py      # 8 real MCP tools backed by SpendFlow's SQLAlchemy services
│   │   ├── services.py        # Shared business logic used by both REST API and MCP tools
│   │   ├── models.py          # PurchaseRequest, ApprovalHistory, DepartmentBudget, User
│   │   ├── schemas.py         # Pydantic validation schemas
│   │   ├── auth.py            # PBKDF2-HMAC-SHA256 password hashing, JWT, RBAC
│   │   ├── seed.py            # Initial 5 demo requests, budgets, and fictional demo accounts
│   │   ├── database.py        # Configurable SQLite / PostgreSQL engine
│   │   ├── config.py          # Environment-variable settings
│   │   └── routers/           # auth.py, requests.py, budgets.py, analytics.py
│   ├── tests/
│   │   └── test_spendflow.py  # End-to-end REST, RBAC, MCP Streamable HTTP & persistence tests
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── api.js
│   │   ├── utils/format.js
│   │   └── components/        # DashboardView, RequestsView, ApprovalsView, BudgetsView, AnalyticsView, SettingsView
│   ├── package.json
│   └── vercel.json
├── render.yaml                # Render Blueprint (Backend + MCP + PostgreSQL)
├── PITCH_AND_SUBMISSION.md    # 5-minute Volopay pitch script & business projections
└── README.md
```

---

## Implemented MCP Tools (8 Tools)

All tools live in `backend/app/mcp_server.py` and read/write the exact same database as the web UI:

1. `create_purchase_request` — Create a new purchase request and save it to the database (`source="claude_mcp"`).
2. `list_purchase_requests` — List purchase requests with optional `status` and `department` filters.
3. `get_purchase_request` — Fetch complete details and approval history by `request_number` (e.g., `PR-1001`).
4. `update_purchase_request` — Edit fields and recalculate `total_amount = quantity * unit_price`.
5. `approve_purchase_request` — Approve a `Pending` request and log an `ApprovalHistory` entry.
6. `reject_purchase_request` — Reject a `Pending` request and log an `ApprovalHistory` entry.
7. `get_department_budget` — Return allocated budget, approved spending, pending pipeline, and available balance.
8. `get_spending_summary` — Return actual database spending statistics overall or per department.

---

## Fictional Demo Accounts

Seeded automatically on first startup (override password with `DEMO_PASSWORD` env var):

| Role | Name | Email | Department | Demo Password |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | Priya Nair | `admin@spendflow.demo` | Finance | `SpendFlow#Demo2026` |
| **Manager** | Arjun Mehta | `manager@spendflow.demo` | Operations | `SpendFlow#Demo2026` |
| **Employee** | Rahul Sharma | `employee@spendflow.demo` | IT | `SpendFlow#Demo2026` |

*(You can also sign in with 1 click on the Login screen using the Quick Fictional Demo Access cards.)*

---

## Running Locally (Step-by-Step)

### 1. Start the Backend & MCP Server

```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- **REST API & Swagger Docs:** `http://localhost:8000/docs`
- **Health Check:** `http://localhost:8000/health`
- **Streamable HTTP MCP Endpoint:** `http://localhost:8000/mcp`

*(Optional)* Run the MCP server standalone on its own port (`8001`):

```powershell
cd backend
.venv\Scripts\python.exe -m app.mcp_server
```

### 2. Start the Frontend

```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

Open `http://localhost:5173`.

### 3. Run Automated Tests

```powershell
cd backend
.venv\Scripts\pytest tests/test_spendflow.py -v
```

### Verified Test Results

- **Backend & MCP End-to-End Integration (`pytest backend/tests/test_spendflow.py -v`):** **3 passed in 18.26s**
  - Verified demo seeding (`PR-1001`–`PR-1005`), Employee/Manager/Admin JWT login, wrong-password rejection (401), RBAC enforcement (Employee blocked from approvals & budget edits with 403; Admin/Manager budget updates allowed).
  - Verified live **Streamable HTTP MCP** (`/mcp`) initialization, tool discovery for all 8 tools, `create_purchase_request` (with and without optional description), `list_purchase_requests`, `update_purchase_request`, `get_purchase_request`, `approve_purchase_request`, `reject_purchase_request`, `get_department_budget`, `get_spending_summary`, and structured `ToolError` validation messages.
  - Verified bidirectional human edit in REST API synced back to MCP retrieval, budget exceedance warnings without silent rejection, and SQLite persistence across full `uvicorn` process restart.
- **Frontend Production Build (`npm --prefix frontend run build`):** Verified clean Vite production bundle output (`dist/`).
- **Live Browser QA (`http://localhost:5173/` against `http://127.0.0.1:8000`):** Verified demo login, Executive Dashboard KPIs & Recharts charts, manual purchase request creation, inline editing with live total recalculation, manager approval with audit history, and all 6 navigation views (`Dashboard`, `Purchase Requests`, `Approvals`, `Budgets`, `Analytics`, `Settings`).

---

## Live Deployment URLs (Update After Completing Steps Below)

- **Live Frontend URL (Vercel):** `https://<your-vercel-app>.vercel.app` *(pending user Vercel login/deployment)*
- **Live Backend API URL (Render):** `https://<your-render-service>.onrender.com` *(pending user Render deployment)*
- **Public Streamable HTTP MCP Endpoint:** `https://<your-render-service>.onrender.com/mcp` *(pending user Render deployment)*

---

## Connecting Claude to SpendFlow's Remote MCP Server

Once your backend is deployed over HTTPS (for example, `https://spendflow-api.onrender.com`):

1. Open **Claude** (claude.ai or Claude Desktop with Connectors / Integrations enabled).
2. Go to **Settings → Connectors → Add Custom Connector** (Remote MCP).
3. Enter:
   - **Name:** `SpendFlow`
   - **Remote MCP Server URL:** `https://<your-render-service>.onrender.com/mcp`
   - **Transport:** Streamable HTTP (default for remote MCP URLs)
4. Save and start a new Claude chat, then type:
   > *"Create a purchase request for 5 laptops costing ₹3,00,000 for the IT department. The requester is Rahul Sharma. The business reason is employee onboarding. Set the priority to high."*
5. Claude calls `create_purchase_request`, SpendFlow saves it to the database, and it appears immediately in the SpendFlow web dashboard!
6. Edit the quantity or price in SpendFlow, then ask Claude:
   > *"Check the details of the laptop request we just created."*
   Claude calls `get_purchase_request` and sees your human-edited numbers immediately.

*(For local testing with Claude before Render deployment, expose `http://localhost:8000/mcp` temporarily over HTTPS using `cloudflared tunnel --url http://localhost:8000` or `ngrok http 8000` and paste `<https-tunnel-url>/mcp`.)*

---

## Public Deployment Guide (Render + Vercel)

### Step A: Deploy Backend + MCP + PostgreSQL on Render

1. Push this repository to GitHub.
2. In **Render**, click **New → Blueprint** and select your GitHub repo (`render.yaml` is already configured).
3. Render automatically provisions:
   - `spendflow-db` (managed PostgreSQL database for persistent storage)
   - `spendflow-api` (FastAPI + Streamable HTTP `/mcp` web service)
4. After Render deploys, copy your backend URL (e.g., `https://spendflow-api.onrender.com`).

### Step B: Deploy Frontend on Vercel

1. In **Vercel**, import the same GitHub repository.
2. Set **Root Directory** to `frontend`.
3. Add Environment Variable:
   - `VITE_API_URL` = `https://<your-render-service>.onrender.com`
4. Deploy. Copy your live Vercel URL (e.g., `https://spendflow.vercel.app`).

### Step C: Update Backend CORS

1. In Render → `spendflow-api` → **Environment**, update `CORS_ORIGINS` to include your live Vercel URL:
   `https://<your-vercel-app>.vercel.app,http://localhost:5173`
2. Save to redeploy. Your live web app and public `/mcp` endpoint are ready!
