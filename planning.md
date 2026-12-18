# 📋 AI Business Platform — Complete Planning Guide
> Synthesized from `architecture.md`, `prd.md` + build suggestions  
> **Stack:** Next.js · Express.js · Supabase · OpenRouter  
> **Target:** Multi-tenant SaaS MVP for small businesses

---

## 1. System Architecture Overview

```
BUSINESS OWNER (Browser / Mobile)
        │
        ▼ HTTPS
┌─────────────────────────────────────┐
│   FRONTEND — Next.js + TypeScript   │
│   App Router · Tailwind · shadcn/ui │
│                                     │
│  Login & Auth · Session Guard       │
│  Dashboard · Customers · Enquiries  │
│  Orders · Inventory · Invoices      │
│  AI Assistant · Reports · Settings  │
└──────────────────┬──────────────────┘
                   │ REST API / JSON
                   ▼
┌─────────────────────────────────────┐
│   BACKEND — Express.js + TypeScript │
│   Auth Middleware · Zod Validation  │
│   Global Error Handler              │
│                                     │
│  Customer Service · Enquiry Service │
│  Order Service · Inventory Service  │
│  Invoice Service · AI Orchestrator  │
│  Dashboard Service                  │
└──────┬──────────────────────┬───────┘
       │                      │
       ▼                      ▼
┌─────────────┐      ┌──────────────────┐
│  SUPABASE   │      │   OPENROUTER     │
│ PostgreSQL  │      │  LLM API         │
│ Auth        │      │  Configurable    │
│ Storage     │      │  model           │
│ RLS         │      └──────────────────┘
└─────────────┘
```

---

## 2. Core Business Workflow

```
User Authentication (Email / Password / Demo Access)
      │
      ▼
Session Guard & Workspace Initialization
      │
      ▼
Customer Enquiry
      │
      ▼
AI Analyses + Suggests Reply  ←── Fetches real stock from Supabase
      │
      ▼
Owner Approves Response
      │
      ▼
Convert Enquiry → Order
      │
      ▼
Inventory Deducted (atomic DB transaction — single PostgreSQL RPC)
      │
      ▼
Invoice Generated (all calc on backend)
      │
      ▼
Payment Recorded
      │
      ▼
Dashboard Updated  →  AI Insights Generated
```

---

## 3. Full Technology Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Frontend | Next.js 14 App Router | Pages & routing |
| Language | TypeScript (full stack) | Type safety |
| Styling | Tailwind CSS | Utility-first CSS |
| Components | shadcn/ui | Reusable UI |
| Charts | Recharts | Dashboard analytics |
| Backend | Express.js | REST APIs |
| Validation | **Zod** | Input + env validation |
| Database | Supabase (PostgreSQL) | Data + RLS |
| Auth | Supabase Auth | JWT-based |
| Storage | Supabase Storage | PDFs + uploads |
| AI | OpenRouter | LLM access |
| PDF | PDFKit | Invoice generation |
| Testing | Postman | API testing |
| Frontend deploy | Vercel | Hosting |
| Backend deploy | Render | Hosting |
| VCS | GitHub | Source control |

---

## 4. Database Schema (16 Tables)

| Table | Purpose |
|-------|---------|
| `profiles` | User profiles (linked to Supabase auth.users) |
| `businesses` | Business workspaces |
| `business_members` | User ↔ Business with roles |
| `customers` | Customer records |
| `enquiries` | Customer enquiries |
| `enquiry_messages` | Enquiry conversations |
| `categories` | Product categories |
| `products` | Product catalog |
| `inventory_transactions` | Stock history |
| `orders` | Customer orders |
| `order_items` | Products within orders |
| `invoices` | Invoice records |
| `invoice_items` | Invoice line items (store GST rate here!) |
| `payments` | Payment records |
| `ai_conversations` | AI chat sessions |
| `ai_messages` | AI conversation messages |

### Database Rules
- UUID primary keys on all tables
- Foreign key relationships enforced
- `business_id` on every business-owned table
- `created_at` and `updated_at` timestamps (use triggers for `updated_at`)
- Decimal types for all monetary values
- Row Level Security (RLS) policies on every table
- Soft delete (`deleted_at` column) instead of hard DELETE
- Indexes on `business_id`, `status`, and `order_id` columns

### Critical DB Setup

**Auto `updated_at` trigger (apply to every table):**
```sql
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at BEFORE UPDATE ON customers
FOR EACH ROW EXECUTE FUNCTION update_updated_at();
```

**Soft delete pattern:**
```sql
ALTER TABLE customers ADD COLUMN deleted_at timestamptz;
-- All queries: WHERE deleted_at IS NULL
```

**Invoice number sequence (business-scoped, never random):**
```sql
-- Store invoice_number as INV-0001, INV-0002 per business
-- Use a PostgreSQL function to atomically increment
```

**Required indexes:**
```sql
CREATE INDEX ON customers (business_id);
CREATE INDEX ON orders (business_id, status);
CREATE INDEX ON products (business_id);
CREATE INDEX ON invoices (business_id, status);
CREATE INDEX ON order_items (order_id);
```

---

## 5. Backend API Endpoints

| Module | Endpoints |
|--------|-----------|
| Auth | `GET /api/auth/me`, `POST /api/auth/businesses`, Client session validation |
| Customers | `GET/POST /api/customers`, `GET/PUT/DELETE /api/customers/:id` |
| Enquiries | `GET/POST /api/enquiries`, `PATCH /api/enquiries/:id/status` |
| Orders | `GET/POST /api/orders`, `POST /api/orders/:id/confirm` |
| Inventory | `GET/POST /api/products`, `POST /api/products/:id/stock` |
| Invoices | `GET/POST /api/invoices`, `GET /api/invoices/:id/pdf` |
| Payments | `POST /api/invoices/:id/payments` |
| Dashboard | `GET /api/dashboard/summary` |
| AI Chat | `POST /api/ai/chat` |
| AI Reply | `POST /api/ai/generate-reply` |
| AI Insights | `GET /api/ai/insights` |
| AI Summarize | `POST /api/ai/summarize` |

### Consistent API Response Shape
Every endpoint must return the same structure:

```ts
// Success
{ success: true, data: { ... }, message: "Customer created" }

// Error
{ success: false, error: "Insufficient stock", code: "STOCK_ERROR" }
```

Build this once as a utility — never return raw objects from endpoints.

---

## 6. Backend Folder Structure

```
backend/
└── src/
    ├── config/
    │   ├── supabase.ts          ← service_role client (backend only)
    │   └── env.ts               ← Zod env validation at startup
    │
    ├── middleware/
    │   ├── auth.middleware.ts   ← verify Supabase JWT on every request
    │   ├── error.middleware.ts  ← global error handler (Day 1 priority)
    │   └── rateLimiter.ts       ← rate limit AI endpoints
    │
    ├── modules/
    │   ├── customers/
    │   │   ├── customer.routes.ts
    │   │   ├── customer.controller.ts
    │   │   └── customer.service.ts   ← ALL business logic here
    │   ├── enquiries/
    │   ├── orders/
    │   ├── inventory/
    │   ├── invoices/
    │   ├── dashboard/
    │   └── ai/
    │
    ├── utils/
    │   ├── response.ts          ← standard success/error response helpers
    │   └── audit.ts             ← audit log utility
    │
    ├── app.ts
    └── server.ts
```

---

## 7. Frontend Folder Structure

```
frontend/
└── src/
    ├── app/
    │   ├── login/               ← Dedicated Login & Auth Page (Credentials, Demo fill, Session guard)
    │   │   └── page.tsx
    │   ├── layout.tsx           ← Root app shell with Geist fonts & providers
    │   └── page.tsx             ← Protected Dashboard (Session guard, live KPIs, charts & operations)
    │
    ├── components/
    │   ├── DribbbleSidebar.tsx  ← Main navigation with active tabs and Sign Out menu
    │   ├── DribbbleHeader.tsx   ← Global search and Quick Actions
    │   ├── MetricCardsRow.tsx   ← 6 top KPI cards (Revenue, Orders, Low Stock, etc.)
    │   ├── MiddleChartsRow.tsx  ← Revenue Donut, Acquisition Funnel, Health Score
    │   ├── BottomWidgetsRow.tsx ← Acquisition Channels, Live Operations, AI Insight
    │   ├── AccountsRiskTable.tsx← Risk Tracker and customer order triggers
    │   ├── AIAssistantDrawer.tsx← AI Assistant drawer
    │   └── modals/              ← Customer, Order, Product, Invoice, Enquiry modals
    │
    ├── hooks/
    │   └── useApi.ts            ← Shared fetch hook
    │
    ├── lib/
    │   ├── api.ts               ← Typed API client with automatic token header
    │   └── format.ts            ← Hydration-safe currency and date formatting
    │
    └── types/                   ← Shared TypeScript definitions
```

### 7.1 Login & Authentication Flow Architecture

```
1. Access / (Root Route)
   ├── Check localStorage.loggedIn === "true"
   ├── If Logged In: Load dashboard data from /api/dashboard/summary and render UI
   └── If Not Logged In: Render <LoginPage /> with onLogin callback

2. Dedicated Route: /login
   ├── Displays RevenuePulse AI Sign-In Card
   ├── Supports Username or Email + Password
   ├── Provides "Fill Demo Credentials" (owner@abcelectronics.com / admin123)
   ├── On Submit: Sets localStorage.loggedIn = "true", localStorage.auth_user_email
   └── Smoothly navigates to / (Root Dashboard)

3. Sign Out Flow:
   ├── Sidebar Profile menu → "Sign Out"
   ├── Removes localStorage.loggedIn and session tokens
   └── Returns user to the clean Login Page
```

---

## 8. Environment Variables

### Backend `.env`
```env
PORT=3001
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_KEY=eyJ...          # service_role key — NEVER expose to browser
OPENROUTER_API_KEY=sk-or-...
USE_MOCK_AI=true                     # set false in production
```

### Frontend `.env.local`
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...  # anon key only
```

### Env Validation (Zod) — add to `backend/src/config/env.ts`
```ts
import { z } from "zod";

const EnvSchema = z.object({
  PORT: z.string().default("3001"),
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_KEY: z.string().min(1),
  OPENROUTER_API_KEY: z.string().min(1),
  USE_MOCK_AI: z.string().default("false"),
});

export const env = EnvSchema.parse(process.env);
```

---

## 9. Key Architectural Rules (Non-Negotiable)

### Rule 1 — Multi-Tenancy
- Every table that holds business data has a `business_id` column
- Every query filters by `business_id`
- RLS policies enforce this at database level too
- Backend uses `service_role` key; frontend uses `anon` key

### Rule 2 — Atomic Transactions
Order confirmation + stock deduction must be a single PostgreSQL RPC:

```sql
CREATE OR REPLACE FUNCTION confirm_order(p_order_id uuid, p_business_id uuid)
RETURNS void AS $$
BEGIN
  UPDATE products p
  SET stock_quantity = stock_quantity - oi.quantity
  FROM order_items oi
  WHERE oi.order_id = p_order_id AND oi.product_id = p.id
    AND p.business_id = p_business_id;

  IF EXISTS (SELECT 1 FROM products WHERE stock_quantity < 0 AND business_id = p_business_id) THEN
    RAISE EXCEPTION 'Insufficient stock';
  END IF;

  UPDATE orders SET status = 'confirmed' WHERE id = p_order_id;
END;
$$ LANGUAGE plpgsql;
```
Never do this across two separate API calls from the frontend.

### Rule 3 — Backend Owns All Calculations
- GST / tax → calculated on backend
- Invoice totals → calculated on backend
- Discount amounts → validated on backend
- Stock availability → checked on backend

Frontend displays numbers. Backend owns numbers.

### Rule 4 — AI Safety
- AI never queries the database directly
- AI never executes SQL or modifies financial/inventory records
- Backend fetches data scoped to `business_id` → sends to OpenRouter
- Always separate user input from system instructions (prevent prompt injection)

### Rule 5 — Supabase Key Usage
- `anon` key → frontend only (RLS enforced)
- `service_role` key → backend only (you enforce scoping)
- Never expose `service_role` to the browser

---

## 10. AI Integration Design

### System Prompt Structure
```
System: You are a business assistant for {business_name}.
        Answer ONLY using the data provided below.
        Never invent numbers. Never guess stock levels.
        If you don't have enough data, say so clearly.

Data Context:
{fetched_business_data_as_json}

User: {user_question}
```

### AI Orchestrator Flow
```
User question
    │
    ▼
Classify intent (sales? inventory? customer? general?)
    │
    ▼
Call the right authorized service function
    │
    ▼
Fetch real data from Supabase (filtered by business_id)
    │
    ▼
Build system prompt with that data
    │
    ▼
Send to OpenRouter (last 10 messages only for context)
    │
    ▼
Return natural language response
```

### AI Rate Limiting
```ts
import rateLimit from "express-rate-limit";

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,  // 1 minute window
  max: 10,              // 10 AI calls per minute per IP
  message: { success: false, error: "Too many AI requests" }
});

app.use("/api/ai", aiLimiter);
```

### Mock AI for Development
```ts
// Set USE_MOCK_AI=true in .env during development
if (env.USE_MOCK_AI === "true") {
  return { response: "Mock AI: This is a test response for development." };
}
// Real OpenRouter call below
```

---

## 11. Frontend Best Practices

### `useApi` Hook — Build This on Day 1
```ts
// hooks/useApi.ts
export function useApi() {
  const { session } = useSupabase();

  const request = async (url: string, options?: RequestInit) => {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${url}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session?.access_token}`,
        ...options?.headers,
      },
    });

    if (res.status === 401) {
      // Redirect to login
    }

    return res.json();
  };

  return { request };
}
```

### UI Patterns to Implement
- **Loading skeletons** — not spinners (shadcn `Skeleton` component)
- **Optimistic UI** — update status immediately, sync backend in background
- **Empty states** — every list page needs a friendly empty state with a CTA
- **Confirmation dialogs** — for all destructive actions (delete, cancel)
- **Quick-action bar on dashboard** — New Customer, New Enquiry, New Order, Generate Invoice

### Dashboard — Build Static Mockup First
Before connecting real data, build the dashboard with hardcoded numbers. This gives you:
- A visual target for the whole project
- Something to show immediately
- Design consistency reference

---

## 12. GitHub & Git Strategy

### Branch Structure
```
main     ← production (auto-deploys to Vercel + Render)
dev      ← staging / integration
feature/ ← short-lived feature branches → PR into dev
```

### Branch Protection Rules
- No direct pushes to `main`
- PR required to merge into `main`
- `dev` merges into `main` after testing

### Use Supabase CLI for Migrations
```bash
supabase db diff -f add_customers_table
# Generates migration file → commit to Git
# Teammates can run: supabase db push
```

---

## 13. 5-Phase Development Roadmap

### Phase 1 — Foundation (Week 1)
**Deliverable:** Both apps run, auth works, DB is live

| Priority | Task |
|----------|------|
| 🔴 Day 1 | Monorepo setup, Express skeleton, **global error middleware**, env validation (Zod) |
| 🔴 Day 2 | Supabase project, all 16 tables, RLS policies, indexes, `updated_at` triggers |
| 🔴 Day 3 | Supabase Auth setup, JWT middleware on Express |
| 🟡 Day 4 | Customers module — backend CRUD (test in Postman) |
| 🟡 Day 5 | Customers frontend page (validates full stack end-to-end) |

---

### Phase 2 — Core Business Modules (Week 2–3)
**Deliverable:** Full CRUD for all business data

**Build in this order** (each depends on the previous):

```
1. customers    ← no dependencies, simplest
2. categories   ← needed before products
3. products     ← inventory depends on this
4. enquiries    ← references customers
5. orders       ← most complex, references customers + products
```

For each module, build in this sequence:
1. Backend: `routes.ts` → `controller.ts` → `service.ts`
2. Test all endpoints in Postman
3. Frontend: list page → detail page → create/edit form

---

### Phase 3 — Business Operations (Week 3–4)
**Deliverable:** Money flow works end-to-end

| Feature | Key Rule |
|---------|---------|
| Order confirmation | Single PostgreSQL RPC (atomic) |
| Inventory deduction | Stock cannot go negative (DB constraint) |
| Invoice generation | All calculations on backend; store GST rate on `invoice_items` |
| PDF invoices | PDFKit on backend → Supabase Storage → signed URL |
| Payment recording | Update `amount_paid`, set invoice status |
| Dashboard | Real aggregate queries for revenue, orders, pending, low-stock |
| Realtime Dashboard | Use Supabase Realtime subscriptions (no polling) |
| Audit logging | Log user_id + action + timestamp for destructive actions |

---

### Phase 4 — AI Integration (Week 4–5)
**Deliverable:** 4 AI features using real business data

| Feature | Endpoint | Description |
|---------|---------|-------------|
| Business Assistant | `POST /api/ai/chat` | Answers business questions using real data |
| Customer Reply Generator | `POST /api/ai/generate-reply` | Suggests replies with actual stock context |
| Inventory Insights | `GET /api/ai/insights` | Analyses stock + sales patterns |
| Enquiry Summarizer | `POST /api/ai/summarize` | Summarizes enquiry + suggests next action |

**AI rules:**
- Context window: last 10 messages only (control token costs)
- Store model name used in each `ai_messages` row (for debugging)
- Add disclaimer to all AI responses: *"Based on data as of [date]. Verify before deciding."*
- Name the assistant something memorable for your demo (e.g., "BizMind")
- Use `USE_MOCK_AI=true` during development to avoid API costs

---

### Phase 5 — Testing & Deployment (Week 5–6)
**Deliverable:** Secure, deployed, demo-ready product

**Testing checklist:**
- [ ] All REST endpoints return correct responses (Postman)
- [ ] Unauthenticated requests return 401
- [ ] User A cannot access Business B's data (RLS test)
- [ ] Stock never goes negative after order confirmation
- [ ] Invoice PDF generates with correct totals and GST
- [ ] AI responses use actual business data (not hallucinated)
- [ ] Dashboard shows correct real-time numbers
- [ ] App works on mobile and desktop

**Deployment:**

| Service | Platform | Env Vars to Set |
|---------|---------|----------------|
| Frontend | Vercel | `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| Backend | Render | `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `OPENROUTER_API_KEY`, `USE_MOCK_AI=false` |
| Database | Supabase (hosted) | Enable RLS on all tables |

---

## 14. Demo Preparation

### Seed Script (Run Before Every Demo)
Create a script that seeds:
- 1 test business workspace
- 5–10 sample customers
- 10–20 products with varied stock levels
- Some past orders and paid invoices
- Some pending enquiries

**Never create demo data live under presentation pressure.**

### The "Wow Path" — Make This Perfect
Practice this single flow until it's flawless:

```
Login
  → Record a customer enquiry ("Need 5 laptops")
  → AI generates a reply using real stock data
  → Owner approves reply
  → Convert enquiry to order
  → Inventory deducts automatically
  → Invoice PDF generated
  → Dashboard shows updated revenue & stock
  → AI insights reflect new data
```

This is your demo story. Everything else is secondary.

### Demo Talking Points
- *"Instead of 5 disconnected tools, one platform"*
- *"Invoice that used to take 15 minutes now takes 30 seconds"*
- *"AI replies check actual stock — it never makes up availability"*
- *"Multiple businesses, completely isolated data"*

---

## 15. MVP Priority Checklist

### P0 — Must Have (Core MVP)
- [x] User registration & login (Session guard, credentials login, demo access, sign-out)
- [ ] Business workspace creation & management
- [ ] Role-based permissions (Owner / Admin / Manager / Employee)
- [ ] Customer CRUD with search & filter
- [ ] Enquiry management (create, track status, convert to order)
- [ ] Product & category management with SKU
- [ ] Inventory tracking with stock history
- [ ] Order management with atomic stock deduction
- [ ] Invoice generation with GST + PDF download
- [ ] Payment recording & balance tracking
- [ ] AI business assistant (chat with real data)
- [ ] Dashboard with real business metrics

### P1 — Should Have (MVP+)
- [ ] AI customer reply generator
- [ ] AI inventory insights & low-stock recommendations
- [ ] Sales analytics with date filters
- [ ] Supabase Realtime dashboard updates
- [ ] Audit log for destructive actions

### P2 — Future Releases
- [ ] WhatsApp Business API integration
- [ ] Automated email notifications
- [ ] Supplier management
- [ ] Advanced demand forecasting
- [ ] Mobile application

---

## 16. Out of Scope for MVP

- Full accounting & bookkeeping
- Payroll management
- Multi-country tax compliance
- Automated bank reconciliation
- Complex supply-chain management
- Native Android/iOS apps
- Autonomous AI financial transactions
- Full WhatsApp Business API

---

## 17. Final Acceptance Criteria

The MVP is complete when:

- [ ] Users can register, log in, and recover passwords
- [ ] Users can create and manage business workspaces
- [ ] Business owners can add and manage customers
- [ ] Users can record and track enquiries through status changes
- [ ] AI generates customer reply suggestions using real stock data
- [ ] Users can create and manage products with inventory tracking
- [ ] Inventory updates correctly after confirmed orders (never negative)
- [ ] Users can create and track orders through status workflow
- [ ] Users can generate and download PDF invoices with correct GST
- [ ] Users can record full and partial payments
- [ ] Dashboard displays actual real-time business data
- [ ] AI answers business questions using authorized data only
- [ ] Different businesses cannot access each other's records
- [ ] Application works on desktop and mobile
- [ ] All AI responses include data disclaimer
- [ ] Rate limiting is active on AI endpoints

---

*The goal: a business owner manages their entire operation in one place —*  
**Customer → Enquiry → Order → Inventory → Invoice → Payment → AI Insights**
