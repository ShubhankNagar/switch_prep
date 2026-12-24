# SwitchPrep 🚀

**Service company → product company in 60 days, at the senior bar companies hire for in 2027.** One website with
everything needed to prepare, a daily routine that keeps you consistent, and a tracker that shows exactly where you are.
A second track turns the same developer into an interview-ready **AI engineer in 8 weeks**. Pick a track on the dashboard
and switch any time; progress is shared.
The plan is selective on purpose: it schedules what most product companies actually ask and leaves the rest optional.

Built with **Angular 20** + **Spring Boot 3.5 (Java 21)** + **MySQL/H2**.

## What's inside

| Section | Contents |
|---|---|
| 🚀 **8-week AI Sprint** | 56 days, about 122 hours (or 4 weeks at double pace): 32 short lessons with interactive widgets, labs, interview questions, one build a week and a gate before moving on. A tick here also ticks the lesson, lab or question itself. |
| 🐍 **Python Labs** | 14 AI interview coding tasks (retries, chunking, rank fusion, eval statistics, agent loop, attention, KV cache) with tests that run in the browser, hints, a solution and the likely follow-up question. |
| 📈 **AI Jobs in 2027** | What employers ask for and pay, with sources: skills in job ads, six job types, salary ranges for India and the US, three portfolio projects and twelve common mistakes. |
| 🔥 **Daily Routine** | Habit tracker built for prep: most habits tick themselves from your progress (2 problems, 1 topic, 10 recall cards, 1 trap), plus study minutes (focus timer), applications and a one-line learning journal. Streaks, 12-week consistency heatmap, 7-day table, customisable habits. |
| 🎯 **High-Yield Focus** | The short version of the whole site: Tier 1 "must master" (must-do problems, most-asked stack questions, design essentials, top traps, core rounds) and Tier 2 "should know", plus a separate AI engineer list. |
| 🗓️ **60-Day Plan** | Selective day-by-day tasks within a daily time budget (DSA, core, design, one trap a day, interview-round playbooks, career, mocks, revision), each linking to the material. Dashboard shows today's tasks and what you're behind on. |
| 🪤 **Common Traps** | Questions most candidates get wrong (Java, concurrency, Spring, JPA, SQL, DSA, design, distributed systems, APIs, Angular/JS, OS/networking, behavioral, AI engineering). Commit to an answer first, then see the common wrong answer, why people fall for it, the correct answer and the interview tip. Trap of the day on the dashboard. |
| 🧭 **Interview Rounds** | How 2026-27 loops actually work: online assessment, AI-off live coding, AI-assisted coding, practical coding, machine coding, concurrency, code review, production debugging, senior system design, resume and project deep dives, behavioral, HR, plus four **AI engineer rounds** (Python coding, LLM depth, AI system design, take-home). Format, rubric, playbook, a worked walkthrough and the common failures for each. |
| 🧩 **DSA** | ~170 curated problems in 17 patterns (NeetCode 150 / Blind 75 / Striver SDE sheet classics) with pattern templates, approach, Java solution, complexity, company tags, must-do flags and filters. |
| 🏗️ **System Design** | HLD concepts (caching, sharding, Kafka, rate limiting, CAP...), 15 HLD case studies (URL shortener, WhatsApp, Uber, BookMyShow, UPI...), LLD fundamentals (SOLID, design patterns), machine-coding problems with full Java code, and **Senior Design (2027)**: failure handling, idempotency, multi-region, SLOs, cost, RAG system design, payments reliability, job scheduler, flash sales, webhooks and more. |
| 📚 **Core Subjects** | Notes + interview Q&A for Core Java, Spring Boot, Microservices, SQL/MySQL, Angular, JS/TS, OS, CN, DBMS, OOP, Behavioral/HR, plus the **senior 2027 subjects**: production debugging, performance, practical concurrency, testing & code review, cloud & DevOps, security, AI-assisted engineering, senior leadership, and **AI Engineer Interview** (69 questions with a strong opening line, the trap and the follow-up). Flashcard mode, "frequently asked, not yet known" filter. |
| 🎯 **Final Round (14 days)** | Questions reported from real interviews/OAs at Amazon, Microsoft, Google, Flipkart, Walmart, PhonePe, Atlassian, Uber, Goldman Sachs and more: 280 MCQs (timed exam mode), 56 coding problems with hints and solutions, 84 verbal questions. |
| 🤖 **AI Engineer Course** | The 8 sprint modules, plus an optional full course of 14 modules from Python for Java devs → ML → deep learning → transformers → LLM APIs → RAG → agents/MCP → fine-tuning → evals/LLMOps → Spring AI → AI system design. Lessons, exercises, quizzes, projects. |
| ★ **Revision list** | Everything you starred or wrote notes on. |
| 💼 **Job Switch Guide** | Resume, where to apply, referrals, interview process by company, project story, salary negotiation. |

Progress tracking: done/revise flags and personal notes on every item, quiz scores, daily routine and streaks,
activity heatmap, export/import (includes the routine), optional account sync with Google sign-in. Works offline once opened
and installs as an app.

## Run it

### Option A: frontend only (no backend, progress in your browser)
```bash
cd frontend
npm install
npx ng serve        # open http://localhost:4200
```

### Option B: full stack (accounts + progress saved in the database)
```bash
# terminal 1: API on :8080 (H2 file database, no setup needed)
cd backend
mvn spring-boot:run

# terminal 2: UI on :4200 (proxies /api to :8080)
cd frontend
npm install
npx ng serve
```
Then open **Account & Data** in the app and create an account.

To use **MySQL** instead of H2:
```bash
docker compose up -d                                  # or use your own MySQL 8
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=mysql  # DB_URL / DB_USERNAME / DB_PASSWORD env vars override defaults
```

### Option C: one jar / one Docker image
```bash
./scripts/build-all.sh && java -jar backend/target/switchprep-api-1.0.0.jar   # http://localhost:8080
# or
docker build -t switchprep . && docker run -p 8080:8080 switchprep
```

**Live:** <https://shubhanknagar.github.io/switch_prep/> (sign in with Google to sync across devices).

See [docs/PRODUCTION_PLAN.md](docs/PRODUCTION_PLAN.md) to put it live for free (GitHub Pages + Render + TiDB Cloud,
Google sign-in), and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for all hosting options and settings.

## Documentation
- [CLAUDE.md](CLAUDE.md) – conventions for working on the repo (for humans and AI assistants)
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) – how the app is structured
- [docs/CONTENT.md](docs/CONTENT.md) – content JSON schemas and how to add content
- [docs/API.md](docs/API.md) – REST API reference
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) – hosting options and settings
- [docs/PRODUCTION_PLAN.md](docs/PRODUCTION_PLAN.md) – step-by-step free public deployment
- [docs/AI_CONTEXT.md](docs/AI_CONTEXT.md) – one-file project map for AI assistants

## Content sources
Content is written originally for this project, informed by public resources that are credited inside each topic
(LeetCode, NeetCode, Striver's SDE sheet, system-design-primer, ByteByteGo, Hello Interview, Baeldung, official
Spring/Angular/Java docs, GeeksforGeeks and LeetCode Discuss interview experiences, DeepLearning.AI, fast.ai,
Hugging Face, Karpathy's Zero to Hero, Spring AI docs, and others). Problem statements are paraphrased; each DSA
problem links to its LeetCode page for practice. Company tags reflect commonly reported interview experiences and
aren't guaranteed.
