# BizPulse AI — Small Business Management Platform

An AI-powered multi-tenant operations platform that unifies customer enquiries, inventory tracking, order management, GST invoicing, and real-time AI business advisory for small retail and wholesale businesses.

---

## 🛠️ Tech Stack

- **Frontend:** Next.js 16 (App Router), TypeScript, Tailwind CSS, Lucide Icons, Recharts
- **Backend:** Express.js, TypeScript, Zod, PDFKit, tsx watch
- **Database:** Supabase (PostgreSQL with RLS, atomic RPC functions, triggers, and storage)
- **AI Integration:** OpenRouter API (`meta-llama/llama-3.3-70b-instruct`) with zero-cost mock development fallback

---

## 🚀 Quick Start Guide

### 1. Backend Service
```bash
cd backend
npm install
npm run dev
```
- API Base: `http://localhost:3001/api`
- Health check: `http://localhost:3001/api/health`

### 2. Frontend Web App
```bash
cd frontend
npm install
npm run dev
```
- Web Application: `http://localhost:3000`

---

## 🏗️ Architecture & Features

1. **Multi-Tenant SaaS Workspace:** Each tenant is isolated via `business_id` and PostgreSQL Row Level Security.
2. **Customer Relationship Management:** Store customer profiles, search and record purchase history.
3. **Customer Enquiry Management:** Log customer requirements with status transitions (`new`, `in_progress`, `responded`, `converted`, `closed`).
4. **AI-Powered Customer Replies:** Verifies actual real-time stock levels and drafts professional WhatsApp/email responses.
5. **Inventory & Stock Management:** SKU management, minimum stock alerts, and audit transactions for purchase, adjustment, and sales.
6. **Atomic Order Processing:** Single-transaction PostgreSQL function ensures inventory is safely deducted upon confirmation and never oversells.
7. **GST Invoices & PDFKit Generation:** Automatic sequence generation (`INV-00001`), tax calculation, payment recording, and computer-generated PDF downloads.
8. **BizMind Conversational AI Assistant:** Live business context injection answering questions regarding revenue, low stock items, and order volume.
