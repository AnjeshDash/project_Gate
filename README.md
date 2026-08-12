# GATE 2027 Mock Test Simulator

A production-quality, full-stack GATE CSE mock test platform built with Next.js 16, TypeScript, Tailwind CSS, PostgreSQL, and Prisma.

---

## Features

- **3 Test Modes** — Exam (timed), Practice (instant feedback), Revision
- **Question Types** — MCQ, MSQ, NAT (with range support)
- **Scientific Calculator** — built-in, keyboard-friendly, with history
- **KaTeX Math Rendering** — inline `$...$` and display `$$...$$` LaTeX
- **GATE-style Scoring** — configurable, server-side, never client-trusted
- **Question Palette** — colour-coded (not visited / answered / marked / answered+marked)
- **Auto-submit on timeout**
- **Results & Analytics** — question-wise breakdown, subject performance charts
- **Question Bank** — search, filter, bookmark, wrong-answer view
- **Admin Panel** — full CRUD for subjects, topics, tests, questions
- **JSON Import/Export** — bulk question import with subject/topic mapping
- **Dark theme** — clean, distraction-free exam UI

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4 |
| Database | PostgreSQL |
| ORM | Prisma 7 |
| Auth | NextAuth v4 (credentials) |
| Math | KaTeX |
| Validation | Zod v4 |

---

## Project Structure

```
gate2027/
├── app/
│   ├── (auth)/login/          # Login page
│   ├── (auth)/register/       # Register page
│   ├── dashboard/             # User dashboard
│   ├── subjects/              # Subject & topic browsing
│   ├── test/[id]/             # Test-taking engine
│   ├── results/[id]/          # Result analysis
│   ├── question-bank/         # Search & bookmark questions
│   ├── analytics/             # Performance analytics
│   ├── admin/                 # Admin panel
│   │   ├── subjects/
│   │   ├── topics/
│   │   ├── tests/
│   │   └── questions/
│   └── api/                   # REST API routes
├── components/
│   ├── calculator/            # Scientific calculator
│   ├── question/              # KaTeX question renderer
│   ├── test/                  # Test engine UI
│   ├── admin/                 # Question editor
│   ├── dashboard/             # Navbar
│   └── ui/                    # Button, Input, Modal, Badge…
├── lib/
│   ├── auth/                  # NextAuth config + session helpers
│   ├── db/                    # Prisma queries (subjects, tests, questions, attempts)
│   ├── scoring/               # Scoring engine (independent, testable)
│   └── validation/            # Zod schemas
├── prisma/
│   └── schema.prisma          # Full DB schema
└── types/
    └── index.ts               # Shared TypeScript types
```

---

## Setup Instructions

### 1. Prerequisites

- Node.js 18+
- PostgreSQL 14+ (local or hosted — Neon, Supabase, Railway, etc.)

### 2. Clone & install

```bash
git clone <your-repo>
cd gate2027
npm install
```

### 3. Environment variables

Create `.env` in the root:

```env
# PostgreSQL connection string
DATABASE_URL="postgresql://user:password@localhost:5432/gate2027"

# NextAuth — generate a strong secret: openssl rand -base64 32
NEXTAUTH_SECRET="your-secret-here"
NEXTAUTH_URL="http://localhost:3000"
```

### 4. Database setup

```bash
# Push schema to your database
npx prisma db push

# (Optional) Open Prisma Studio to inspect data
npx prisma studio
```

### 5. Seed demo data

```bash
# Create admin + demo user, seed 13 GATE CSE subjects with topics
npx ts-node --skip-project prisma/seed.ts
# OR run the seed API endpoint after starting the server:
# POST http://localhost:3000/api/seed  (remove in production)
```

### 6. Run development server

```bash
npm run dev
# Open http://localhost:3000
```

### 7. Demo credentials

| Role | Email | Password |
|------|-------|---------|
| Admin | admin@gate2027.com | admin123456 |
| User | user@gate2027.com | user123456 |

---

## Seeding Subjects & Questions

### Via Admin Panel (UI)

1. Login as admin → Admin → Subjects → Add Subject  
2. Admin → Topics → Add Topic  
3. Admin → Questions → New Question  

### Via JSON Import

Admin → Questions → Import JSON

Example format:
```json
[
  {
    "type": "MCQ",
    "question": "What is the time complexity of binary search?",
    "options": ["O(n)", "O(log n)", "O(n log n)", "O(1)"],
    "answer": 1,
    "marks": 1,
    "negativeMarks": 0.333333,
    "explanation": "Binary search divides the array in half each step.",
    "difficulty": "EASY",
    "tags": ["searching", "complexity"]
  },
  {
    "type": "NAT",
    "question": "How many edges does a complete graph $K_5$ have?",
    "natAnswer": { "exact": 10 },
    "marks": 2,
    "negativeMarks": 0,
    "explanation": "$K_n$ has $\\frac{n(n-1)}{2}$ edges."
  }
]
```

---

## Using KaTeX (Math)

In any question, explanation, or option field:

- **Inline math**: `$x^2 + y^2 = r^2$`
- **Display math**: `$$\int_0^\infty e^{-x^2} dx = \frac{\sqrt{\pi}}{2}$$`
- **Code block**: wrap in triple backticks
- **Bold**: `**text**`

---

## Deploying to Vercel

1. Push to GitHub
2. Import project on vercel.com
3. Set environment variables:
   - `DATABASE_URL` (use Neon or Supabase for serverless-compatible Postgres)
   - `NEXTAUTH_SECRET`
   - `NEXTAUTH_URL` (your Vercel domain, e.g. `https://gate2027.vercel.app`)
4. Deploy

> **Tip**: Use `DATABASE_URL` with `?pgbouncer=true&connect_timeout=15` for Neon/Supabase connection pooling.

---

## GATE Scoring Logic

Located in `lib/scoring/engine.ts` — completely independent from UI.

| Question | Correct | Wrong |
|----------|---------|-------|
| MCQ 1M | +1 | −1/3 |
| MCQ 2M | +2 | −2/3 |
| MSQ | +marks | 0 |
| NAT | +marks | 0 |

Final score is always computed **server-side** on submission. Client answers are never trusted.

---

## Scientific Calculator

- Toggle with the calculator icon in the test header, or press no shortcut (click only to avoid conflicts)
- Keyboard support: digits, operators, Enter, Backspace, Escape
- Modes: Basic / Scientific
- DEG / RAD toggle
- Memory: MC, MR, MS, M+, M−
- Functions: sin, cos, tan, asin, acos, atan, ln, log, √, ∛, x², x³, 1/x, |x|, eˣ, π, e, n!, xʸ, +/−
- History: last 10 calculations, click to recall
