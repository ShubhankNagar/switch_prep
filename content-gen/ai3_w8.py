"""Sprint week 8 lessons: the loop, the coding round, applying and offers."""
from ai3_common import L, Q, R

LESSONS = []

LESSONS.append(L(
    "s8-loop", "The interview loop, round by round", 25,
    idea="Each round has one hidden question. Answer that question and the rest is detail.",
    content=r"""
Loops vary, but late-2026 guides describe much the same set. Small companies merge several into one long conversation.

| Round | The hidden question | Best preparation |
|---|---|---|
| Recruiter call | Can you say what you did in two minutes? | Your story, pay range, notice period |
| Coding | Can you write clean code while talking? | DSA must-dos plus the Python labs here |
| Depth: LLM, RAG, agents | Do you know *why* it works? | The question bank, aloud |
| ML fundamentals | Is there a base under the API calls? | Week 6 |
| AI system design | Can you choose, and measure the choice? | Week 7, two timed practices a week |
| Take-home or project review | Is it really yours? | Your README and failure table |
| Hiring manager | Will you own a problem to the end? | Three stories about impact, conflict, failure |

**Four habits that lift every round**

- **Answer first, then explain.** "I'd use hybrid search. Here's why." Interviewers write down your first sentence.
- **Name the trade-off.** Every "I'd use X" needs "the cost is Y, and I'd accept it because Z".
- **Bring up measurement yourself.** It's the most reliable sign of real experience in this field.
- **Say "I don't know" well.** "I haven't used that. My guess is it works like X, and I'd check by doing Y."

**For the take-home:** do less, and finish it. A small working system with 30 test cases, a results table and an honest "what I'd do next" beats a large one with no evidence. Read the rules on using AI help and say what you used.

**On AI assistants in live rounds:** ask what is allowed. If you may use one, narrate how you check its output, because that is what is being scored. Never use one secretly.

**The week before:** two full mocks, reread your failure table, sleep. Learning new topics in the last two days makes the old ones worse.
""",
    exercise="Record yourself answering 'tell me about yourself' and 'walk me through your best project'. Two minutes each. Cut every sentence that doesn't contain a fact.",
    trap=("Practising silently by reading answers.",
          "Recognising an answer isn't the same as producing it. Say it aloud, on a timer, and grade yourself against the points you missed."),
    say="Short answer: hybrid search with a reranker. The cost is about 200 ms, which I'd accept because exact codes matter here. I'd confirm with recall@5.",
    deeper="m14-ai-system-design-career/m14-interview-qa",
    resources=[
        R("AI engineer interview questions", "https://aiengineerinsights.com/blog/ai-engineer-interview-questions/", "article", "A good outside list to test yourself on."),
        R("Awesome AI Engineer Interview", "https://github.com/landthelab123/awesome-ai-engineer-interview", "article", "Community collection of questions and loops."),
    ],
    quiz=[
        Q("You are asked about a tool you have never used. Best response?",
          ["Pretend, using its name often", "Say you haven't used it, reason from something similar, and say how you'd find out", "Change the subject",
           "Say it isn't important"], 1,
          "Interviewers test edges on purpose. Honest reasoning scores; bluffing gets found by the next question."),
        Q("You have four hours for a take-home RAG task. How do you split them?",
          ["Four hours of features", "Two on a small working version, one on 30 test cases and fixes, one on the README", "Three on the UI", "All on trying five frameworks"], 1,
          "Evidence of quality is what separates submissions. Most people run out of time before they measure anything."),
    ],
))

LESSONS.append(L(
    "s8-coding", "The Python coding round for AI roles", 25,
    idea="Expect ordinary algorithms, plus small pieces of the AI stack written from scratch.",
    content=r"""
Two kinds of problem come up. The first is standard DSA at easy to medium level: arrays, hash maps, sliding window, heaps, trees, graphs. SwitchPrep's DSA section already covers it, and the sprint keeps it warm with a few must-dos each week. The second kind is specific to these jobs.

**Asked again and again, and all in the labs:**

- retry with exponential backoff and jitter
- split text into overlapping chunks
- cosine similarity and top-k without a library
- merge ranked lists with RRF
- parse and validate a model's messy JSON
- a token bucket rate limiter
- a minimal agent loop with a fake model
- attention with a mask, in plain Python or NumPy

**Coming from Java, watch for these:**

```python
def add(item, items=[]):      # bug: one list shared by every call
    items.append(item); return items

def add(item, items=None):    # right
    items = [] if items is None else items
    items.append(item); return items

7 / 2      # 3.5, not 3. Use 7 // 2 for whole numbers.
-7 // 2    # -4 in Python, -3 in Java
"5" + 5    # TypeError, no silent conversion

from collections import Counter, defaultdict, deque
import heapq
heapq.nlargest(3, docs, key=lambda d: d.score)   # top-k in one line
best = sorted(docs, key=lambda d: (-d.score, d.id))   # ties broken cleanly
```

**How to run the 45 minutes.** Repeat the problem back with an example (3 min). State the simple approach and its cost (5). Code it while talking (20). Walk through one case by hand (5). Name edge cases and test them (7). Discuss what changes at scale (5).

**In AI-flavoured problems, the edge cases are the test:** empty text, one huge document, equal scores, a zero vector, an overlap as large as the chunk, invalid JSON, a tool that raises an error. List them before anyone asks.
""",
    exercise="Pick two labs you solved more than a week ago. Redo them on a blank page in 20 minutes each, talking aloud. Then do one medium DSA problem in Python instead of Java.",
    trap=("Practising only in Java because it's comfortable.",
          "Most AI coding rounds expect Python. Solve your next 20 problems in it so the syntax stops costing you attention."),
    say="Before I code: what should happen with an empty document, and can the overlap ever equal the chunk size? That would loop forever.",
    deeper="m01-python/m01-l2-collections",
    resources=[
        R("NeetCode roadmap", "https://neetcode.io/roadmap", "course", "Use it to fill DSA gaps in Python."),
        R("Python docs: heapq", "https://docs.python.org/3/library/heapq.html", "docs", "10 min. It appears in most top-k questions."),
    ],
    quiz=[
        Q("What does `def f(x, cache={})` do in Python?",
          ["Creates a new dict on each call", "Shares one dict across every call", "Raises an error", "Makes the dict read-only"], 1,
          "Defaults are created once, when the function is defined. Use None and create the dict inside."),
        Q("Your chunker is called with size=100 and overlap=100. What happens in a naive loop?",
          ["It returns one chunk", "It never moves forward and loops forever", "It works", "It returns nothing"], 1,
          "The step is size minus overlap, which is 0. Reject it at the top, and say so before the interviewer does."),
    ],
))

LESSONS.append(L(
    "s8-offer", "Applying, levels and offers", 25,
    idea="Finding the job is a second project. Start it in week 5, not after you feel ready.",
    content=r"""
**Apply for the right titles.** "AI Engineer" is one of many. Search also for *AI Backend Engineer*, *Generative AI Engineer*, *Applied AI Engineer*, *LLM Engineer*, *Agentic AI Developer* and *Forward Deployed Engineer*. With a Java background, "AI Backend Engineer" and AI teams inside banks, fintechs and global capability centres are your strongest match, because they need someone who can work with existing systems.

**Read "3+ years" properly.** Many ads want software years, not AI years. In one count of 88,000 US postings, junior AI roles asked for a median of two years of experience. If you meet about 60% of an ad and can show a relevant project, apply.

**The weekly pipeline, from week 5:**

- 15 tailored applications to roles you would actually take
- 10 messages to people on the team, not HR
- 1 public write-up of something you measured
- 1 conversation with someone already doing the job

**A message that gets answers:** "Hi Priya, I saw your team is building document search for claims. I built something close to that and got recall@5 from 62% to 89% on 100 labelled questions; the failure table is here: [link]. Is the backend role still open, and could I ask you two questions about it?" It's short, specific and easy to say yes to.

**Talking about pay.** Give a range based on the *new* role, not a percentage on your current salary. "For AI backend roles at this level I'm seeing X to Y, and I'd be happy in the upper half." Then stop talking. Compare the whole offer: fixed pay, bonus, stock and how it vests, notice buyout.

**Be realistic about time.** Eight weeks can make a working developer ready to interview. Landing an offer often takes several more months of applying, and rejections say little about you in the first ten. Change one thing after every five: no calls means the resume, failing screens means the story, failing late means depth.
""",
    exercise="Make a table of 30 target companies with title, link, contact and status. Send the first five messages today. Put a reminder on day 7 to follow up once.",
    trap=("Waiting until you know everything.",
          "You won't. Start with companies you'd like but don't love. The first few interviews are the best study material you'll get."),
    say="I've spent two years keeping production services alive, and for the last two months I've been measuring AI systems the same way. That's the mix this team needs.",
    deeper="m14-ai-system-design-career/m14-backend-to-ai-transition",
    resources=[
        R("Naukri: AI engineer jobs", "https://www.naukri.com/ai-engineer-jobs", "article", "Largest Indian board. Set a daily alert."),
        R("Hacker News: Who is hiring", "https://news.ycombinator.com/submitted?id=whoishiring", "article",
          "Posted at the start of each month. Search it for 'AI', 'remote' and 'India'."),
        R("Wellfound", "https://wellfound.com/jobs", "article", "Start-ups, often with salary shown."),
    ],
    quiz=[
        Q("After 20 applications you've had no calls. What do you change first?",
          ["Learn another framework", "The resume and the titles you target", "Your DSA practice", "Your salary range"], 1,
          "No calls means nobody has tested your skills yet. Fix the step that is failing."),
        Q("A recruiter asks for your current salary and expectation. Best approach?",
          ["Ask for 30% more", "Give a researched range for the new role and move on", "Refuse to answer", "Name the lowest number you'd accept"], 1,
          "A percentage ties you to the old job. A market range for the new one doesn't."),
    ],
))
