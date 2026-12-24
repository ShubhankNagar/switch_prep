"""Sprint week 7 lessons: AI system design and turning projects into interview material."""
from ai3_common import L, Q, R

LESSONS = []

LESSONS.append(L(
    "s7-design", "The AI system design round", 35,
    idea="It is a system design round plus one extra question: how will you know it works?",
    content=r"""
Use the same seven steps every time. In 45 minutes, spend about this long on each.

1. **Clarify (5 min).** Who uses it, for what, how often? What happens when it is wrong? What data exists and who may see it? Agree on *one* success number.
2. **Start simple (3 min).** Say the simplest version that could work, even "search plus one prompt". It shows judgement and gives you a baseline to improve on.
3. **Data and retrieval (8 min).** Sources, parsing, freshness, chunking, permissions, index size.
4. **Model and control flow (8 min).** One call, a fixed workflow or an agent, and why. Which model for which step. What is structured.
5. **Evals (8 min).** The golden set, the graders, the release gate, live monitoring. *Most candidates forget this or give it one sentence. Bring it up before you are asked.*
6. **Failure and safety (7 min).** Wrong answers, injection, provider outage, human handover.
7. **Numbers (6 min).** Requests per second, tokens, cost per day, latency budget, storage.

**The numbers worth having ready**

| Quantity | Rule of thumb |
|---|---|
| Tokens | about 4 English characters, or ¾ of a word |
| Vector storage | count × dimensions × 4 bytes; 1M × 1,024 ≈ 4 GB |
| 100k requests a day | about 1.2 a second on average; plan for 5 to 10 times that at peak |
| First token | aim under 1 second for chat |
| Reranking 50 passages | roughly 50 to 300 ms |
| Output price | about 5 times input |

**What gets you a strong yes:** you state a trade-off and choose. "I'd use one Postgres with a tenant filter. Separate indexes isolate better, but at 200 small tenants the running cost isn't worth it. I'd move the two largest customers out first."

What gets you a no: listing tools, starting with "multi-agent", and never mentioning cost, permissions or how you would measure quality.
""",
    exercise="Take 'design an assistant that answers questions from our internal documents'. Set a 45-minute timer, talk aloud and draw. Then compare with the next lesson and mark each step you missed.",
    trap=("Drawing the architecture before agreeing on what 'good' means.",
          "Spend the first five minutes on users, the cost of a mistake, and one success number. Every later choice then has a reason."),
    say="Before I draw anything: what does a wrong answer cost you, and which one number would tell us this is working?",
    deeper="m14-ai-system-design-career/m14-ai-design-questions",
    resources=[
        R("Hello Interview: System Design in a Hurry", "https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction", "article",
          "Read it if classic system design is rusty."),
        R("Chip Huyen: AI Engineering, companion repo", "https://github.com/chiphuyen/aie-book", "book",
          "Chapter summaries are free. The book is the best single purchase for this round."),
    ],
    quiz=[
        Q("The interviewer says 'design a customer support agent'. What is your best first sentence?",
          ["I'd use LangGraph with five agents.", "What share of tickets should it close alone, and what does a wrong answer cost?",
           "I'd fine-tune a model on past tickets.", "Let me draw the vector database."], 1,
          "It shows you design for an outcome. It also gives you the number that decides autonomy, approvals and evals."),
        Q("Which part do candidates most often leave out of AI design rounds?",
          ["The model name", "How quality will be measured before and after launch", "The programming language", "The logo"], 1,
          "Published interview guides agree on this one. Raise it yourself and give it real time."),
    ],
))

LESSONS.append(L(
    "s7-ragdesign", "Worked example: Q&A over internal documents", 35,
    idea="The most common AI design question, answered the way a strong candidate would.",
    content=r"""
**Prompt:** "20,000 employees want to ask questions about our internal documents."

**Clarify.** HR, IT and policy documents, about 500,000 of them, in Confluence and SharePoint. Permissions differ by team. A wrong policy answer can cause real harm, so *no answer beats a wrong one*. Success: 70% of questions resolved without a ticket, with at least 95% of claims supported by a source.

**Simplest version.** Search box, top passages, one prompt with citations. Everything below improves on that.

**Ingestion.** Change events from each source go to a queue. Workers parse, chunk by heading to about 400 tokens, add title and section, embed and store. Keep `doc_id`, version and allowed groups on each chunk. Deletions must propagate too, and people forget that one.

**Size.** 500,000 documents × 10 chunks = 5 million vectors. At 1,024 dimensions × 4 bytes that is about 20 GB, or 10 GB in half precision. One well-sized Postgres with pgvector can hold it.

**Query path.** Identify the user, load their groups, rewrite the question using chat history, run BM25 and vector search *with the permission filter inside the query*, fuse, rerank 50 down to 6, then generate with citations. Check in code that each cited passage exists. If the best rerank score is below a threshold, say "I couldn't find this" and link to the owning team.

**Load and cost.** 20,000 people × 5 questions = 100,000 a day. Over 8 working hours that is 3.5 a second, so plan for about 20 at peak. At 4,000 tokens in and 300 out on a mid-priced model ($2 in, $10 out per million), one question costs about $0.011, or $1,100 a day. Caching the shared instructions and routing easy lookups to a small model should cut that substantially. Measure before promising a figure.

**Evals.** 200 real questions labelled with the right passage, plus 40 with no answer. Gate on recall@50, supported claims and correct refusals. Add permission tests: user A must never receive a passage only B may see. That set must pass 100%.

**Failure.** Provider down: return the search results alone. Stale document: show its date. Injected text in a wiki page: the bot has no tools that write or send, so there is little to exploit.

**Trade-off to volunteer.** "I filter permissions before the search. Very selective filters can hurt approximate search, so I'd test recall for users with narrow access and use exact search for them if needed."
""",
    exercise="Change one fact and redo the design aloud in 15 minutes: it is now for 200 external customers, each with their own private documents. What changes in storage, permissions, evals and cost?",
    trap=("Giving permissions one line at the end.",
          "In a company this is the hardest requirement. It affects ingestion, the index, the query, caching and evals. Bring it in at step one."),
    say="No answer beats a wrong one here, so I would design the refusal path and its eval first.",
    deeper="m14-ai-system-design-career/m14-design-rag-at-scale",
    resources=[
        R("Contextual retrieval", "https://www.anthropic.com/engineering/contextual-retrieval", "article", "Reread it and quote the numbers."),
        R("pgvector: filtering and iterative scans", "https://github.com/pgvector/pgvector", "docs", "The filtering section covers the trade-off above."),
    ],
    quiz=[
        Q("A cached answer for user A is shown to user B, who asked the same question. What did the design miss?",
          ["Nothing, caching saves money", "The cache key must include what the user is allowed to see", "The cache should be bigger", "B should rephrase"], 1,
          "The answer was built from documents A may read. Permissions must be part of every cache key."),
        Q("Roughly how much raw storage do 5 million 1,024-dimension float32 vectors need?",
          ["200 MB", "2 GB", "20 GB", "2 TB"], 2,
          "5,000,000 × 1,024 × 4 bytes is about 20.5 GB, before the index overhead."),
    ],
))

LESSONS.append(L(
    "s7-agentdesign", "Worked example: an agent that takes actions", 30,
    idea="When a system can act, design for the wrong action first.",
    content=r"""
**Prompt:** "Design an agent that handles refund requests for our online shop."

**Clarify.** 10,000 requests a month, average refund ₹1,800, written policy of six pages. What does a mistake cost? A wrong refund loses money, and a wrong refusal loses a customer. Goal: 60% handled with no person, and error on approved refunds under 1%.

**Workflow or agent?** The steps are known: identify the customer, fetch the order, check the policy, decide, act, tell the customer. So this is a **workflow with a model inside two steps**: understanding the request, and judging it against the policy. Saying "this doesn't need an agent" is often the strongest moment of the interview.

**The decision, in layers**

1. Hard rules in code: order exists, belongs to this customer, is within 30 days, and hasn't been refunded before.
2. The model reads the message and the policy and returns a schema: `decision`, `policy_clause`, `evidence`, `confidence_reason`.
3. Code checks that the clause exists and that the quoted evidence is in the message.
4. Amount up to ₹2,000 and every check passes: refund automatically. Anything else: a person gets a ready-made summary.

**Safety.** The refund service takes an idempotency key of `order_id + reason`, so a retry can't pay twice. It enforces daily limits itself and never trusts the model. The customer's message is untrusted text, so "my manager already approved this" changes nothing, because approval lives in the database.

**Evals.** 300 past cases with the decision a person made. Report wrong approvals and wrong refusals *separately*, since they cost different amounts. Then **shadow mode** for two weeks: the system decides, people act, and you compare. Next, 5% live. Raise the ₹2,000 limit only when the data allows it.

**Cost.** About three model calls each. Even at ₹4 per case that is ₹40,000 a month against the support hours saved. Report cost per *correctly closed* case.

**Go up the ladder of autonomy one rung at a time:** suggest, act with approval, act within limits, act and report. Say which rung you start on and what evidence moves you up.
""",
    exercise="Do the same for 'an assistant that reviews pull requests'. Say which rung of autonomy it starts on, what a wrong comment costs, and how you'd collect labels without asking anyone to label.",
    trap=("Letting the model decide the amount and call the payment API directly.",
          "Let the model recommend. Let code check rules, limits and duplicates. Then a mistake is a bad suggestion and not a bank transfer."),
    say="I'd run it in shadow mode first. That gives me labelled data and a measured error rate before it touches any money.",
    deeper="m10-agents/m10-guardrails-when-not",
    resources=[
        R("Building effective agents", "https://www.anthropic.com/engineering/building-effective-agents", "article",
          "Reread the appendix on customer support and coding agents."),
        R("Applied LLMs", "https://applied-llms.org/", "article", "The strategy section covers human in the loop well."),
    ],
    quiz=[
        Q("What does shadow mode give you?",
          ["Lower cost", "Real decisions to compare with people, at no risk to customers", "Faster answers", "A smaller model"], 1,
          "The system decides but doesn't act. You learn the error rate on live traffic and collect labels for free."),
        Q("Why report wrong approvals and wrong refusals separately?",
          ["It doubles the metrics", "They cost different amounts, so one combined accuracy hides the risk", "It's required by law", "Judges need it"], 1,
          "One loses money, the other loses customers. The right threshold depends on that balance."),
    ],
))

LESSONS.append(L(
    "s7-story", "Turning projects into proof", 30,
    idea="Two finished projects with measured results beat ten tutorials. The README is part of the product.",
    content=r"""
A hiring manager gives your repository about two minutes. In that time they should find:

1. **One sentence** on who it is for and what it does.
2. **A live link or a 60-second video.**
3. **A results table:** baseline against current, on a named set of cases, with quality, latency and cost.
4. **A failure table:** the top five ways it breaks, how often, and what you did about each. Almost nobody has this, so it stands out.
5. **A diagram and three decisions** with the option you rejected and why.
6. **How to run it** in under three commands.

**Which projects?** Pick problems you know from work, where you can judge if an answer is right. An assistant for a domain you understand beats another "chat with your PDF". The three on the AI career page are built to cover the most asked skills together.

**Resume bullets: result, how, scale.**

- Weak: "Built a RAG chatbot using LangChain and Pinecone."
- Strong: "Raised correct answers from 61% to 88% on 120 labelled questions by adding hybrid search and reranking; p95 latency 2.1 s, $0.008 per question."

Use only numbers you measured. You will be asked how you got them, and an invented figure ends the interview.

**The two-minute story** for "tell me about a project": the problem and who had it (15 seconds), the first version and how it failed (30), what you measured (20), the change that mattered most (30), the result (10), what you would do differently (15). The failure is the interesting part. Don't hide it.

**Also bring your current job.** One AI feature shipped at work, even an internal log summariser, counts for more than a side project. Ask to build one now. Check your company's policy before you send any of its data to a model.
""",
    exercise="Rewrite the README of your best project with the six parts. Send it to one person and ask after two minutes: what does it do, how good is it, and how do I know?",
    trap=("Five half-finished wrappers around the same API.",
          "Finish two. Give each an eval set, a deployed link and a failure table, and archive the rest."),
    say="The first version got 61% right. I read the failures, and half were questions with exact codes, so I added keyword search. That one change gave 14 points.",
    deeper="m14-ai-system-design-career/m14-portfolio-projects",
    resources=[
        R("A field guide to improving AI products", "https://hamel.dev/blog/posts/field-guide/", "article",
          "Copy the way it presents failures and fixes."),
        R("Patterns for building LLM-based systems", "https://eugeneyan.com/writing/llm-patterns/", "article", "A good source of decisions to discuss."),
    ],
    quiz=[
        Q("Which resume bullet is strongest?",
          ["Worked with cutting-edge LLMs and vector databases", "Built 9 AI projects using 12 frameworks",
           "Cut wrong answers from 31% to 12% on 150 labelled tickets by adding reranking", "Passionate about generative AI"], 2,
          "It has a result, a method and a scale. It also invites a question you can answer well."),
        Q("The interviewer asks 'what would you do differently?' Best answer?",
          ["Nothing, it went well", "I'd build the eval set in week one, because I spent two weeks tuning by feel", "I'd use a newer model", "I'd add more agents"], 1,
          "It's specific, it's honest, and it shows you learned the thing that matters most in this field."),
    ],
))
