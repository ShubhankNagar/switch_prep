"""Interview rounds specific to AI engineer loops. Written to rounds-ai.json by ai3_build.py; the site shows them with the
general rounds. Same fields as rounds.json, plus track "ai"."""

GUIDE = {"title": "AI engineer interview questions and rounds (AI Engineer Insights)",
         "url": "https://aiengineerinsights.com/blog/ai-engineer-interview-questions/"}
AWESOME = {"title": "Awesome AI Engineer Interview (community collection)",
           "url": "https://github.com/landthelab123/awesome-ai-engineer-interview"}
CULTURE = {"title": "AI engineer interview questions 2026 (JobsByCulture)",
           "url": "https://jobsbyculture.com/blog/ai-engineer-interview-questions-2026"}
PRACHUB = {"title": "AI engineer questions: RAG, agents, evals, production (PracHub)",
           "url": "https://prachub.com/resources/ai-engineer-interview-questions-2026-rag-agents-evals-and-production-systems"}

ROUNDS = []


def add(**r):
    ROUNDS.append({**r, "track": "ai", "order": 101 + len(ROUNDS)})


add(id="ai-python-coding", title="AI coding round (Python)", icon="🐍",
    summary="Ordinary data-structure problems plus small pieces of the AI stack written from scratch, usually in Python, while you talk.",
    whoRunsIt=["AI product start-ups", "Product companies with AI teams", "AI labs"],
    frequency="Almost every loop", weight="Gate: a weak round usually ends the loop",
    format="""
- **Length:** 45 to 60 minutes, live, in a shared editor. Sometimes you can run code, sometimes not.
- **Content:** one medium DSA problem, or one practical task from the AI stack, or a short one of each.
- **Language:** Python is the safe choice. Ask before you use another one.
- **AI help:** the rules differ. Ask at the start. If it's allowed, they score how you check its output.
""".strip(),
    whatTheyTest=["Working Python without looking up basic syntax", "Edge cases named before anyone asks: empty input, ties, zero vectors, bad settings",
                  "Knowing which failures can be retried", "Clear names and small functions", "Talking while you code"],
    rubric="""
| Signal | Weak | Strong |
|---|---|---|
| Start | Types at once | Repeats the task, gives an example, states the plan |
| Correctness | Only the happy path works | Edge cases handled and tested by hand |
| Python | Java written in Python | `Counter`, `heapq`, comprehensions, clear returns |
| Depth | Can't say why | Explains cost, and what changes at 100× the size |
""".strip(),
    howToAce="""
1. **Do the 14 Python labs here until each takes under 20 minutes.** They cover the tasks that published guides repeat most.
2. **Keep DSA warm in Python.** Three must-do problems a week is enough if you already know the patterns.
3. **Say the edge cases first.** "The overlap can't be as large as the chunk, or this never ends." That one sentence often decides the grade.
4. **Ask what they'd like at the end:** tests, scaling, or cleaning up. It shows that you know the code isn't finished.
""".strip(),
    walkthrough="""
**"Write a function that splits a document into overlapping chunks."**

*Candidate:* "So for 10 words, size 4 and overlap 1, I'd return words 0 to 3, 3 to 6 and 6 to 9. Can the text be empty? I'll return an empty list. If the overlap is equal to or larger than the size, the start never moves, so I'll raise an error."

They write the loop, moving forward by `size - overlap`, and stop once a chunk reaches the end.

*Candidate:* "Let me check 7 words with size 4 and overlap 1: 0 to 3, then 3 to 6. That reaches the end, so I stop. Without this check I'd add a last chunk holding only the overlap."

*Interviewer:* "How would you change this for production?"

*Candidate:* "Count tokens rather than words, split on headings first, keep tables whole, and store the source and access groups with each chunk."
""".strip(),
    commonFailures=["Freezing on Python syntax after years of Java", "An infinite loop when the overlap equals the size", "Retrying every exception, including a 400",
                    "Dividing by zero on an empty vector", "Going silent for ten minutes", "Using an AI assistant without asking"],
    practice=[{"title": "All Python labs", "link": "/labs"}, {"title": "Retry with backoff and jitter", "link": "/labs/retry-backoff"},
              {"title": "Chunk text with overlap", "link": "/labs/chunker"}, {"title": "Build an agent loop", "link": "/labs/agent-loop"},
              {"title": "The Python coding round, lesson", "link": "/ai/s8-interviews/s8-coding"}],
    sources=[GUIDE, AWESOME, PRACHUB])

add(id="ai-depth", title="LLM, RAG and agents depth round", icon="🧠",
    summary="A conversation that keeps asking 'why?' until you reach the edge of what you know. Evals are the topic that separates people most.",
    whoRunsIt=["Almost every team hiring AI engineers"], frequency="Almost every loop", weight="High: sets your level",
    format="""
- **Length:** 45 to 60 minutes, usually with the person you'd work with.
- **Shape:** starts from your project or a scenario, then goes deeper: "why that chunk size?", "how did you know it was better?"
- **Favourite scenario:** the RAG system gives a wrong answer although the document exists. Now what?
- Some companies add 15 minutes on fundamentals: attention, overfitting, precision and recall.
""".strip(),
    whatTheyTest=["Debugging in order, stage by stage", "How you measure quality, and how sure you are of the number", "When not to use an agent, RAG or fine-tuning",
                  "Security thinking: injection and permissions", "Cost and latency arithmetic", "Honesty at the edge of your knowledge"],
    rubric="""
| Signal | Weak | Strong |
|---|---|---|
| Debugging | "I'd try a better model" | Finds the stage that failed before changing anything |
| Evals | "We tested it manually" | Golden set, validated judge, a shipping rule, sample size |
| Trade-offs | Names tools | "I'd use X, it costs Y, I accept that because Z" |
| Limits | Bluffs | "I haven't done that. I'd expect..., and I'd check by..." |
""".strip(),
    howToAce="""
1. **Answer first, then explain.** One sentence with your position, then the reasons.
2. **Bring up measurement yourself.** After any design choice add: "and I'd confirm it with recall@5 on labelled questions".
3. **Have your numbers ready:** cases in your eval set, pass rate before and after, cost per request, p95 latency.
4. **Practise aloud.** Use the mock interview with the AI engineer subject, ten questions, two minutes each.
5. **Know your own project to the third 'why'.** Prepare two alternatives that you rejected.
""".strip(),
    walkthrough="""
**"Your support bot told a customer the wrong refund period. The right document is in the index. Go."**

*Candidate:* "I'd go through the pipeline and stop at the first stage that lost the answer. First the stored chunks: does the sentence exist, with its heading? Then retrieval: is that chunk in the top 50 for this question?"

*Interviewer:* "It's at rank 23. You send 5 to the model."

*Candidate:* "Then the model never saw it, so changing the prompt can't help. It's an ordering problem, and I'd add a reranker over the top 50. But first I want to know how common this is. I'd label about 50 questions and compare recall at 5 and at 50. If there's a big gap, reranking is the right fix."

*Interviewer:* "You add it and the score goes from 78 to 82 on those 50 questions. Ship?"

*Candidate:* "Two more correct out of 50 is well inside the noise. I'd look at which questions flipped, and at latency, since reranking adds perhaps 100 to 200 milliseconds. If nothing broke and the refund questions are fixed, I'd put it on 5% of traffic."
""".strip(),
    commonFailures=["Fixing the wrong layer: changing the prompt when retrieval failed", "Saying 'we improved RAG' with no number", "Proposing agents for a fixed process",
                    "Knowing the API but not what happens underneath", "Resume claims that fall apart at the second question", "Never mentioning permissions"],
    practice=[{"title": "AI engineer question bank", "link": "/core/ai-engineer-interview?view=qa"}, {"title": "Debugging and measuring RAG", "link": "/ai/s2-retrieval/s2-ragqa"},
              {"title": "Is version B really better?", "link": "/labs/is-it-better"}, {"title": "AI traps", "link": "/traps?area=ai-engineering"},
              {"title": "Mock interview", "link": "/mock"}],
    sources=[GUIDE, CULTURE, PRACHUB])

add(id="ai-system-design", title="AI system design round", icon="📐",
    summary="A system design interview with one extra question at the centre: how will you know that it works?",
    whoRunsIt=["Product companies", "Global capability centres", "AI start-ups, for mid level and above"], frequency="Most product companies",
    weight="High: often decides level and pay",
    format="""
- **Length:** 45 to 60 minutes on a whiteboard or shared document.
- **Typical prompts:** Q&A over internal documents with permissions, a support assistant that must not leak data, a meeting-booking agent, a pull request reviewer, LLM features for shop search, a claims processor with a cost limit.
- The prompt is vague on purpose. The first five minutes are yours to define it.
""".strip(),
    whatTheyTest=["Turning a vague wish into one success number", "Starting simple and adding parts for a reason", "Data flow, freshness and permissions",
                  "An evaluation plan before and after launch", "Failure, safety and human handover", "Cost and latency estimates"],
    rubric="""
| Signal | Weak | Strong |
|---|---|---|
| Opening | Draws a vector database | Asks who uses it and what a mistake costs |
| Architecture | Everything at once, multi-agent | Simplest version first, then improvements that respond to a problem |
| Evals | One sentence at the end | Golden set, graders, release gate, live sampling |
| Numbers | None | Requests, tokens, cost a day, storage, latency budget |
| Safety | "Add guardrails" | Permission filter in the query, approval above a limit |
""".strip(),
    howToAce="""
**Use the same seven steps each time:** clarify, simplest version, data and retrieval, model and control flow, evals, failure and safety, numbers.

- Practise two prompts a week with a 45-minute timer, aloud. Record one.
- Prepare five numbers: tokens per word, vector storage, seconds in a day (86,400), output price against input, typical rerank delay.
- For every choice, name what you gave up.
- Reserve time for evals. Say at the start: "I'd like to spend eight minutes on how we'd measure this."
""".strip(),
    walkthrough="""
**"Design a claims assistant. 50,000 claims a day. It may cost ₹2 per claim."**

*Candidate:* "The cost limit decides the design, so let me start there. ₹2 is around two US cents. That covers a few thousand tokens on a small model, but not a large model on every claim. What does a wrong approval cost, compared with a wrong rejection?"

They agree that a wrong approval is about ten times worse.

*Candidate:* "Then I'd use tiers. Rules reject incomplete claims without any model. A small model extracts the fields into a schema, and code checks totals, dates and policy limits. Unclear cases, perhaps 10%, go to a large model. High amounts and disagreements go to a person. Claims can wait an hour, so I'd use batch pricing."

*Candidate, without being asked:* "For evals I'd take 500 past claims with the final human decision, and report wrong approvals and wrong rejections separately. Then two weeks in shadow mode before it decides anything."
""".strip(),
    commonFailures=["No evaluation plan", "Starting with the architecture before the goal", "Multi-agent by default", "No cost or latency numbers",
                    "Permissions left to the end, or missing", "No answer to 'what happens when the provider is down?'"],
    practice=[{"title": "The AI system design round, lesson", "link": "/ai/s7-design/s7-design"}, {"title": "Worked example: Q&A over documents", "link": "/ai/s7-design/s7-ragdesign"},
              {"title": "Worked example: an agent that acts", "link": "/ai/s7-design/s7-agentdesign"},
              {"title": "Failure handling and resilience", "link": "/system-design/senior/failure-handling-resilience"},
              {"title": "Back-of-envelope estimates", "link": "/system-design/concepts/back-of-envelope"}],
    sources=[GUIDE, AWESOME, PRACHUB])

add(id="ai-take-home", title="Take-home or project deep-dive", icon="📦",
    summary="Either a small build with a deadline, or an hour on a project you already have. Both ask the same thing: is it yours, and how do you know it works?",
    whoRunsIt=["Start-ups", "Mid-size product companies", "Remote-first teams"], frequency="Most product companies", weight="High: the best place to stand out",
    format="""
- **Take-home:** 3 to 8 hours of work, often "build a small RAG or agent over this data", followed by a 45-minute review.
- **Deep-dive:** you share your screen, show a project, and they question the decisions.
- Expect to change the code live: "what if the documents were in Hindi?", "add a refusal".
""".strip(),
    whatTheyTest=["A working result inside the time", "Written evals with a failure analysis", "Clear decisions and rejected options", "Readable code and a README that runs",
                  "Whether you can change it on the spot"],
    rubric="""
| Signal | Weak | Strong |
|---|---|---|
| Scope | Many features, half work | One thing that works end to end |
| Evidence | A screenshot | 30 cases, a results table, a list of failures |
| README | Installation only | What, how good, why this way, what next |
| Ownership | "The AI wrote that part" | Explains any line, and changes it live |
""".strip(),
    howToAce="""
**Split the time.** Half on a small working version, a quarter on test cases and fixing the largest failure, a quarter on the README.

1. Write 30 test cases *before* you tune anything. Include five that can't be answered.
2. Build the plainest version and record its score. That's your baseline.
3. Fix the largest group of failures. Record the score again.
4. In the README: one sentence on what it does, the table, the failures that remain, three decisions with the option you rejected, how to run it, and what you'd do with another week.
5. State which AI tools you used and for what. Follow their rules.

If a task looks like more than a day of unpaid work, it's fine to ask for a smaller scope.
""".strip(),
    walkthrough="""
**The review call.** The candidate opens the README and speaks for two minutes.

*Candidate:* "It answers questions about these 200 policy documents and cites the clause. The baseline got 17 of 30 right. Eight of the 13 failures were questions with a clause number, which embeddings handle badly, so I added keyword search and reached 24 of 30. The six that still fail are listed here. Four of them need two documents at once."

*Interviewer:* "Why did you not use an agent?"

*Candidate:* "The steps never change: search, rank, answer. An agent would add cost and one more thing to test. For the four that need two documents, I'd try splitting the question first."

*Interviewer:* "Make it refuse when it isn't sure."

The candidate adds a threshold on the rerank score, runs the 30 cases again, and points out that one correct answer is now refused.
""".strip(),
    commonFailures=["Spending all the time on features and none on measurement", "A README that only says how to install", "Hiding the failures", "Code you can't explain",
                    "A project built from a tutorial, with the tutorial's data", "Missing the deadline without a word"],
    practice=[{"title": "Turning projects into proof, lesson", "link": "/ai/s7-design/s7-story"}, {"title": "Three flagship projects", "link": "/ai-career"},
              {"title": "Error analysis", "link": "/ai/s3-evals/s3-errors"}, {"title": "Project deep-dive round", "link": "/rounds/project-deep-dive"}],
    sources=[GUIDE, AWESOME, CULTURE])
