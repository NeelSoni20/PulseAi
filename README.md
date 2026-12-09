# PulseAI — B2B Customer Feedback & Sentiment Intelligence Platform

An AI-powered B2B customer feedback analytics platform built with **Next.js**, **TypeScript**, **PostgreSQL (Prisma)**, and **Structured LLM Outputs**. Designed for product, support, and operations teams to centralize multi-channel customer feedback, detect sentiment trends, extract recurring topics, and generate actionable business reports—without exposing customer PII.

---

## Table of Contents

- [Overview](#overview)
- [Core Features](#core-features)
- [Tech Stack](#tech-stack)
- [System Architecture & AI Pipeline](#system-architecture--ai-pipeline)
- [Database Schema](#database-schema)
- [UI & Dashboard Views](#ui--dashboard-views)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Scope & Privacy Guardrails](#scope--privacy-guardrails)
- [Roadmap](#roadmap)

---

## Overview

Businesses receive thousands of customer reviews, support tickets, chat transcripts, and survey responses every month. Manually reading and categorizing this volume makes it difficult to spot emerging complaints or measure product improvements.

**PulseAI** transforms raw, unstructured feedback into structured business intelligence:

1. **Ingest** individual entries or bulk CSV exports across multiple channels (`Email`, `Chat` / Intercom, `Social Media` / X & App Store, `Survey` / Trustpilot).
2. **Sanitize** personally identifiable information (PII) locally before any external AI processing.
3. **Analyze** feedback via an external LLM API (`gemini-2.5-flash` / OpenAI) using strict JSON schemas for sentiment, emotions, topics, and suggested replies (with built-in local fallback if no API key is set yet).
4. **Visualize & Act** through an executive analytics dashboard, feedback explorer, topic hub, and AI-generated business insight reports.

---

## Core Features

### 1. Feedback Management & Ingestion

- **Single & Bulk Import:** Add individual feedback entries via UI forms or import bulk records via CSV with interactive column mapping and downloadable sample template.
- **Rich Metadata:** Store feedback text, submission date, channel source, product/service tag, and optional star rating (1–5).
- **Advanced Filtering & Inspection:** Search and filter records by date range, source channel, rating, extracted topic, and analysis status (`PENDING`, `COMPLETED`, `FAILED`).
- **Source-of-Truth Transparency:** Inspect the original, unedited customer message side-by-side with PII-sanitized text and AI classifications.

### 2. AI Sentiment & Emotion Analysis

- **Multi-Dimensional Classification:** Classify every entry as `Positive`, `Neutral`, or `Negative` alongside granular emotion tags (`Trust`, `Joy`, `Anticipation`, `Surprise`, `Sadness`, `Anger`, `Fear`).
- **Decoupled Storage:** Store AI analysis results in a dedicated relational table so original records remain untouched.
- **Resilient Retry Queue:** Flag failed rows and trigger single-entry or bulk batch retries from the UI.

### 3. Topic & Issue Extraction

- **Automated Tagging:** Identify key themes and product areas mentioned in each feedback entry (e.g., _Dashboard design_, _Billing_, _App crash_, _Support wait time_, _Delivery speed_).
- **Complaint vs. Praise Clustering:** Group similar feedback by topic and separate recurring pain points from positive highlights.

### 4. Feedback Summarization & AI Business Insights

- **Date-Range Summaries:** Generate executive summaries of positive experiences and common complaints for any selected timeframe.
- **Actionable Recommendations:** Produce AI-written business reports highlighting recurring customer problems and suggested areas for operational improvement.
- **Evidence-Backed Insights & Report History:** Link generated summaries directly to supporting customer feedback entries and persist reports for team review and PDF export.

### 5. Analytics Dashboard

- **Executive KPIs:** Total feedback analyzed, Positive/Neutral/Negative breakdown, and period-over-period deltas.
- **Sentiment Trend Overview:** Interactive Recharts multi-line chart tracking sentiment share and volume across months.
- **Source Performance:** Channel sentiment distribution cards (`Intercom`, `Trustpilot`, `X (Twitter)`, `App Store`, `Survey`) with segmented sentiment bars and 30-day trend indicators.
- **Theme, Channel Donut & Emotion Breakdowns:** Interactive tabs switching between top themes, channel sentiment donuts, and emotion distribution.
- **Recent Feedback Table:** Filterable real-time table with instant click-to-inspect drawer.

---

## Tech Stack

| Layer                  | Technology                               | Purpose                                                                  |
| :--------------------- | :--------------------------------------- | :----------------------------------------------------------------------- |
| **Framework**          | Next.js (App Router) + TypeScript        | Full-stack React UI, API routes, and server rendering                    |
| **Styling & UI**       | Tailwind CSS                             | Clean B2B interface, data tables, modals, and slide-over drawers         |
| **Data Visualization** | Recharts                                 | Time-series trend lines, channel donut charts, and horizontal bar charts |
| **Database & ORM**     | PostgreSQL + Prisma ORM (with local JSON demo fallback) | Relational storage and zero-config local demo persistence  |
| **Authentication**     | Clerk (with Organizations)               | Multi-tenant workspace isolation when configured in `.env`               |
| **AI Service**         | Gemini API (`gemini-2.5-flash`) / OpenAI | Structured JSON extraction for sentiment, topics, and summaries          |
| **CSV & PDF Utils**    | PapaParse + jsPDF                        | Client CSV parsing/mapping and downloadable PDF/CSV reports              |

---

## System Architecture & AI Pipeline

```text
[CSV Upload / Manual Entry]
           │
           ▼
┌─────────────────────┐
│  1. PII Scrubber    │  ──► Masks emails, phone numbers, cards, URLs, & order IDs locally
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│ 2. Storage Layer    │  ──► Saves rawText + sanitizedText (PostgreSQL or local demo store)
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│ 3. Batch AI Worker  │  ──► Sends sanitizedText with strict JSON Schema
└──────────┬──────────┘
           │
     ┌─────┴─────┐
     ▼           ▼
[COMPLETED]   [FAILED] ──► User can trigger single or bulk retry from UI
     │
     ▼
┌─────────────────────┐
│ 4. Analytics & BI   │  ──► Powers Dashboard Charts, Topic Hub, & AI Reports
└─────────────────────┘
```

---

## Database Schema

Defined in [`prisma/schema.prisma`](prisma/schema.prisma) with `Workspace`, `Feedback`, `FeedbackAnalysis`, and `SavedReport` models plus `FeedbackSource`, `AnalysisStatus`, and `Sentiment` enums.

---

## UI & Dashboard Views

1. **Sentiment Analysis Overview (`/`):** Executive KPIs, Sentiment Trend Overview, Themes & Channel Mix, Source Performance cards, and Recent Feedback table.
2. **Feedback Explorer (`/explorer`):** Full search/filtering, bulk queue retry, CSV export, and slide-over inspection drawer.
3. **Topics & Issues Hub (`/topics`):** Topic ranking by volume or negative share with expandable Complaints vs. Praise clusters.
4. **AI Business Insights (`/insights`):** Date-range executive report generator, period-over-period shift comparison, saved report history, and PDF export.
5. **Feedback Channels (`/channels`):** CSV bulk import wizard with interactive column mapping, local PII scrubber preview, sample CSV template download, and single entry form.

---

## Getting Started

### Prerequisites

- **Node.js** `18.17+`
- Optional for production mode: **PostgreSQL**, **Gemini / OpenAI API Key**, and **Clerk Account** (the platform automatically runs in pre-seeded **Local Demo Mode** out of the box if `.env` keys are omitted).

### Installation & Local Run

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Generate Prisma client:**

   ```bash
   npx prisma generate
   ```

3. *(Optional)* **Connect PostgreSQL, Clerk & Gemini:**
   Copy `.env.example` to `.env`, add your credentials, and push + seed the database:

   ```bash
   npx prisma db push
   npm run db:seed
   ```

4. **Run the development server:**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Environment Variables

See `.env.example`:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/pulseai_feedback?schema=public"
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=""
CLERK_SECRET_KEY=""
GEMINI_API_KEY=""
# OPENAI_API_KEY=""
```

---

## Scope & Privacy Guardrails

- **No Custom Model Training:** Relies on prompt-engineered, schema-enforced external LLM APIs rather than custom ML model training or hosting.
- **PII Minimization:** Email addresses, phone numbers, credit card patterns, URLs, and order IDs are scrubbed locally prior to external API transmission.
- **Human-in-the-Loop Verification:** Users can always inspect the raw customer feedback entry side-by-side with the sanitized AI payload.

---

## Roadmap

- [x] Architecture & database schema design
- [x] Next.js App Router scaffold + Clerk workspace authentication integration
- [x] Single feedback entry & CSV bulk upload with local PII scrubber
- [x] Batch AI analysis worker with single & bulk retry queue
- [x] Executive analytics dashboard (Recharts + Source performance + Recent feedback)
- [x] AI Business Insights report generator & PDF/CSV export
