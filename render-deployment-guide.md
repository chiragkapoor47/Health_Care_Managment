# Deploying AegisHealth to Render with Supabase Database

This guide explains how to deploy the entire multi-service platform to **Render** using the provided **Render Blueprint (`render.yaml`)**, connected to **Supabase** as the cloud PostgreSQL database.

---

## Architecture on Render + Supabase

```
                     ┌──────────────────────────────────┐
                     │          SUPABASE CLOUD          │
                     │  • PostgreSQL with pgvector      │
                     │  • Transaction Pooler (Port 6543)│
                     │  • Direct Connection (Port 5432) │
                     └────────────────┬─────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                               RENDER CLOUD                                  │
│                                                                             │
│   ┌────────────────────────┐                   ┌────────────────────────┐   │
│   │  aegishealth-backend   │◄──NEXT_PUBLIC_────│    aegishealth-web     │   │
│   │   (NestJS REST API)    │    API_URL        │   (Next.js Dashboards) │   │
│   └───────────┬────────────┘                   └────────────────────────┘   │
│               │                                                             │
│               │ AI_SERVICE_URL                                              │
│               ▼                                                             │
│   ┌────────────────────────┐                                                │
│   │ aegishealth-ai-service │                                                │
│   │    (FastAPI + RAG)     │                                                │
│   └────────────────────────┘                                                │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Step 1: Set Up Supabase Database (1 minute)

1. Go to [https://supabase.com/dashboard](https://supabase.com/dashboard) and create a free project (e.g. `aegishealth-db`).
2. Once the project is created, navigate to **Project Settings** (gear icon) ➔ **Database**.
3. Scroll down to the **Connection string** section and select **URI**:
   - **Transaction Pooler:** Select the **Pooler** tab with mode **Transaction** (Port `6543`). Copy this URI — this is your `DATABASE_URL`.
   - **Direct Connection:** Select the **Direct** tab (Port `5432`). Copy this URI — this is your `DIRECT_URL`.
4. *Remember to replace `[YOUR-PASSWORD]` in both strings with your actual database password.*

---

## Step 2: 1-Click Blueprint Deploy on Render (2 minutes)

1. Open [https://dashboard.render.com](https://dashboard.render.com).
2. Click **New +** in the top right corner and select **Blueprint**.
3. Connect your GitHub account and select your repository:
   ```text
   chiragkapoor47/Health_Care_Managment
   ```
4. Render will read [`render.yaml`](file:///E:/EHR/render.yaml) from the repository root and display the 3 services:
   - `aegishealth-ai-service` (Python FastAPI)
   - `aegishealth-backend` (Node.js NestJS)
   - `aegishealth-web` (Next.js 14)
5. Under **Environment Variables for aegishealth-backend**, paste your two Supabase connection strings:
   - `DATABASE_URL`: `postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true`
   - `DIRECT_URL`: `postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres`
6. Click **Apply**.

---

## What Happens Automatically During Deployment

1. **AI Service:** Render builds the Python FastAPI microservice and exposes `/health` and `/api/chat`.
2. **Backend:** Render installs dependencies, generates the Prisma client, pushes the complete relational schema to your **Supabase** instance (`npx prisma db push`), executes the seed script to populate realistic test data (`npm run prisma:seed`), and starts the NestJS API.
3. **Frontend:** Render builds Next.js with production optimization, links to the backend URL via `NEXT_PUBLIC_API_URL`, and starts the web application.

---

## Live Endpoints Once Deployed

- **Frontend Multi-Stakeholder Web App:** `https://aegishealth-web.onrender.com`
- **Backend REST API & Swagger Docs:** `https://aegishealth-backend.onrender.com/api/docs`
- **AI Medical Assistant API & Docs:** `https://aegishealth-ai-service.onrender.com/docs`
- **Health Checks:**
  - Backend: `https://aegishealth-backend.onrender.com/health`
  - AI Service: `https://aegishealth-ai-service.onrender.com/health`
