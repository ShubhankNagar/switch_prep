"""The 8-week AI engineer sprint: eight course modules (one per week) and a day-by-day plan.

Days 1-5 of a week are study days (about 2 to 2.5 hours), day 6 is the weekly build (about 4 hours), day 7 is the gate
(about 2 hours): a mock, revision and catching up.

Every task carries the progress `key` it ticks. Lessons, labs, questions, traps, rounds, DSA problems and design topics use
the item's own key, so finishing one on its page also finishes it here. Only tasks with no page of their own (watching,
applying, gates) use "aiplan:d{day}:{id}". Changing ids of those orphans saved progress, so keep them stable.
"""
import json
import pathlib

import ai3_w1, ai3_w2, ai3_w3, ai3_w4, ai3_w5, ai3_w6, ai3_w7, ai3_w8
from ai3_labs import LABS
from ai3_questions import QUESTIONS
from ai3_rounds import ROUNDS
from ai3_traps import TRAPS

C = pathlib.Path(__file__).resolve().parent.parent / "frontend/public/content"


def M(week, id, title, goal, outcomes, lessons, project, gate):
    return {"id": id, "order": 100 + week, "title": title, "level": "Intermediate", "weeks": 1, "track": "sprint",
            "description": goal, "outcomes": outcomes, "lessons": lessons,
            "project": {"title": project[0], "description": project[1].strip()}, "gate": gate}


MODULES = [
    M(1, "s1-models", "Models, prompts and reliable calls",
      "Understand how a model writes, and call one the way production code should.",
      ["Explain tokens, context and sampling in plain words", "Call a model with timeouts, retries and typed output", "Estimate what a feature costs at scale"],
      ai3_w1.LESSONS,
      ("Ticket triage API", """
A small warm-up that you'll reuse later. Build a FastAPI endpoint that takes a support message and returns a typed result: category, urgency, and the exact words that justify it.

1. Use structured output with a Pydantic model that includes `unknown`.
2. Add a timeout, retries for errors that can heal, and a check on the stop reason.
3. Write 20 test messages by hand, five of them strange: empty, two languages, two problems at once, abuse, off topic.
4. Run all 20 and record the pass rate, average latency and cost per message in the README.

**Done when** someone else can clone it, set a key, run one command and see the table of results.
"""),
      ["Explain in 60 seconds why models invent facts", "Write retry with jitter from memory in under 20 minutes", "Say what 100,000 requests a day would cost for your idea"]),
    M(2, "s2-retrieval", "Retrieval that finds the right passage",
      "Build search that works on codes, paraphrases and follow-up questions, and measure it.",
      ["Choose chunking and prove the choice", "Combine keyword and vector search and rerank the result", "Find which stage of a RAG system is broken"],
      ai3_w2.LESSONS,
      ("Flagship 1: cited answers over documents you know", """
Choose 50 to 300 public documents in a field where *you* can judge an answer: insurance wording, tax rules, a framework's manual, government schemes. Don't use your employer's private documents.

1. Parse, chunk by heading, and store title, section, version and access group with each chunk. Read 20 random chunks.
2. Store vectors in Postgres with pgvector, next to full-text search. Fuse with RRF.
3. Generate with numbered passages. Require a citation for each claim and check in code that it exists.
4. Refuse when nothing relevant was found.
5. Label 30 questions with the right passage, plus five that can't be answered. Record recall@5 and recall@50.

**Done when** the README shows both recall numbers and three example answers with citations.
"""),
      ["Debug 'wrong answer, right document exists' aloud, stage by stage", "Write RRF from memory", "Quote your own recall@5 and recall@50"]),
    M(3, "s3-evals", "Evals: knowing whether it works",
      "The skill that separates candidates. Read failures, build a trusted judge, and decide with numbers.",
      ["Run an error analysis on real outputs", "Build and validate an LLM judge", "Tell a real improvement from noise", "Block a bad release automatically"],
      ai3_w3.LESSONS,
      ("Give flagship 1 an eval report", """
Turn your RAG project into evidence.

1. Grow the question set to 100, including 20 that can't be answered.
2. Run error analysis on 30 or more outputs. Save the grouped table as `FAILURES.md`.
3. Write one judge for your most common failure. Label 40 outputs yourself and report the judge's true positive and true negative rates.
4. Fix the largest failure type. Run old and new on the same cases, and list every case that flipped.
5. Make a GitHub Action that fails when a case that used to pass now fails.

**Done when** the README has a before-and-after table, an interval on the main number, and a screenshot of one red build.
"""),
      ["Explain why 91% judge agreement can be worthless", "Say how many cases you need to detect a 5-point gain", "Show your failure table to someone and defend the first fix"]),
    M(4, "s4-agents", "Agents, tools and MCP",
      "Build systems that take actions, recover from errors, and know when to stop.",
      ["Write an agent loop without a framework", "Design tools a model uses correctly", "Expose a Java service through MCP", "Measure how often an agent really succeeds"],
      ai3_w4.LESSONS,
      ("Flagship 2: an agent that acts, in front of Spring Boot", """
This is where your Java experience shows. Build a small Spring Boot service (orders, bookings, or leave requests) and let an agent use it through MCP.

1. An MCP server with three or four task-shaped tools. Use Spring AI, or write it in Python if you prefer.
2. Reads run freely. Writes create a *pending action* that a person approves, and the approved action runs with an idempotency key.
3. Limits on steps, cost and repeated calls.
4. Save state after each step. Kill the process halfway and show that it resumes without repeating a write.
5. Ten tasks, three runs each, graded on the final state of the database.

**Done when** the README shows pass@3, pass^3, average steps and cost per successful task.
"""),
      ["Say when you would not build an agent", "Write the agent loop from memory", "Explain MCP and what it does not do"]),
    M(5, "s5-production", "Production, security and applying",
      "Make it fast, safe, observable and affordable. Start sending applications this week.",
      ["Serve a streaming endpoint under load", "Trace a bad answer to its cause", "Defend against prompt injection in code", "Start a weekly application routine"],
      ai3_w5.LESSONS,
      ("Deploy it, trace it, attack it", """
Take flagship 1 or 2 to the point where you'd let strangers use it.

1. Deploy with Docker. Keep secrets out of the repository, and set a spending cap at the provider first.
2. Add tracing with versions, passage IDs, tokens and timing. Find one bad answer and explain it from the trace.
3. Load test with 50 parallel users. Record p50 and p95 for the first token and for the full answer.
4. Attack it: a hidden instruction in a document, a request for another user's data, and a 50-page input. Record what happened, fix it in code, and keep the attacks as tests.
5. Add one lever that cuts cost, and show the numbers before and after.

**Done when** there is a live link, a trace screenshot, a latency table, and a list of attacks with results.
"""),
      ["Explain the lethal trifecta with your own project", "Explain slow first token against slow streaming", "Ten applications and five messages sent"]),
    M(6, "s6-depth", "Model depth for the fundamentals round",
      "Enough about transformers, inference, tuning and classic ML to answer the third 'why?'.",
      ["Explain attention and write it from memory", "Calculate KV cache memory", "Decide when to fine-tune, and prove it", "Answer the six classic ML questions"],
      ai3_w6.LESSONS,
      ("Flagship 3: a measured comparison", """
Managers keep asking one question: do we need the expensive model? Answer it with data.

1. Take one narrow task from an earlier project, with at least 100 held-out cases.
2. Compare a large hosted model, a small hosted model, and a small open model. If you have a free GPU on Colab, tune the open one with QLoRA.
3. Give each option your *best* prompt. Tune on a development set and score once on the held-out set.
4. Report quality with intervals, cost per 1,000 tasks and p95 latency.
5. List the cases where they disagree, and read them.

**Done when** you have a one-page report that ends with a decision: which model, for which traffic, and what would change your mind.
"""),
      ["Write attention with a causal mask from memory", "Work out the KV cache of a 70B model on paper", "Explain precision and recall with your own judge as the example"]),
    M(7, "s7-design", "AI system design and your story",
      "Practise the round that sets your level, and turn projects into interview material.",
      ["Run a 45-minute AI design interview with a structure", "Estimate load, storage and cost quickly", "Tell a two-minute project story with numbers"],
      ai3_w7.LESSONS,
      ("Two design documents and a portfolio page", """
1. Write two one-page designs from the prompts in the question bank. Use the seven steps, and include one trade-off and a cost estimate in each.
2. Rewrite the README of your two best projects: one sentence, live link, results table, failure table, three decisions, how to run it.
3. Record a 60-second screen video for each.
4. Rewrite your resume with the bullet formula: result, how, scale. Use only numbers you measured.
5. Send all of it to two people and ask what's unclear.

**Done when** a stranger can say what each project does, how good it is and how you know, after two minutes.
"""),
      ["A timed 45-minute design with evals covered before anyone asks", "Two-minute project story, recorded and trimmed", "Resume with at least three measured bullets"]),
    M(8, "s8-interviews", "Interviews",
      "Rehearse until the answers come out loud without effort. Keep applying.",
      ["Know what each round is really asking", "Solve AI coding tasks in 20 minutes", "Talk about pay with a researched range"],
      ai3_w8.LESSONS,
      ("Two full mock loops", """
Do each loop in one sitting, with a friend or a paid mock service if you can, and with a recorder if you can't.

1. Coding, 45 minutes: one lab on a blank page and one medium DSA problem, in Python.
2. Depth, 30 minutes: ten questions from the mock interview, aloud.
3. AI design, 45 minutes: a prompt you haven't practised.
4. Story, 15 minutes: your project, one failure, and why you're moving.

Write down three things to fix after the first loop. Fix them. Then do the second loop a few days later.

**Done when** the second recording is one that you'd be happy for a hiring manager to hear.
"""),
      ["Nail 8 of 10 in a mock with the AI engineer subject", "Two full loops recorded", "At least 40 applications sent in total"]),
]
MODULE_OF = {l["id"]: m["id"] for m in MODULES for l in m["lessons"]}
SPRINT_LESSONS = {l["id"]: l for m in MODULES for l in m["lessons"]}

_course = {l["id"]: (m["id"], l) for f in ("ai-course-1.json", "ai-course-2.json")
           for m in json.loads((C / f).read_text())["modules"] for l in m["lessons"]}
_dsa = {q["id"]: (p, q) for f in ("dsa-part1.json", "dsa-part2.json") for p in json.loads((C / f).read_text())["patterns"]
        for q in p["problems"]}
_sd = {}
for _f, _groups in (("system-design-hld.json", (("concepts", "concepts"), ("caseStudies", "case-studies"))),
                    ("system-design-senior.json", (("topics", "senior"),))):
    _d = json.loads((C / _f).read_text())
    for _k, _g in _groups:
        for _t in _d[_k]:
            _sd[_t["id"]] = (_g, _t)
_labs = {l["id"]: l for l in LABS}
_traps = {t["id"].removeprefix("trap-ai-engineering-"): t for t in TRAPS}
_rounds = {r["id"]: r for r in ROUNDS}


# ---------- tasks ----------
def learn(lid):
    l = SPRINT_LESSONS[lid]
    return dict(type="learn", title=l["title"], minutes=l["minutes"], link=f"/ai/{MODULE_OF[lid]}/{lid}", key=f"ai:{lid}")


def course(lid):
    mid, l = _course[lid]
    return dict(type="learn", title=f"Full course: {l['title']}", minutes=l["minutes"], link=f"/ai/{mid}/{lid}", key=f"ai:{lid}")


def lab(lid):
    return dict(type="lab", title=f"Lab: {_labs[lid]['title']}", minutes=_labs[lid]["minutes"], link=f"/labs/{lid}", key=f"lab:{lid}")


def redo(lid):
    return dict(type="lab", title=f"Redo from a blank page: {_labs[lid]['title']}", minutes=20, link=f"/labs/{lid}", id=f"redo-{lid}")


def dsa(pid):
    p, q = _dsa[pid]
    return dict(type="dsa", title=f"{q['title']} (in Python)", minutes=30, link=f"/dsa/{p['id']}/{pid}", key=f"dsa:{pid}")


def sd(tid):
    g, t = _sd[tid]
    return dict(type="sd", title=t["title"], minutes=max(15, t["minutes"]), link=f"/system-design/{g}/{tid}", key=f"sd:{tid}")


def trap(tid):
    t = _traps[tid]
    return dict(type="trap", title=t["title"], minutes=5, link=f"/traps/{t['id']}", key=f"trap:{t['id']}")


def rnd(rid):
    return dict(type="round", title=f"Know the round: {_rounds[rid]['title']}", minutes=15, link=f"/rounds/{rid}", key=f"round:{rid}")


def watch(id, title, url, minutes, detail=""):
    return dict(type="watch", title=title, minutes=minutes, url=url, id=id, detail=detail)


def do(id, type, title, minutes, link=None, detail=""):
    return dict(type=type, title=title, minutes=minutes, link=link, id=id, detail=detail)


def build(week, minutes=240):
    m = MODULES[week - 1]
    return dict(type="build", title=f"Build: {m['project']['title']}", minutes=minutes, link=f"/ai/{m['id']}", key=f"ai:{m['id']}:project",
                detail="Four focused hours. If it isn't finished, use day 7 or trim the scope, but keep the measuring part.")


def apply(id, n=5):
    return do(id, "career", f"Send {n} tailored applications and 2 messages", 25, "/guide?section=ai-switch",
              "Pick roles you'd really take. Message someone on the team, not HR.")


MOCK = "/mock?track=ai"
YT = "https://www.youtube.com/watch?v="


def gate(week, mock_q=5):
    m = MODULES[week - 1]
    return [
        do("mock", "mock", f"Mock interview: {mock_q} questions aloud", mock_q * 4, MOCK, "Two minutes each. Whatever you miss goes to your revision list."),
        do("revise", "revise", "Clear the revision list", 20, "/revision", "Recall first, then look."),
        do("gate", "gate", f"Week {week} gate", 25, f"/ai/{m['id']}", "Check each one honestly: " + "; ".join(m["gate"]) + "."),
        do("catchup", "revise", "Catch up, or rest", 45, None, "If nothing is open, take the evening off. It's part of the plan."),
    ]


# Study days. Interview questions for the week are added automatically, spread over days 1 to 5.
WEEKS = [
    [
        [learn("s1-llm"), watch("karpathy", "Karpathy: Intro to Large Language Models", YT + "zjkBMFhNj_g", 60, "59 min. The best single hour in this plan."), course("m01-l1-syntax")],
        [learn("s1-api"), lab("retry-backoff"), course("m01-l2-collections")],
        [learn("s1-structured"), lab("validate-json"), course("m01-l6-typing-async")],
        [learn("s1-context"), watch("pydantic", "Jason Liu: Pydantic is all you need", YT + "yj-wSRJwrrc", 17), dsa("two-sum"), dsa("group-anagrams")],
        [learn("s1-cost"), lab("cost-calculator"), dsa("top-k-frequent-elements"), trap("retry-everything"), trap("valid-json-wrong-answer")],
        [build(1)],
        gate(1) + [trap("temperature-zero")],
    ],
    [
        [learn("s2-embed"), lab("cosine-topk"), watch("transformers", "3Blue1Brown: Transformers, the tech behind LLMs", YT + "wjZofJX0v4M", 27), dsa("longest-substring-without-repeating-characters")],
        [learn("s2-chunk"), lab("chunker"), watch("prod-rag", "Jerry Liu: Building production-ready RAG", YT + "TRjq7t2Ms5I", 18), dsa("merge-intervals")],
        [learn("s2-hybrid"), lab("rrf-fusion"), dsa("kth-largest-element-in-an-array"), trap("cosine-threshold")],
        [learn("s2-ragqa"), lab("retrieval-metrics"), trap("change-model-first"), trap("bigger-context")],
        [course("m09-naive-rag-end-to-end"), do("chunks", "build", "Start flagship 1: parse your documents and read 20 chunks", 45, "/ai/s2-retrieval")],
        [build(2)],
        gate(2),
    ],
    [
        [learn("s3-errors"), watch("evals-faq", "Read: Evals FAQ by Hamel Husain and Shreya Shankar", "https://hamel.dev/blog/posts/evals-faq/", 60, "The most useful page on this subject."), dsa("valid-parentheses")],
        [learn("s3-judge"), lab("judge-agreement"), trap("accuracy-of-judge"), dsa("daily-temperatures")],
        [learn("s3-stats"), lab("is-it-better"), trap("average-hides-regression"), dsa("koko-eating-bananas")],
        [learn("s3-evalci"), do("label", "build", "Label 30 outputs of flagship 1 yourself", 60, "/ai/s3-evals", "One plain sentence on the first thing that went wrong in each.")],
        [watch("lenny", "Lenny's Podcast: Why AI evals are the hottest new skill", YT + "BsWxPI9UM4c", 75, "1 h 46 min. Watch at 1.5x."), trap("eval-set-leak"), dsa("search-in-rotated-sorted-array")],
        [build(3)],
        gate(3, 8),
    ],
    [
        [learn("s4-agentloop"), lab("agent-loop"), watch("barry", "Barry Zhang: How we build effective agents", YT + "D7_ipDqhtwk", 15), trap("agent-by-default")],
        [learn("s4-tools"), course("m13-mcp-spring"), watch("mcp", "MCP workshop, first 45 minutes", YT + "kQmXtrmQ5Zg", 45)],
        [learn("s4-memory"), course("m13-tool-calling"), sd("idempotency-exactly-once"), dsa("number-of-islands")],
        [learn("s4-agentevals"), course("m10-langgraph"), dsa("course-schedule")],
        [rnd("ai-depth"), watch("factors", "12-Factor Agents", YT + "8kMaTybvDUw", 17), do("targets", "career", "List 30 target companies with title, link and contact", 45, "/ai-career"), dsa("binary-tree-level-order-traversal")],
        [build(4)],
        gate(4, 8),
    ],
    [
        [learn("s5-serving"), lab("token-bucket"), do("resume", "career", "Rewrite your resume for AI backend roles", 45, "/guide?section=ai-switch", "Result, how, scale. Only numbers you measured."), dsa("lru-cache")],
        [learn("s5-observability"), sd("observability-slos-at-scale"), apply("apply1"), dsa("house-robber")],
        [learn("s5-security"), lab("permission-retrieval"), trap("filter-after-generation"), apply("apply2")],
        [learn("s5-ship"), course("m13-rag-advisors"), apply("apply3")],
        [sd("failure-handling-resilience"), course("m13-spring-ai-chatclient"), dsa("coin-change"), apply("apply4", 3)],
        [build(5)],
        gate(5, 8),
    ],
    [
        [watch("attention", "3Blue1Brown: Attention in transformers", YT + "eMlx5fFNoYc", 26, "Watch before the lesson."), learn("s6-transformer"), apply("apply1"), dsa("lowest-common-ancestor-of-a-binary-tree")],
        [lab("attention"), watch("gpt", "Karpathy: Let's build GPT, type along", YT + "kCc8FmEb1nY", 80, "1 h 56 min. Do the first 80 minutes and finish it on day 7 if you can.")],
        [learn("s6-inference"), lab("kv-cache"), watch("vllm", "Fast LLM serving with vLLM and PagedAttention", YT + "5ZlavKF_98U", 32), apply("apply2")],
        [learn("s6-finetune"), watch("lora", "LoRA and QLoRA explained", YT + "t1caDsMzWBk", 14), trap("fine-tune-for-facts"), apply("apply3"), dsa("implement-trie-prefix-tree")],
        [learn("s6-ml"), course("m04-l3-metrics"), dsa("network-delay-time")],
        [build(6)],
        gate(6, 10),
    ],
    [
        [learn("s7-design"), rnd("ai-system-design"), sd("back-of-envelope"), apply("apply1")],
        [learn("s7-ragdesign"), do("design1", "sd", "Timed design, aloud: internal document assistant", 45, "/core/ai-engineer-interview?view=qa&qa=aiq-056", "Set a 45-minute timer. Compare with the lesson afterwards."), dsa("word-break")],
        [learn("s7-agentdesign"), sd("ai-system-design-rag"), apply("apply2"), dsa("task-scheduler")],
        [do("design2", "sd", "Timed design, aloud: support assistant that can't leak data", 45, "/core/ai-engineer-interview?view=qa&qa=aiq-057"), sd("cost-and-capacity-planning"), apply("apply3")],
        [learn("s7-story"), rnd("ai-take-home"), do("story", "career", "Record your two-minute project story and cut it", 30, "/ai/s7-design/s7-story"), dsa("meeting-rooms-ii")],
        [build(7)],
        gate(7, 10),
    ],
    [
        [learn("s8-loop"), rnd("ai-python-coding"), redo("retry-backoff"), redo("chunker"), apply("apply1")],
        [learn("s8-coding"), redo("agent-loop"), redo("rrf-fusion"), dsa("longest-increasing-subsequence")],
        [learn("s8-offer"), do("design3", "sd", "Timed design, aloud: a prompt you haven't practised", 45, "/core/ai-engineer-interview?view=qa"), apply("apply2")],
        [do("mock2", "mock", "Mock interview: 10 questions aloud", 40, MOCK), redo("is-it-better"), redo("attention"), apply("apply3")],
        [do("stories", "career", "Prepare three stories: impact, conflict, failure", 45, "/guide?section=behavioral"), do("weak", "revise", "Work only on your two weakest topics", 60, "/revision"), dsa("serialize-and-deserialize-binary-tree")],
        [build(8, 270)],
        [do("mock", "mock", "Mock interview: 10 questions aloud", 40, MOCK), do("gate", "gate", "Final gate", 30, "/ai/s8-interviews", "Check each one honestly: " + "; ".join(MODULES[7]["gate"]) + "."),
         do("next", "career", "Plan the next four weeks", 30, "/ai-career", "Keep 15 applications and 10 messages a week, one mock, and one improvement to a project. Offers often take longer than the study did.")],
    ],
]

TITLES = [
    ["How a model writes", "Reliable calls", "Structured output", "Context engineering", "Cost and caching", "Build: ticket triage", "Week 1 gate"],
    ["Embeddings", "Chunking", "Hybrid search", "Debugging RAG", "RAG end to end", "Build: cited answers", "Week 2 gate"],
    ["Error analysis", "LLM judges", "Is it better?", "Evals in CI", "Evals, deeper", "Build: eval report", "Week 3 gate"],
    ["The agent loop", "Tools and MCP", "Memory and recovery", "Agent evals", "Agents in interviews", "Build: an agent that acts", "Week 4 gate"],
    ["Serving", "Observability", "Security", "Shipping with Java", "Failure handling", "Build: deploy and attack", "Week 5 gate"],
    ["The transformer", "Attention in code", "Inference and KV cache", "Fine-tuning", "ML basics", "Build: model comparison", "Week 6 gate"],
    ["The design round", "Design: documents", "Design: actions", "Design: privacy and cost", "Your story", "Build: portfolio", "Week 7 gate"],
    ["The loop", "Python coding round", "Applying and offers", "Mock and redo", "Stories and weak spots", "Full mock loops", "Final gate"],
]


def question_tasks(week):
    """The week's interview questions, spread over its five study days."""
    qs = [q for q in QUESTIONS if q["week"] == week]
    out = [[] for _ in range(5)]
    for i, q in enumerate(qs):
        minutes = 10 if week == 7 else 5
        out[i * 5 // len(qs)].append(dict(type="recall", title=q["q"], minutes=minutes, key=f"qa:{q['id']}",
                                          link=f"/core/ai-engineer-interview?view=qa&qa={q['id']}"))
    return out


def days():
    out = []
    for w, week in enumerate(WEEKS, start=1):
        qs = question_tasks(w)
        assert len(week) == 7
        for i, tasks in enumerate(week):
            day = (w - 1) * 7 + i + 1
            tasks = [dict(t) for t in tasks] + ([dict(t) for t in qs[i]] if i < 5 else [])
            for t in tasks:
                if "key" in t:
                    t["id"] = t["key"].split(":", 1)[1].replace(":", "-")
                else:
                    t["key"] = f"aiplan:d{day}:{t['id']}"
            out.append({"day": day, "week": w, "title": TITLES[w - 1][i], "kind": ("study", "build", "gate")[max(0, i - 4)],
                        "minutes": sum(t["minutes"] for t in tasks),
                        "tasks": [{k: v for k, v in t.items() if v not in (None, "")} for t in tasks]})
    return out


def sprint():
    ds = days()
    hours = round(sum(d["minutes"] for d in ds) / 60)
    study = [d["minutes"] for d in ds if d["kind"] == "study"]
    return {
        "intro": "Eight weeks from backend developer to interview-ready AI engineer. Each week has five study days, one build and one gate. You learn an idea, "
                 "write it in a lab, answer real interview questions about it aloud, and put it into a project with measured results.",
        "honest": f"The whole plan is about **{hours} hours**: roughly {round(min(study) / 60, 1):g} to {round(max(study) / 60, 1):g} hours on study days, four on build days. "
                  "Working full time, that's two months. With whole days free, choose the 4-week pace. It can make you ready to interview well. It can't guarantee an offer, "
                  "and the search itself often takes a few more months, which is why applications start in week 5.",
        "hours": hours,
        "weeks": [{"week": i, "module": m["id"], "title": m["title"], "goal": m["description"], "gate": m["gate"]} for i, m in enumerate(MODULES, start=1)],
        "days": ds,
    }
