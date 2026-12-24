"""The AI career page: what the 2027 market looks like, roles, pay, projects and mistakes. Written to ai-career.json.

Every figure names its source. They are counts and estimates from late 2026, not forecasts. When you update a number,
update `updated` and check the source again."""


def SRC(id, title, url, note):
    return {"id": id, "title": title, "url": url, "note": note}


CAREER = {
    "updated": "24 December 2026",
    "caveat": "Nobody has a reliable forecast for 2027. This page uses what employers posted and paid in late 2026, which is the best guide "
              "to what they will ask for next. Most of these counts come from recruiting and training companies, so read them as directions, not facts.",
    "headlines": [
        {"value": "63%", "label": "of US AI engineering ads ask for Python, the most common skill", "src": "axial"},
        {"value": "43%", "label": "ask for observability. Only 17% name LangChain", "src": "axial"},
        {"value": "+59.5%", "label": "growth in AI engineering job posts in India in a year (LinkedIn)", "src": "linkedin"},
        {"value": "2 years", "label": "median experience asked for in junior roles. Your backend years help here", "src": "axial"},
    ],
    "skills": [
        {"name": "Python", "pct": 63.2, "week": "1"}, {"name": "Foundation models / LLMs", "pct": 59.4, "week": "1, 6"},
        {"name": "Cloud", "pct": 55.8, "week": "5"}, {"name": "Observability", "pct": 42.9, "week": "5"},
        {"name": "Generative AI", "pct": 37.9, "week": "1"}, {"name": "RAG", "pct": 34.3, "week": "2"},
        {"name": "CI/CD", "pct": 33.9, "week": "3, 5"}, {"name": "Agentic AI", "pct": 27.3, "week": "4"},
        {"name": "PyTorch", "pct": 17.9, "week": "6"}, {"name": "LangChain", "pct": 16.8, "week": "4"},
    ],
    "skillsNote": "Share of 88,303 US postings that mention each skill (Axial Search, updated 23 December 2026). Two smaller counts put agents and evals much "
                  "higher: 61% and 41% of 3,835 postings at InterviewStack, and 39% and 23% of 315 ads at Square1. Few candidates can show evals, so that's where you stand out.",
    "premiums": [
        "Senior and staff ads that mention **evals** paid about $18,700 more than those that don't; **TypeScript** about $16,900 more. Ads built around "
        "**prompt engineering** paid about $12,200 less. The authors warn that this shows which jobs pay well, not what a skill is worth (InterviewStack).",
        "PwC's 2026 barometer puts the average wage premium for AI skills at 62% across jobs worldwide. We could only read summaries of that report.",
        "In India, moving from an IT services company to a product company or capability centre is described as a 60 to 100% jump at 3 to 4 years (recruiter estimates).",
    ],
    "payIndia": {
        "title": "India, mid level (about 3 to 6 years), lakh a year",
        "bands": [
            {"name": "IT services", "low": 12, "high": 20}, {"name": "GenAI / LLM engineer, all employers", "low": 18, "high": 35},
            {"name": "Indian product company", "low": 20, "high": 35}, {"name": "Global capability centre", "low": 22, "high": 40},
            {"name": "Global tech company", "low": 30, "high": 55}],
        "note": "Taggd's 2026 estimates. For 0 to 3 years, sources disagree: 6 to 10 lakh at the start (Taggd, Scaler), and 12 to 25 lakh for applied AI roles at product "
                "companies with 1 to 3 years (HireKit). Your target of about 15 lakh is inside that second range.",
        "src": "taggd"},
    "payUs": {
        "title": "United States, posted salary, thousand dollars a year",
        "bands": [{"name": "Junior", "low": 142, "high": 142}, {"name": "Mid", "low": 169, "high": 169}, {"name": "Senior", "low": 170, "high": 170},
                  {"name": "Principal", "low": 225, "high": 225}],
        "note": "Medians from 65,457 US postings with pay (Axial Search). The middle half of all roles is 145 to 214. About 1 role in 14 is fully remote (hackajob), "
                "and many of those require you to live in the US.",
        "src": "axial-pay"},
    "roles": [
        {"title": "AI backend engineer", "fit": "Best match", "what": "Puts models into real products: APIs, retrieval, permissions, queues, monitoring.",
         "pay": "India: usually inside the GenAI band above, 18 to 35 lakh at mid level", "needs": ["Python and one backend stack", "RAG", "Evals", "Cloud and observability"],
         "you": "Your Java, Spring and SQL experience is most of this job."},
        {"title": "AI / LLM engineer", "fit": "Main target", "what": "Owns an AI feature from the first prompt to live quality.",
         "pay": "India: 18 to 35 lakh mid, 35 to 60 senior. US median about $175K", "needs": ["LLM APIs and context", "RAG and agents", "Evals", "Python"],
         "you": "Two measured projects matter more than a title."},
        {"title": "Agent engineer", "fit": "Growing fast", "what": "Builds systems that use tools and take actions safely.",
         "pay": "India: 15 to 55 lakh, about 19 on average at 1 to 3 years", "needs": ["Tool and MCP design", "State and recovery", "Agent evals", "Security"],
         "you": "Transactions, idempotency and retries are already familiar to you."},
        {"title": "Forward deployed engineer", "fit": "If you like customers", "what": "Builds AI systems inside a customer's company, on their data.",
         "pay": "India: 18 to 90+ lakh. US median total about $225K", "needs": ["Fast full-stack building", "Clear communication", "Judgement about scope", "Travel, often"],
         "you": "Client-facing years at a service company count here."},
        {"title": "AI evals / quality engineer", "fit": "Few candidates", "what": "Defines what 'good' means and builds the tests that decide releases.",
         "pay": "India: 10 to 40 lakh", "needs": ["Error analysis", "Statistics basics", "LLM judges", "Test infrastructure"], "you": "Week 3 of the sprint is this job in miniature."},
        {"title": "LLMOps / AI platform engineer", "fit": "Infrastructure path", "what": "Runs models and pipelines: serving, cost, reliability.",
         "pay": "India: 8 to 40 lakh. US median for MLOps about $175K", "needs": ["Kubernetes and cloud", "Model serving", "Monitoring", "Cost control"],
         "you": "A good second step if you enjoy operations."},
    ],
    "rolesNote": "India ranges are Teksands and Taggd estimates. US figures are from hackajob (3,086 roles) and AI Engineer Insights.",
    "projects": [
        {"id": "s2-retrieval", "title": "1. Cited answers over documents you know", "weeks": "Weeks 2, 3 and 5",
         "pitch": "Pick documents you can judge yourself, such as insurance policies, tax rules or your domain at work (public versions only).",
         "accept": ["Hybrid search with reranking, and a citation for every claim", "At least 100 labelled questions, 20 of them unanswerable", "Recall@5 and correct-answer rate, before and after each change",
                    "Two users with different permissions, and a test that proves the separation", "Deployed, traced, with cost and p95 latency in the README"],
         "resume": "Raised correct answers from __% to __% on __ labelled questions by adding ____; p95 latency __ s at $__ per question."},
        {"id": "s4-agents", "title": "2. An agent that acts, in front of a Spring Boot service", "weeks": "Weeks 4 and 5",
         "pitch": "This is the one most Python-only candidates can't build. Expose a small Java service through MCP and let an agent use it safely.",
         "accept": ["An MCP server in Spring Boot with three or four task-shaped tools", "Reads run freely; writes wait for approval and use an idempotency key", "Survives being killed halfway and resumes",
                    "Ten tasks run three times each, graded on the final state", "One prompt injection attack, with the defence and the test"],
         "resume": "Built an agent over a Spring Boot service through MCP with approval on writes; __ of 10 tasks passed all three runs, and __ injection attempts led to no unauthorised action."},
        {"id": "s6-depth", "title": "3. A measured comparison", "weeks": "Week 6",
         "pitch": "Take one narrow task from project 1 and answer a question that managers ask: do we need the expensive model?",
         "accept": ["Three options on the same held-out cases: large model, small model, and a small open model (tuned if you have a GPU)", "Quality with confidence intervals, cost per 1,000 tasks, latency",
                    "A table of the cases where they disagree", "A one-page recommendation with a clear decision"],
         "resume": "Compared three models on __ held-out cases; showed that ____ matched the large model within __ points at __% of the cost."},
    ],
    "mistakes": [
        {"title": "Collecting courses", "why": "Finishing videos feels like progress and leaves nothing to show.", "instead": "Build in week 1. Watch only what the current task needs."},
        {"title": "Many shallow projects", "why": "Five wrappers around one API look like one project.", "instead": "Two or three finished ones, each with numbers."},
        {"title": "No evals", "why": "It's the most common reason people fail, and 'it looked good' ends the conversation.", "instead": "Thirty test cases before you tune anything."},
        {"title": "Learning frameworks first", "why": "Frameworks change, and interviewers ask what they hide.", "instead": "Write the loop and the retriever by hand once. Then use the library."},
        {"title": "Agents for everything", "why": "More cost, more ways to fail, and a known interview trap.", "instead": "A workflow until the evals show that you need more."},
        {"title": "Starting with maths and training models", "why": "It takes months, and most application roles rarely use it.", "instead": "Applications first, model depth in week 6."},
        {"title": "Throwing away your backend experience", "why": "It's what AI teams are short of.", "instead": "Lead with 'backend engineer who ships AI features'."},
        {"title": "Certificates instead of proof", "why": "They show attendance.", "instead": "A live link, a results table and a failure table."},
        {"title": "Numbers you can't defend", "why": "'How did you measure that?' is always the next question.", "instead": "Only figures you measured, with the sample size."},
        {"title": "Skipping DSA completely", "why": "Many AI loops still have a coding round.", "instead": "Three must-dos a week, in Python."},
        {"title": "Letting AI write what you can't explain", "why": "Live follow-ups expose it in a minute.", "instead": "Use it, then explain every line aloud and change it by hand."},
        {"title": "Applying only when ready", "why": "Pipelines take weeks to fill.", "instead": "Start in week 5, with companies you like but don't love."},
    ],
    "jobs": [
        {"title": "AI Backend Engineer, LLM agents and FastAPI", "company": "Basecraft", "city": "Mumbai", "posted": "1 Dec 2026", "url": "https://to.indeed.com/aajptdpvz9c7"},
        {"title": "AI Backend Engineer", "company": "CareerNinja", "city": "Mumbai", "posted": "18 Dec 2026", "url": "https://to.indeed.com/aav24dgdv74l"},
        {"title": "AI Engineer, GenAI and agentic", "company": "commversion", "city": "Mumbai", "posted": "16 Dec 2026", "url": "https://to.indeed.com/aaqqpjst8w2g"},
        {"title": "AI Backend Engineer, GenAI and Python", "company": "ClanX", "city": "Mumbai", "posted": "16 Nov 2026", "url": "https://to.indeed.com/aa6csbbjvd9n"},
        {"title": "AI Native Engineer", "company": "Standard Chartered", "city": "Bengaluru", "posted": "3 Dec 2026", "url": "https://to.indeed.com/aafwx49hrk2x"},
        {"title": "GenAI / Agentic AI engineer", "company": "Hitachi Energy", "city": "Bengaluru", "posted": "27 Nov 2026", "url": "https://to.indeed.com/aacsb4dvnw4r"},
        {"title": "Agentic AI Developer", "company": "CAI", "city": "Bengaluru", "posted": "27 Nov 2026", "url": "https://to.indeed.com/aanb28fjgs8d"},
        {"title": "GenAI Engineer", "company": "Persistent", "city": "Bengaluru", "posted": "20 Nov 2026", "url": "https://to.indeed.com/aakfkxrmhx8r"},
        {"title": "Forward Deployed Engineer, GenAI", "company": "YouTube", "city": "Bengaluru", "posted": "13 Nov 2026", "url": "https://to.indeed.com/aasc9gswhzdv"},
        {"title": "Applied AI Engineer", "company": "Apple", "city": "Bengaluru", "posted": "4 Nov 2026", "url": "https://to.indeed.com/aath4v2ktkg9"},
    ],
    "jobsNote": "Seen on Indeed on 24 December 2026, as examples of real titles. None listed a salary, and ads close quickly. Search for these titles rather than relying on the links.",
    "sources": [
        SRC("axial", "Axial Search: AI engineering careers", "https://axialsearch.com/insights/ai-engineering-careers", "88,303 US postings, updated 23 Dec 2026"),
        SRC("axial-pay", "Axial Search: AI engineering salaries", "https://axialsearch.com/insights/ai-engineering-salaries", "65,457 US postings with pay"),
        SRC("istack", "InterviewStack: how AI engineering changed in 2026", "https://interviewstack.io/blog/how-ai-is-changing-ai-engineer-2026", "3,835 postings, Nov 2026"),
        SRC("istack-pay", "InterviewStack: skills companies want", "https://interviewstack.io/blog/ai-engineer-skills-companies-want-2026", "Pay differences by skill"),
        SRC("square1", "Square1: what AI job ads ask for", "https://www.square1ai.com/research/what-ai-job-ads-ask-for-2026", "315 ads; the author sells training"),
        SRC("hackajob", "hackajob: US AI and ML jobs report 2027", "https://hackajob.com/talent/reports/us-ai-machine-learning-jobs-2027", "3,086 US roles in 2026"),
        SRC("linkedin", "LinkedIn figures via Telangana Today", "https://telanganatoday.com/ai-engineering-jobs-in-india-surge-59-5-pc-outpacing-us-and-europe-linkedin-report", "April 2026"),
        SRC("taggd", "Taggd: AI engineer salary in India", "https://taggd.in/blogs/ai-engineer-salary/", "Recruiter estimates"),
        SRC("scaler", "Scaler: agentic AI engineer salary and market", "https://www.scaler.com/topics/agentic-ai/agentic-ai-engineer-salary-job-market/", "Training company estimates"),
        SRC("hirekit", "HireKit: AI engineer jobs in India", "https://hirekit.in/blog/ai-engineer-jobs-india", "Product-company ranges"),
        SRC("teksands", "Teksands: hiring GenAI and agent engineers in India", "https://teksands.ai/blogs/genai-ai-agent-engineer-hiring-india-2026", "Ranges by role"),
        SRC("fde", "AI Engineer Insights: forward deployed AI engineer", "https://aiengineerinsights.com/blog/forward-deployed-ai-engineer/", "US total pay"),
    ],
}
