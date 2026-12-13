# SpendFlow – Volopay Product & Tech Assignment Submission & 5-Minute Pitch Guide

> **Disclaimer:** All financial figures, pricing tiers, hosting costs, customer growth numbers, and 1-year / 3-year projections below are **estimates for the assignment business proposal**, not actual revenue.

---

## 1. Final Submission Deliverables Checklist

- **Application Name:** SpendFlow – Smart Purchase Approval & Spend Management
- **Tagline:** *Smarter Spending. Faster Approvals.*
- **Live SpendFlow Frontend URL:** `https://<your-vercel-app>.vercel.app` *(Deploy `frontend/` to Vercel after pushing to GitHub)*
- **Live SpendFlow Backend URL:** `https://<your-render-service>.onrender.com` *(Deploy `backend/` via `render.yaml` Blueprint)*
- **Working Public MCP Endpoint:** `https://<your-render-service>.onrender.com/mcp` *(Streamable HTTP transport)*
- **Fictional Demo Login Credentials:**
  - **Admin:** `admin@spendflow.demo` / `SpendFlow#Demo2026`
  - **Manager:** `manager@spendflow.demo` / `SpendFlow#Demo2026`
  - **Employee:** `employee@spendflow.demo` / `SpendFlow#Demo2026`
- **How to Connect Claude (Remote MCP):**
  1. Open Claude → **Settings → Connectors → Add Custom Connector**.
  2. Enter `https://<your-render-backend>.onrender.com/mcp` (Streamable HTTP transport).
  3. Ask Claude to create, list, inspect, update, approve, or check budgets for purchase requests.

---

## 2. Five-Minute Founder Pitch Script (Exact Volopay Timing)

### Segment 1: Who You Are — **45 Seconds**
> "Hi, I'm [Your Name], a student builder and aspiring full-stack product engineer passionate about fintech and B2B workflow software. I built **SpendFlow** because every growing startup hits the same messy bottleneck: employees ask for laptops, SaaS tools, and cloud credits over Slack or email, finance loses track of budgets, and approvals stall. Instead of stuffing another brittle chatbot inside a web app, I wanted to explore the next wave of enterprise UX: connecting **Claude** directly to a real, persistent business system via the **Model Context Protocol (MCP)**."

### Segment 2: Your Best Work — **30 Seconds**
> "My best technical work in SpendFlow is the shared-service architecture uniting a **FastAPI + SQLAlchemy** backend, a **React + Tailwind + Recharts** fintech dashboard, and an **official Python MCP SDK Streamable HTTP server** at `/mcp`. There is zero AI code or AI API key inside SpendFlow—Claude does the natural-language thinking over MCP, while SpendFlow validates data, calculates totals, enforces role-based approvals, and persists everything in SQLite or PostgreSQL."

### Segment 3: Why This Business Will Win — **1 Minute**
> "Why do companies need SpendFlow instead of using Claude alone? Because a Claude chat disappears when the tab closes—it isn't a system of record.
> SpendFlow turns AI-assisted drafting into **governed company finance**:
> 1. **Zero-friction intake:** Employees describe what they need in plain English inside Claude, and it lands immediately in SpendFlow's database.
> 2. **Human-in-the-loop control:** Managers can edit quantities, review real-time department budget warnings, and approve or reject with a timestamped audit trail.
> 3. **Cross-team visibility:** Finance gets live department utilization bars, monthly spend trends, and one-click approval queues—something a standalone LLM chat can never provide."

### Segment 4: Live Claude & SpendFlow Demonstration — **2 Minutes**
Run this exact sequence live on screen:
1. **(0:00–0:20) Show SpendFlow Dashboard:** Point out the 5 seeded demo requests (`PR-1001` through `PR-1005`), department budgets, and KPIs.
2. **(0:20–0:50) Create via Claude MCP:** Open Claude connected to SpendFlow's `/mcp` endpoint and type:
   > *"Create a purchase request for 5 laptops costing ₹3,00,000 for the IT department. The requester is Rahul Sharma. The business reason is employee onboarding. Set the priority to high."*
   Show Claude invoking `create_purchase_request` and returning the new request number (e.g., `PR-1006`).
3. **(0:50–1:15) Verify & Human-Edit in SpendFlow:** Click **Sync** in SpendFlow, open `PR-1006` (badged **Claude MCP**), click **Edit Request**, change quantity from `5` to `6` (or unit price from `₹60,000` to `₹58,000`), and save. Point out the recalculated total and budget warning if applicable.
4. **(1:15–1:35) Sync Back to Claude:** Ask Claude:
   > *"Fetch the latest details of PR-1006."*
   Claude calls `get_purchase_request` and reads back the human-edited values—proving a live, bidirectional database integration.
5. **(1:35–2:00) Manager Approval & Live Dashboard Update:** In SpendFlow (signed in as Manager), approve `PR-1006` with a comment, show the updated **Approval History**, and return to **Dashboard** + **Budgets** to show IT's Approved Spending and Utilization % updating immediately.

### Segment 5: The Money — **45 Seconds**
> "SpendFlow uses a simple SaaS pricing model built for SMBs and mid-market teams:
> - **Starter:** ₹2,499/month (up to 25 employees, 3 departments)
> - **Growth:** ₹6,999/month (up to 150 employees, unlimited departments, Claude MCP connector, budget alerts)
> - **Enterprise:** ₹18,999/month (unlimited seats, PostgreSQL isolation, custom approval rules)
>
> Our estimated hosting cost starts near **\$0–\$25/month** (Vercel + Render + managed PostgreSQL), giving over **85% gross margins**. We'll acquire our **first 100 customers** through founder-led outreach to YC/Indian tech startups, CFO communities, and publishing SpendFlow as a featured Claude MCP connector. At an estimated **₹6,000 blended monthly ARPU**, 100 customers puts us at **₹72 Lakhs (~$86K) estimated Year-1 ARR**, scaling to an estimated **₹4.3 Crore (~$520K) Year-3 ARR** at 600 customers."

---

## 3. Business Economics & Financial Estimates (Clearly Labeled Estimates)

> **Note:** All figures below are **planning estimates**, not actual historical revenue.

### Estimated Hosting & Infrastructure Cost (Monthly)
| Stage | Frontend (Vercel) | Backend + MCP (Render) | Managed PostgreSQL | Estimated Total / Month |
| :--- | :--- | :--- | :--- | :--- |
| **MVP / Demo** | \$0 (Hobby) | \$0 (Free Tier) | \$0 (Free Tier) | **\$0 / month** |
| **First 100 Customers** | \$20 (Pro) | \$25 (Standard Web Service) | \$19 (Starter Postgres) | **~\$64 / month (~₹5,400)** |
| **600 Customers (Scale)** | \$20 (Pro) | \$85 (Auto-scaled instances) | \$55 (High-availability DB) | **~\$160 / month (~₹13,500)** |

### Plan to Acquire the First 100 Customers
1. **Customers 1–15 (Design Partners):** Direct outreach to seed-stage IT startups, SaaS teams, and student-founded companies managing 15–80 employees on spreadsheets.
2. **Customers 16–50 (MCP Ecosystem Distribution):** Publish SpendFlow's connector guide in Claude MCP directories, Product Hunt, and LinkedIn founder demos showing natural-language procurement.
3. **Customers 51–100 (Finance & Ops Partnerships):** Partner with fractional CFOs, startup accounting firms, and corporate card / spend platforms (like Volopay ecosystems) who recommend structured pre-spend approval tools.

### 1-Year and 3-Year Business Projections *(Estimates)*
| Metric *(Estimated)* | Year 1 Estimate | Year 3 Estimate |
| :--- | :--- | :--- |
| **Paying Companies** | 100 SMBs | 600 SMBs & Mid-market |
| **Blended Monthly Price (ARPU)** | ₹6,000 / month | ₹6,500 / month |
| **Estimated Monthly Recurring Revenue (MRR)** | ₹6,00,000 | ₹39,00,000 |
| **Estimated Annual Recurring Revenue (ARR)** | **₹72,00,000 (~\$86K)** | **₹4,68,00,000 (~\$560K)** |
| **Estimated Infrastructure Cost / Year** | ~₹65,000 | ~₹1,62,000 |
| **Estimated Gross Margin** | > 90% (pre-support) | > 85% (with support) |
