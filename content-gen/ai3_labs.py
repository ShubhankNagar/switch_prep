"""Python labs for the AI sprint. They run in the browser (Pyodide) with no packages, so only the standard library is used.

Each lab: a starter, hidden tests (each runs alone and reports its name), a reference solution, hints and the follow-up
an interviewer asks next. ai3_build.py runs every solution (must pass all tests) and every starter (must fail at least
one), so a broken lab cannot ship.
"""


def LAB(id, week, title, minutes, why, brief, starter, tests, solution, hints, follow):
    return {"id": id, "week": week, "title": title, "minutes": minutes, "why": why, "brief": brief.strip(),
            "starter": starter.strip("\n") + "\n", "tests": [{"name": n, "code": c.strip("\n")} for n, c in tests],
            "solution": solution.strip("\n") + "\n", "hints": hints,
            "followUp": {"q": follow[0], "a": follow[1]}}


LABS = []

LABS.append(LAB(
    "retry-backoff", 1, "Retry with backoff and jitter", 25,
    "The most common AI-flavoured coding question. It shows whether you know which errors can heal.",
    r"""
Write `call_with_retry(fn, ...)`, which calls `fn()` and returns its result.

- Retry only when `fn` raises an `ApiError` whose `status` is 429 or 500 and above. Raise anything else at once.
- Make at most `max_attempts` calls in total. If the last one fails, raise its error.
- Before retry number `n` (0 for the first retry), wait a random time between 0 and `min(cap, base * 2 ** n)`. This is called full jitter.
- If the error has a `retry_after`, never wait less than that.

Use the `sleep` and `rand` that are passed in. `rand()` returns a number from 0 to 1. That is what makes it testable.
""",
    r'''
class ApiError(Exception):
    def __init__(self, status, retry_after=None):
        super().__init__(f"HTTP {status}")
        self.status = status
        self.retry_after = retry_after


def call_with_retry(fn, sleep, rand, max_attempts=4, base=0.5, cap=8.0):
    # your code here
    return fn()
''',
    [
        ("returns the result when the first call works", r'''
waits = []
assert call_with_retry(lambda: "ok", waits.append, lambda: 1.0) == "ok"
assert waits == [], f"should not wait, waited {waits}"
'''),
        ("retries a 429 and then succeeds", r'''
calls, waits = [], []
def fn():
    calls.append(1)
    if len(calls) < 3: raise ApiError(429)
    return "done"
assert call_with_retry(fn, waits.append, lambda: 1.0) == "done"
assert len(calls) == 3, f"expected 3 calls, got {len(calls)}"
assert waits == [0.5, 1.0], f"expected waits [0.5, 1.0], got {waits}"
'''),
        ("does not retry a 400", r'''
calls = []
def fn():
    calls.append(1); raise ApiError(400)
try:
    call_with_retry(fn, lambda s: None, lambda: 1.0)
    assert False, "should raise"
except ApiError as e:
    assert e.status == 400
assert len(calls) == 1, f"a 400 never heals, but it was called {len(calls)} times"
'''),
        ("gives up after max_attempts and does not wait after the last one", r'''
calls, waits = [], []
def fn():
    calls.append(1); raise ApiError(503)
try:
    call_with_retry(fn, waits.append, lambda: 1.0, max_attempts=3)
    assert False, "should raise"
except ApiError as e:
    assert e.status == 503
assert len(calls) == 3, f"expected 3 calls, got {len(calls)}"
assert len(waits) == 2, f"expected 2 waits, got {len(waits)}"
'''),
        ("uses jitter and respects the cap", r'''
waits = []
def fn(): raise ApiError(500)
try: call_with_retry(fn, waits.append, lambda: 0.5, max_attempts=7, base=1.0, cap=8.0)
except ApiError: pass
assert waits == [0.5, 1.0, 2.0, 4.0, 4.0, 4.0], f"got {waits}"
'''),
        ("never waits less than retry_after", r'''
calls, waits = [], []
def fn():
    calls.append(1)
    if len(calls) == 1: raise ApiError(429, retry_after=5)
    return 1
call_with_retry(fn, waits.append, lambda: 0.1)
assert waits == [5], f"server asked for 5 s, waited {waits}"
'''),
    ],
    r'''
class ApiError(Exception):
    def __init__(self, status, retry_after=None):
        super().__init__(f"HTTP {status}")
        self.status = status
        self.retry_after = retry_after


def call_with_retry(fn, sleep, rand, max_attempts=4, base=0.5, cap=8.0):
    for attempt in range(max_attempts):
        try:
            return fn()
        except ApiError as e:
            can_heal = e.status == 429 or e.status >= 500
            if not can_heal or attempt == max_attempts - 1:
                raise
            wait = rand() * min(cap, base * 2 ** attempt)
            sleep(max(wait, e.retry_after or 0))
''',
    ["Loop over `range(max_attempts)` with a try/except inside. A bare `raise` in the except block re-raises the same error.",
     "Decide first whether the error can heal or this was the last attempt. Both cases mean `raise`.",
     "The wait is `rand() * min(cap, base * 2 ** attempt)`, then `max()` with `retry_after or 0`."],
    ("A thousand workers all hit a rate limit in the same second. What happens without jitter, and what else would you add?",
     "They all wait the same time and hit the service together again. Jitter spreads them out. I would add a cap on total time, "
     "a shared token bucket so they stay under the limit in the first place, and a circuit breaker that stops calling when most calls fail."),
))

LABS.append(LAB(
    "validate-json", 1, "Parse a model's messy JSON", 25,
    "Models wrap JSON in prose and code fences. Naive parsing is the classic first production bug.",
    r"""
Write `parse_ticket(text)`. It finds the JSON object inside a model's reply and returns a clean dict, or raises `ValueError` with a message that says what is wrong.

- The reply may contain text or code fences around the object. Strings inside the JSON may contain `{` and `}`.
- `category` must be one of `billing`, `outage`, `how_to`, `unknown`.
- `priority` must be a whole number from 1 to 5. A numeric string such as `"2"` is accepted and converted. `true` is not a number.
- Return only `category` and `priority`. Ignore any other fields.

The error message goes back to the model for one repair attempt, so it must name the field.
""",
    r'''
import json

CATEGORIES = {"billing", "outage", "how_to", "unknown"}


def parse_ticket(text):
    # your code here
    return json.loads(text)
''',
    [
        ("parses plain JSON", r'''
assert parse_ticket('{"category": "billing", "priority": 2}') == {"category": "billing", "priority": 2}
'''),
        ("finds JSON inside a code fence with text around it", r'''
fence = "`" * 3
t = f'Sure! Here it is:\n{fence}json\n{{"category": "outage", "priority": 1}}\n{fence}\nHope this helps {{smile}}'
assert parse_ticket(t) == {"category": "outage", "priority": 1}
'''),
        ("survives braces inside strings", r'''
t = 'Result: {"note": "use {curly} } braces", "category": "how_to", "priority": 3} done'
assert parse_ticket(t) == {"category": "how_to", "priority": 3}
'''),
        ("converts a numeric string", r'''
assert parse_ticket('{"category": "unknown", "priority": "4"}')["priority"] == 4
'''),
        ("rejects a bad category and names the field", r'''
try:
    parse_ticket('{"category": "refund", "priority": 2}'); assert False, "should raise ValueError"
except ValueError as e:
    assert "category" in str(e), f"message should mention category: {e}"
'''),
        ("rejects bad priorities and names the field", r'''
for bad in ("9", "0", "true", "null", '"high"', "2.5"):
    try:
        parse_ticket('{"category": "billing", "priority": %s}' % bad); assert False, f"priority {bad} should be rejected"
    except ValueError as e:
        assert "priority" in str(e), f"message should mention priority: {e}"
'''),
        ("raises ValueError when there is no object at all", r'''
for t in ("", "I can't help with that.", "[1, 2]"):
    try:
        parse_ticket(t); assert False, f"should raise for {t!r}"
    except ValueError:
        pass
'''),
    ],
    r'''
import json

CATEGORIES = {"billing", "outage", "how_to", "unknown"}


def find_object(text):
    decoder = json.JSONDecoder()
    start = text.find("{")
    while start != -1:
        try:
            value, _ = decoder.raw_decode(text, start)
            if isinstance(value, dict):
                return value
        except json.JSONDecodeError:
            pass
        start = text.find("{", start + 1)
    raise ValueError("no JSON object found in the reply")


def parse_ticket(text):
    data = find_object(text)
    category = data.get("category")
    if category not in CATEGORIES:
        raise ValueError(f"category must be one of {sorted(CATEGORIES)}, got {category!r}")

    priority = data.get("priority")
    if isinstance(priority, str) and priority.isdigit():
        priority = int(priority)
    if isinstance(priority, bool) or not isinstance(priority, int) or not 1 <= priority <= 5:
        raise ValueError(f"priority must be a whole number from 1 to 5, got {data.get('priority')!r}")
    return {"category": category, "priority": priority}
''',
    ["Don't count braces yourself. `json.JSONDecoder().raw_decode(text, start)` parses one value starting at an index and ignores what follows.",
     "Try `raw_decode` at each `{` until one gives you a dict.",
     "In Python `True` is an `int`. Check `isinstance(x, bool)` first."],
    ("The provider offers schema-constrained output. Do you still need this function?",
     "The parsing part mostly goes away, but I still check the stop reason, because a cut-off answer is incomplete. And I still "
     "validate meaning: a schema can't know that the order number exists or that the total adds up."),
))

LABS.append(LAB(
    "cost-calculator", 1, "What will it cost at scale?", 20,
    "'What would this cost at 100,000 requests a day?' comes up in nearly every design round.",
    r"""
Write `monthly_cost(...)`, returning the cost in dollars for 30 days.

Prices are in dollars per **million** tokens. Of the input tokens, `cached_share` (0 to 1) is read from cache at `price_cached`. The rest is charged at `price_in`.

Then write `cheapest(models, ...)`. Each model has a price and a `success` rate. A failed request goes to a person and costs `human_cost`. Return the **name** of the model with the lowest *total* cost per request, including people.
""",
    r'''
def monthly_cost(requests_per_day, tokens_in, tokens_out, price_in, price_out, cached_share=0.0, price_cached=0.0):
    # your code here
    return 0.0


def cheapest(models, tokens_in, tokens_out, human_cost):
    # models: list of dicts with name, price_in, price_out, success
    return models[0]["name"]
''',
    [
        ("prices input and output separately", r'''
c = monthly_cost(100_000, 4000, 300, price_in=2, price_out=10)
assert abs(c - 33_000) < 0.01, f"expected 33000, got {c}"
'''),
        ("applies the cached price to the cached share only", r'''
c = monthly_cost(100_000, 4000, 300, 2, 10, cached_share=0.75, price_cached=0.2)
assert abs(c - 16_800) < 0.01, f"expected 16800, got {c}"
'''),
        ("long output costs more than long input", r'''
a = monthly_cost(1, 1000, 1000, 2, 10); b = monthly_cost(1, 2000, 100, 2, 10)
assert a > b * 2, "1,000 in and 1,000 out should cost more than twice 2,000 in and 100 out"
'''),
        ("picks the model with the lowest cost per finished task", r'''
models = [dict(name="small", price_in=0.1, price_out=0.5, success=0.70), dict(name="large", price_in=4, price_out=20, success=0.95)]
assert cheapest(models, 3000, 500, human_cost=2.0) == "large", "a cheap model that sends 30% to people is expensive"
assert cheapest(models, 3000, 500, human_cost=0.01) == "small", "when failures cost almost nothing, the small model wins"
'''),
    ],
    r'''
def monthly_cost(requests_per_day, tokens_in, tokens_out, price_in, price_out, cached_share=0.0, price_cached=0.0):
    cached = tokens_in * cached_share
    fresh = tokens_in - cached
    per_request = (fresh * price_in + cached * price_cached + tokens_out * price_out) / 1_000_000
    return per_request * requests_per_day * 30


def cheapest(models, tokens_in, tokens_out, human_cost):
    def total(m):
        model_cost = (tokens_in * m["price_in"] + tokens_out * m["price_out"]) / 1_000_000
        return model_cost + (1 - m["success"]) * human_cost
    return min(models, key=total)["name"]
''',
    ["Work out the cost of one request first. Divide by 1,000,000 once, at the end.",
     "Split the input into a cached part and a fresh part.",
     "Expected human cost per request is `(1 - success) * human_cost`. Use `min(models, key=...)`."],
    ("Your bill is $33,000 a month. Name three ways to cut it, in the order you'd try them.",
     "Cache the shared prefix, because it doesn't change the output. Then send less: fewer chunks, shorter answers. Then route easy "
     "requests to a small model, which needs an eval to prove quality holds. Batch anything that can wait."),
))

LABS.append(LAB(
    "cosine-topk", 2, "Cosine similarity and top-k", 20,
    "Vector search in twenty lines. If you can write it, you can explain what a vector database adds.",
    r"""
Write `cosine(a, b)` and `top_k(query, docs, k, min_score=None)`.

- `docs` is a list of `(doc_id, vector)`. Return a list of `(doc_id, score)`, best first.
- Break ties by `doc_id` in ascending order, so results are stable.
- A vector of all zeros has similarity 0 with everything. Don't divide by zero.
- Raise `ValueError` if two vectors have different lengths. That usually means two embedding models got mixed.
- Drop results below `min_score` when it is given. If `k` is larger than the list, return what there is.
""",
    r'''
import math


def cosine(a, b):
    # your code here
    return 0.0


def top_k(query, docs, k, min_score=None):
    # your code here
    return []
''',
    [
        ("same direction is 1, right angle is 0, opposite is -1", r'''
assert abs(cosine([1, 2], [2, 4]) - 1) < 1e-9
assert abs(cosine([1, 0], [0, 5])) < 1e-9
assert abs(cosine([1, 0], [-3, 0]) + 1) < 1e-9
'''),
        ("handles a zero vector", r'''
assert cosine([0, 0], [1, 1]) == 0
'''),
        ("rejects vectors of different length", r'''
try:
    cosine([1, 2], [1, 2, 3]); assert False, "should raise ValueError"
except ValueError: pass
'''),
        ("returns the best k, best first", r'''
docs = [("a", [1, 0]), ("b", [1, 1]), ("c", [0, 1]), ("d", [-1, 0])]
got = [d for d, _ in top_k([1, 0.1], docs, 2)]
assert got == ["a", "b"], f"got {got}"
'''),
        ("breaks ties by id", r'''
docs = [("z", [2, 0]), ("m", [1, 0]), ("a", [5, 0])]
got = [d for d, _ in top_k([1, 0], docs, 3)]
assert got == ["a", "m", "z"], f"equal scores should sort by id, got {got}"
'''),
        ("applies min_score and copes with a large k", r'''
docs = [("a", [1, 0]), ("b", [0, 1])]
assert [d for d, _ in top_k([1, 0], docs, 50, min_score=0.5)] == ["a"]
assert len(top_k([1, 0], docs, 50)) == 2
assert top_k([1, 0], [], 5) == []
'''),
    ],
    r'''
import math


def cosine(a, b):
    if len(a) != len(b):
        raise ValueError(f"different dimensions: {len(a)} and {len(b)}")
    dot = sum(x * y for x, y in zip(a, b))
    norm = math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b))
    return dot / norm if norm else 0.0


def top_k(query, docs, k, min_score=None):
    scored = [(doc_id, cosine(query, vec)) for doc_id, vec in docs]
    if min_score is not None:
        scored = [s for s in scored if s[1] >= min_score]
    # rounding keeps equal scores equal despite floating-point noise
    scored.sort(key=lambda s: (-round(s[1], 12), s[0]))
    return scored[:k]
''',
    ["Cosine is the dot product divided by the product of the two lengths.",
     "Sort with a tuple key: `(-score, doc_id)` gives best score first, then id.",
     "Two parallel vectors may give 1.0 and 0.9999999999999998. Round inside the sort key."],
    ("This is O(n) per query. When does that stop being good enough, and what changes?",
     "Tens of thousands of vectors are fine. In the millions I'd use an approximate index such as HNSW, which is far faster and gives up a "
     "little recall. I'd measure recall against this exact version, so the brute-force code stays useful as ground truth."),
))

LABS.append(LAB(
    "chunker", 2, "Chunk text with overlap", 25,
    "A favourite live-coding task. The interviewer is waiting to see if you spot the infinite loop.",
    r"""
Write `chunk(words, size, overlap)`. It takes a list of words and returns a list of chunks (each a list of words).

- Each chunk has at most `size` words. Each chunk after the first starts with the last `overlap` words of the one before.
- Every word appears in at least one chunk. The last chunk must not be made only of overlap.
- No words means no chunks.
- Raise `ValueError` if `size` is below 1, or `overlap` is negative or not smaller than `size`.

Then write `with_header(title, section, words)`, returning one string: `title > section: ` followed by the words joined with spaces. Leave out ` > section` when `section` is empty.
""",
    r'''
def chunk(words, size, overlap):
    # your code here
    return [words]


def with_header(title, section, words):
    # your code here
    return " ".join(words)
''',
    [
        ("splits with overlap", r'''
got = chunk(list("abcdefgh"), 4, 1)
assert got == [list("abcd"), list("defg"), list("gh")], f"got {got}"
'''),
        ("does not end with a chunk that is only overlap", r'''
got = chunk(list("abcdefg"), 4, 1)
assert got == [list("abcd"), list("defg")], f"got {got}"
'''),
        ("short and empty text", r'''
assert chunk(["hi"], 10, 3) == [["hi"]]
assert chunk([], 10, 3) == [], "no words should give no chunks"
'''),
        ("rejects settings that would loop forever", r'''
for size, overlap in ((5, 5), (5, 9), (0, 0), (5, -1)):
    try:
        chunk(list("abc"), size, overlap); assert False, f"size={size}, overlap={overlap} should raise ValueError"
    except ValueError: pass
'''),
        ("loses no words for many sizes", r'''
words = [str(i) for i in range(97)]
for size in range(1, 20):
    for overlap in range(size):
        cs = chunk(words, size, overlap)
        assert all(0 < len(c) <= size for c in cs)
        rebuilt = cs[0] + [w for c in cs[1:] for w in c[overlap:]]
        assert rebuilt == words, f"words lost or repeated at size={size}, overlap={overlap}"
'''),
        ("adds a header", r'''
assert with_header("Leave policy", "Sick leave", ["The", "limit", "is", "14", "days."]) == "Leave policy > Sick leave: The limit is 14 days."
assert with_header("FAQ", "", ["Hi"]) == "FAQ: Hi"
'''),
    ],
    r'''
def chunk(words, size, overlap):
    if size < 1 or overlap < 0 or overlap >= size:
        raise ValueError("need size >= 1 and 0 <= overlap < size")
    chunks, start = [], 0
    while start < len(words):
        chunks.append(words[start:start + size])
        if start + size >= len(words):
            break                      # the rest would be overlap only
        start += size - overlap
    return chunks


def with_header(title, section, words):
    where = f"{title} > {section}" if section else title
    return f"{where}: {' '.join(words)}"
''',
    ["Move the start forward by `size - overlap` each time.",
     "If that step is 0 or negative you never finish. Check it before the loop.",
     "Stop as soon as a chunk reaches the end of the text. Otherwise you add a last chunk that repeats old words."],
    ("Words are a rough unit. How would you do this for a real document?",
     "Count tokens with the embedding model's own tokenizer, split on headings and paragraphs first, and only cut inside a paragraph when it's "
     "too long. Keep tables whole with their header row, and store source, version and access groups with each chunk."),
))

LABS.append(LAB(
    "rrf-fusion", 2, "Fuse two rankings with RRF", 20,
    "Hybrid search is on most RAG checklists. This is the piece people name but can't write.",
    r"""
Write `rrf(rankings, k=60, weights=None, top=None)`.

- `rankings` is a list of ranked lists of document ids, best first.
- A document gets `weight / (k + rank)` from each list it appears in, with rank starting at **1**. Add these up.
- `weights` defaults to 1 for every list.
- If a list contains the same id twice, count only its best position.
- Return ids from best to worst, ties broken by id. Return only the first `top` when it is given.
""",
    r'''
def rrf(rankings, k=60, weights=None, top=None):
    # your code here
    return rankings[0] if rankings else []
''',
    [
        ("a document found by both searches beats one found by a single search", r'''
got = rrf([["a", "b", "c"], ["b", "d", "a"]])
assert got[0] == "b" and got[1] == "a", f"got {got}"
assert set(got) == {"a", "b", "c", "d"}
'''),
        ("ranks start at 1", r'''
# with k=0: x scores 1/1, y scores 1/2 + 1/3 = 0.83
got = rrf([["x", "y"], ["p", "q", "y"]], k=0)
assert got[:2] == ["p", "x"], f"got {got}"
assert got[2] == "y"
'''),
        ("uses weights", r'''
got = rrf([["kw"], ["vec"]], weights=[1, 3])
assert got == ["vec", "kw"], f"got {got}"
'''),
        ("counts a repeated id once, at its best rank", r'''
got = rrf([["a", "b", "b", "b", "b"], ["a"]])
assert got == ["a", "b"]
got = rrf([["x", "y", "y"], ["x2", "z"]], k=1)
assert got.index("y") > got.index("x"), f"repeats must not add up, got {got}"
'''),
        ("breaks ties by id and applies top", r'''
assert rrf([["b"], ["a"]]) == ["a", "b"]
assert rrf([["a", "b", "c"]], top=2) == ["a", "b"]
assert rrf([]) == []
'''),
    ],
    r'''
from collections import defaultdict


def rrf(rankings, k=60, weights=None, top=None):
    weights = weights or [1] * len(rankings)
    scores = defaultdict(float)
    for ranking, weight in zip(rankings, weights):
        seen = set()
        for rank, doc_id in enumerate(ranking, start=1):
            if doc_id in seen:
                continue
            seen.add(doc_id)
            scores[doc_id] += weight / (k + rank)
    ordered = sorted(scores, key=lambda d: (-scores[d], d))
    return ordered[:top]
''',
    ["`enumerate(ranking, start=1)` gives you the rank.",
     "A `defaultdict(float)` lets you add to a score without checking if it exists.",
     "`ordered[:None]` returns the whole list, so `top` needs no special case."],
    ("Why is k = 60, and what happens if you make it 1?",
     "A large k flattens the gap between rank 1 and rank 5, so agreement between lists matters more than one top hit. With k = 1 the first "
     "position of either list dominates. 60 comes from the original paper and works well enough that I'd tune other things first."),
))

LABS.append(LAB(
    "retrieval-metrics", 2, "Recall@k, MRR and nDCG", 25,
    "You can't say 'retrieval improved' without these. Interviewers ask you to define them, then to code one.",
    r"""
`results` is one ranked list of document ids. `relevant` is the set of ids that answer the question.

- `recall_at_k(results, relevant, k)`: the share of relevant ids found in the first `k`.
- `mrr(all_results, all_relevant)`: for each question, 1 divided by the rank of the first relevant hit, or 0 if there is none. Return the average.
- `ndcg_at_k(results, gains, k)`: `gains` maps id to a relevance grade. DCG adds up `gain / log2(rank + 1)` with rank from 1. Divide by the DCG of the best possible order. Return 0 if nothing has a gain.

If `relevant` is empty, `recall_at_k` returns `None`: the question has no answer, so it must be left out of the average.
""",
    r'''
import math


def recall_at_k(results, relevant, k):
    return 0.0


def mrr(all_results, all_relevant):
    return 0.0


def ndcg_at_k(results, gains, k):
    return 0.0
''',
    [
        ("recall@k counts the share that was found", r'''
assert recall_at_k(["a", "x", "b", "y"], {"a", "b", "c"}, 2) == 1/3
assert recall_at_k(["a", "x", "b", "y"], {"a", "b", "c"}, 4) == 2/3
'''),
        ("recall@k is None for a question with no answer", r'''
assert recall_at_k(["a"], set(), 5) is None
'''),
        ("duplicates in the results don't count twice", r'''
assert recall_at_k(["a", "a", "a"], {"a", "b"}, 3) == 0.5
'''),
        ("mrr averages the first hit", r'''
got = mrr([["x", "a"], ["b"], ["q", "r"]], [{"a"}, {"b"}, {"z"}])
assert abs(got - (0.5 + 1 + 0) / 3) < 1e-9, f"got {got}"
assert mrr([], []) == 0
'''),
        ("ndcg is 1 for the ideal order and lower otherwise", r'''
g = {"a": 3, "b": 2, "c": 1}
assert abs(ndcg_at_k(["a", "b", "c"], g, 3) - 1) < 1e-9
worse = ndcg_at_k(["c", "b", "a"], g, 3)
assert 0.7 < worse < 0.9, f"got {worse}"
assert ndcg_at_k(["x"], {}, 3) == 0
'''),
        ("ndcg compares with the best order of all documents, not only the found ones", r'''
got = ndcg_at_k(["b"], {"a": 3, "b": 1}, 2)
assert abs(got - 1 / (3 + 1 / math.log2(3))) < 1e-9, f"got {got}"
'''),
    ],
    r'''
import math


def recall_at_k(results, relevant, k):
    if not relevant:
        return None
    return len(set(results[:k]) & set(relevant)) / len(relevant)


def mrr(all_results, all_relevant):
    total = 0.0
    for results, relevant in zip(all_results, all_relevant):
        for rank, doc_id in enumerate(results, start=1):
            if doc_id in relevant:
                total += 1 / rank
                break
    return total / len(all_results) if all_results else 0.0


def dcg(values):
    return sum(g / math.log2(rank + 1) for rank, g in enumerate(values, start=1))


def ndcg_at_k(results, gains, k):
    actual = dcg([gains.get(d, 0) for d in results[:k]])
    best = dcg(sorted(gains.values(), reverse=True)[:k])
    return actual / best if best else 0.0
''',
    ["Use sets for recall: the intersection of the first k results and the relevant ids.",
     "For MRR, `break` after the first hit in each list.",
     "Write a small `dcg(values)` helper and call it twice: on your order, and on the gains sorted from high to low."],
    ("Recall@50 is 0.94 and recall@5 is 0.61. What do you do?",
     "The right passage is found but ranked too low, so I add a reranker over the top 50. If recall@50 were 0.61, I'd fix search or chunking, "
     "because a reranker can't recover what was never retrieved."),
))

LABS.append(LAB(
    "judge-agreement", 3, "Can you trust your LLM judge?", 20,
    "Most candidates say 'we used an LLM judge'. Very few can show that it was right.",
    r"""
`human` and `judge` are lists of booleans of equal length. `True` means pass.

Write `agreement(human, judge)` returning a dict with:

- `accuracy`: share of equal answers
- `tpr`: of the cases people **passed**, the share the judge passed
- `tnr`: of the cases people **failed**, the share the judge failed
- `kappa`: Cohen's kappa, `(accuracy - chance) / (1 - chance)`. Chance is the probability that both say pass plus the probability that both say fail, using each one's own pass rate.

Use `None` for any value that would divide by zero. Then write `true_pass_rate(observed, tpr, tnr)`: the judge's pass rate corrected for its known errors, `(observed + tnr - 1) / (tpr + tnr - 1)`, kept between 0 and 1. Return `None` when the judge is no better than guessing (`tpr + tnr` is 1 or less).
""",
    r'''
def agreement(human, judge):
    # your code here
    return {"accuracy": 1.0, "tpr": 1.0, "tnr": 1.0, "kappa": 1.0}


def true_pass_rate(observed, tpr, tnr):
    # your code here
    return observed
''',
    [
        ("the lazy judge: 90% accurate and useless", r'''
human = [True] * 90 + [False] * 10
r = agreement(human, [True] * 100)
assert abs(r["accuracy"] - 0.9) < 1e-9
assert r["tpr"] == 1.0
assert r["tnr"] == 0.0, "it never catches a bad answer"
assert abs(r["kappa"]) < 1e-9, f"kappa should be 0, got {r['kappa']}"
'''),
        ("computes all four numbers", r'''
human = [True] * 40 + [False] * 20
judge = [True] * 36 + [False] * 4 + [True] * 5 + [False] * 15
r = agreement(human, judge)
assert abs(r["accuracy"] - 51/60) < 1e-9
assert abs(r["tpr"] - 0.9) < 1e-9 and abs(r["tnr"] - 0.75) < 1e-9
assert abs(r["kappa"] - 0.65823) < 1e-4, f"got {r['kappa']}"
'''),
        ("returns None instead of dividing by zero", r'''
r = agreement([True, True], [True, False])
assert r["tnr"] is None, "no failed cases, so tnr is unknown"
r = agreement([True, True], [True, True])
assert r["kappa"] is None
'''),
        ("corrects the pass rate", r'''
got = true_pass_rate(0.80, 0.9, 0.75)
assert abs(got - 0.55 / 0.65) < 1e-9, f"got {got}"
assert true_pass_rate(0.99, 0.9, 0.9) == 1, "keep it at most 1"
assert true_pass_rate(0.05, 0.9, 0.9) == 0, "keep it at least 0"
assert true_pass_rate(0.5, 0.5, 0.5) is None, "a coin toss can't be corrected"
'''),
    ],
    r'''
def share(hits, total):
    return hits / total if total else None


def agreement(human, judge):
    n = len(human)
    pairs = list(zip(human, judge))
    both_pass = sum(h and j for h, j in pairs)
    both_fail = sum(not h and not j for h, j in pairs)
    human_pass, judge_pass = sum(human), sum(judge)

    accuracy = share(both_pass + both_fail, n)
    kappa = None
    if n:
        p, q = human_pass / n, judge_pass / n
        chance = p * q + (1 - p) * (1 - q)
        if chance < 1:
            kappa = (accuracy - chance) / (1 - chance)
    return {"accuracy": accuracy, "tpr": share(both_pass, human_pass), "tnr": share(both_fail, n - human_pass), "kappa": kappa}


def true_pass_rate(observed, tpr, tnr):
    if tpr + tnr <= 1:
        return None
    return min(1, max(0, (observed + tnr - 1) / (tpr + tnr - 1)))
''',
    ["Count two things: both said pass, and both said fail. Everything else follows from those and the totals.",
     "tpr divides by the number people passed. tnr divides by the number people failed.",
     "Chance agreement is `p*q + (1-p)*(1-q)`, where p and q are the two pass rates."],
    ("Your judge has a TPR of 0.95 and a TNR of 0.55. Would you use it as a release gate?",
     "No. It misses almost half of the bad answers, so a regression could pass. I'd read the misses, tighten the definition of failure, add examples "
     "of the kinds it misses, and measure again on held-out labels. Until then I'd use it only to rank cases for people to review."),
))

LABS.append(LAB(
    "is-it-better", 3, "Is version B really better?", 25,
    "Saying '83% beats 80%' without this is the quickest way to lose an eval-minded interviewer.",
    r"""
**1.** `wilson(passed, total, z=1.96)` returns the `(low, high)` 95% Wilson interval for a pass rate:

- `p = passed / total`
- `centre = (p + z²/(2n)) / (1 + z²/n)`
- `half = z / (1 + z²/n) * sqrt(p(1-p)/n + z²/(4n²))`

Return `(0.0, 1.0)` when `total` is 0.

**2.** `compare(old, new)` takes two lists of booleans for the **same** cases and returns a dict: `fixed` (fail to pass), `broken` (pass to fail), and `p_value` from a two-sided sign test on the changed cases only. With `n = fixed + broken` and `m = max(fixed, broken)`, the p-value is `2 × P(X ≥ m)` for `n` fair coin tosses, at most 1. If nothing changed it is 1.

**3.** `should_ship(old, new)` is true only if `p_value < 0.05` and more was fixed than broken.
""",
    r'''
import math


def wilson(passed, total, z=1.96):
    return (0.0, 1.0)


def compare(old, new):
    return {"fixed": 0, "broken": 0, "p_value": 1.0}


def should_ship(old, new):
    return sum(new) > sum(old)
''',
    [
        ("80 out of 100 is somewhere between 71% and 87%", r'''
lo, hi = wilson(80, 100)
assert abs(lo - 0.711) < 0.001 and abs(hi - 0.867) < 0.001, f"got {lo:.3f}, {hi:.3f}"
'''),
        ("handles perfect and empty sets", r'''
lo, hi = wilson(20, 20)
assert 0.83 < lo < 0.85 and hi <= 1.0000001, f"20 out of 20 is not proof of 100%, got {lo:.3f}"
assert wilson(0, 0) == (0.0, 1.0)
'''),
        ("counts fixed and broken cases", r'''
r = compare([True, False, False, True], [True, True, False, False])
assert r["fixed"] == 1 and r["broken"] == 1 and r["p_value"] == 1, f"got {r}"
'''),
        ("9 fixed and 6 broken is noise", r'''
old = [False] * 9 + [True] * 6 + [True] * 74 + [False] * 11
new = [True] * 9 + [False] * 6 + [True] * 74 + [False] * 11
r = compare(old, new)
assert abs(r["p_value"] - 0.6072) < 0.001, f"got {r['p_value']}"
assert should_ship(old, new) is False, "3 points up, but close to a coin toss"
'''),
        ("12 fixed and 2 broken is real", r'''
old = [False] * 12 + [True] * 2 + [True] * 86
new = [True] * 12 + [False] * 2 + [True] * 86
r = compare(old, new)
assert abs(r["p_value"] - 0.01294) < 0.0005, f"got {r['p_value']}"
assert should_ship(old, new) is True
assert should_ship(new, old) is False, "significantly worse must not ship"
'''),
        ("nothing changed", r'''
assert compare([True] * 5, [True] * 5) == {"fixed": 0, "broken": 0, "p_value": 1.0}
'''),
    ],
    r'''
import math


def wilson(passed, total, z=1.96):
    if total == 0:
        return (0.0, 1.0)
    p, z2 = passed / total, z * z
    scale = 1 + z2 / total
    centre = (p + z2 / (2 * total)) / scale
    half = z / scale * math.sqrt(p * (1 - p) / total + z2 / (4 * total * total))
    return (centre - half, centre + half)


def compare(old, new):
    fixed = sum(not o and n for o, n in zip(old, new))
    broken = sum(o and not n for o, n in zip(old, new))
    n, m = fixed + broken, max(fixed, broken)
    if n == 0:
        return {"fixed": 0, "broken": 0, "p_value": 1.0}
    tail = sum(math.comb(n, i) for i in range(m, n + 1)) / 2 ** n
    return {"fixed": fixed, "broken": broken, "p_value": min(1.0, 2 * tail)}


def should_ship(old, new):
    r = compare(old, new)
    return r["p_value"] < 0.05 and r["fixed"] > r["broken"]
''',
    ["Translate the Wilson formula line by line. Name `1 + z²/n` once and reuse it.",
     "Cases that didn't change tell you nothing about which version is better, so the test ignores them.",
     "`math.comb(n, i) / 2**n` is the chance of exactly i heads in n fair tosses."],
    ("You have 100 cases and need to detect a move from 80% to 85%. Can you?",
     "Not with two independent samples: that takes about 900 cases each. Comparing on the same cases helps, because only the changed ones count. "
     "I'd also read every flipped case, since what broke often matters more than how many."),
))

LABS.append(LAB(
    "agent-loop", 4, "Build an agent loop", 35,
    "Frameworks hide this. Interviewers ask you to write it so they can see what you understand.",
    r"""
`model(messages)` stands in for a real LLM. It returns one of:

- `{"stop": "end", "text": "..."}`: finished
- `{"stop": "tools", "calls": [{"id": "1", "name": "add", "args": {...}}, ...]}`: wants tools

Write `run_agent(model, tools, task, max_steps=5)`. `tools` maps a name to a Python function called with `**args`. Return the final text.

- Start with `messages = [{"role": "user", "content": task}]`. After every model turn, append `{"role": "assistant", "content": reply}`.
- Run **all** calls in a turn and append **one** message: `{"role": "tool", "results": [{"id", "content", "error"}]}`, in the same order. `content` is `str(result)`.
- An unknown tool, or a tool that raises, must not crash the loop. Return `error: True`, with a message that includes the tool name.
- If the model repeats a call with the same name and arguments that it already made, don't run it. Return `error: True` and a message containing the word `already`.
- After `max_steps` model turns without an answer, raise `StepLimit`.
""",
    r'''
import json


class StepLimit(Exception):
    pass


def run_agent(model, tools, task, max_steps=5):
    messages = [{"role": "user", "content": task}]
    reply = model(messages)
    # your code here
    return reply.get("text")
''',
    [
        ("answers without tools", r'''
assert run_agent(lambda m: {"stop": "end", "text": "hi"}, {}, "hello") == "hi"
'''),
        ("runs a tool and sends the result back", r'''
def model(m):
    if m[-1]["role"] == "user":
        return {"stop": "tools", "calls": [{"id": "1", "name": "add", "args": {"a": 2, "b": 3}}]}
    r = m[-1]["results"][0]
    assert r["id"] == "1" and r["error"] is False, f"bad result {r}"
    return {"stop": "end", "text": "sum is " + r["content"]}
assert run_agent(model, {"add": lambda a, b: a + b}, "2+3?") == "sum is 5"
'''),
        ("answers all calls of one turn in one message", r'''
def model(m):
    if len(m) == 1:
        return {"stop": "tools", "calls": [{"id": "x", "name": "sq", "args": {"n": 2}}, {"id": "y", "name": "sq", "args": {"n": 3}}]}
    assert [q["role"] for q in m] == ["user", "assistant", "tool"], [q["role"] for q in m]
    assert [r["id"] for r in m[-1]["results"]] == ["x", "y"], "one message with both results, in order"
    return {"stop": "end", "text": ",".join(r["content"] for r in m[-1]["results"])}
assert run_agent(model, {"sq": lambda n: n * n}, "go") == "4,9"
'''),
        ("turns failures into messages the model can read", r'''
seen = []
def boom(): raise RuntimeError("db down")
def model(m):
    if len(m) == 1: return {"stop": "tools", "calls": [{"id": "1", "name": "boom", "args": {}}, {"id": "2", "name": "nope", "args": {}}]}
    seen.extend(m[-1]["results"]); return {"stop": "end", "text": "recovered"}
assert run_agent(model, {"boom": boom}, "go") == "recovered"
assert all(r["error"] is True for r in seen)
assert "boom" in seen[0]["content"] and "db down" in seen[0]["content"], seen[0]
assert "nope" in seen[1]["content"], seen[1]
'''),
        ("does not repeat an identical call", r'''
ran = []
def model(m):
    if len(m) < 5: return {"stop": "tools", "calls": [{"id": str(len(m)), "name": "pay", "args": {"rs": 10, "to": "A"} if len(m) == 1 else {"to": "A", "rs": 10}}]}
    last = m[-1]["results"][0]
    assert last["error"] is True and "already" in last["content"], last
    return {"stop": "end", "text": "ok"}
run_agent(model, {"pay": lambda rs, to: ran.append(rs)}, "pay A")
assert ran == [10], f"paid {len(ran)} times"
'''),
        ("stops at the step limit", r'''
n = []
def model(m):
    n.append(1); return {"stop": "tools", "calls": [{"id": "1", "name": "f", "args": {"i": len(n)}}]}
try:
    run_agent(model, {"f": lambda i: i}, "loop", max_steps=3); assert False, "should raise StepLimit"
except StepLimit: pass
assert len(n) == 3, f"expected 3 model turns, got {len(n)}"
'''),
    ],
    r'''
import json


class StepLimit(Exception):
    pass


def run_agent(model, tools, task, max_steps=5):
    messages = [{"role": "user", "content": task}]
    made = set()

    def run_call(call):
        name, args = call["name"], call["args"]
        signature = (name, json.dumps(args, sort_keys=True))
        if name not in tools:
            return f"unknown tool {name}; available: {sorted(tools)}", True
        if signature in made:
            return f"you already called {name} with these arguments; use the earlier result", True
        made.add(signature)
        try:
            return str(tools[name](**args)), False
        except Exception as e:
            return f"{name} failed: {e}", True

    for _ in range(max_steps):
        reply = model(messages)
        messages.append({"role": "assistant", "content": reply})
        if reply["stop"] == "end":
            return reply["text"]
        results = []
        for call in reply["calls"]:
            content, error = run_call(call)
            results.append({"id": call["id"], "content": content, "error": error})
        messages.append({"role": "tool", "results": results})
    raise StepLimit(f"no answer after {max_steps} steps")
''',
    ["The outer loop is `for _ in range(max_steps)`. Inside: call the model, append its reply, return if finished, otherwise run the tools.",
     "Put one call in a helper that returns `(content, error)`. The try/except lives there.",
     "To spot repeats, store `(name, json.dumps(args, sort_keys=True))` in a set. `sort_keys` makes the order of arguments irrelevant."],
    ("Blocking repeated calls is crude. When would it be wrong, and what would you do in production?",
     "It is wrong for reads whose answer changes, such as checking a job's status. I'd mark each tool as a read or a write, allow repeated reads with a cap, "
     "and give writes an idempotency key that the receiving system enforces. I'd also add a money and time budget."),
))

LABS.append(LAB(
    "token-bucket", 5, "Token bucket rate limiter", 25,
    "Classic backend question with an AI twist: requests cost different amounts.",
    r"""
Build a rate limiter that charges by tokens.

`TokenBucket(capacity, refill_per_second, now)` starts full. `now` is a function that returns the time in seconds.

- `try_take(cost)` returns `True` and spends the tokens if enough are available. Otherwise it returns `False` and spends nothing.
- `wait_time(cost)` returns how many seconds until `cost` tokens will be available, or 0. If `cost` is larger than the capacity it can never succeed, so raise `ValueError`.
- `settle(estimated, actual)` corrects the balance once the real usage is known. The balance may go below zero, but never above capacity.

Refill by calculation from the elapsed time. Don't use a background thread.
""",
    r'''
class TokenBucket:
    def __init__(self, capacity, refill_per_second, now):
        self.capacity = capacity
        self.rate = refill_per_second
        self.now = now
        # your code here

    def try_take(self, cost):
        return True

    def wait_time(self, cost):
        return 0

    def settle(self, estimated, actual):
        pass
''',
    [
        ("starts full, then refuses", r'''
t = [0.0]; b = TokenBucket(100, 10, lambda: t[0])
assert b.try_take(60) is True
assert b.try_take(60) is False
assert b.try_take(40) is True, "a refused request must not spend anything"
'''),
        ("refills with time, up to the capacity", r'''
t = [0.0]; b = TokenBucket(100, 10, lambda: t[0])
b.try_take(100); t[0] = 3
assert b.try_take(31) is False
assert b.try_take(30) is True
t[0] = 1000
assert b.try_take(101) is False, "must not fill past the capacity"
assert b.try_take(100) is True
'''),
        ("tells you how long to wait", r'''
t = [0.0]; b = TokenBucket(100, 10, lambda: t[0])
assert b.wait_time(50) == 0
b.try_take(100)
assert abs(b.wait_time(50) - 5) < 1e-9, b.wait_time(50)
t[0] = 2
assert abs(b.wait_time(50) - 3) < 1e-9, b.wait_time(50)
'''),
        ("an impossible request raises instead of waiting forever", r'''
b = TokenBucket(100, 10, lambda: 0.0)
try:
    b.wait_time(101); assert False, "should raise ValueError"
except ValueError: pass
'''),
        ("settles the difference between estimate and reality", r'''
t = [0.0]; b = TokenBucket(100, 10, lambda: t[0])
b.try_take(50); b.settle(50, 90)          # used 40 more than expected
assert b.try_take(11) is False and b.try_take(10) is True
b.settle(10, 40)                          # may go into debt
assert abs(b.wait_time(10) - 4) < 1e-9, b.wait_time(10)
c = TokenBucket(100, 10, lambda: 0.0); c.settle(50, 0)
assert c.try_take(101) is False, "a refund must not exceed the capacity"
'''),
    ],
    r'''
class TokenBucket:
    def __init__(self, capacity, refill_per_second, now):
        self.capacity = capacity
        self.rate = refill_per_second
        self.now = now
        self.tokens = capacity
        self.updated = now()

    def _refill(self):
        t = self.now()
        self.tokens = min(self.capacity, self.tokens + (t - self.updated) * self.rate)
        self.updated = t

    def try_take(self, cost):
        self._refill()
        if cost > self.tokens:
            return False
        self.tokens -= cost
        return True

    def wait_time(self, cost):
        if cost > self.capacity:
            raise ValueError("cost is larger than the bucket")
        self._refill()
        return max(0, (cost - self.tokens) / self.rate)

    def settle(self, estimated, actual):
        self._refill()
        self.tokens = min(self.capacity, self.tokens + estimated - actual)
''',
    ["Store two values: the current tokens and when you last updated them.",
     "Write `_refill()` once and call it at the start of every method.",
     "`settle` adds `estimated - actual`, which is negative when you used more than you guessed."],
    ("You run eight copies of this service. What breaks, and how do you fix it?",
     "Each copy has its own bucket, so users get eight times the limit. I'd move the state to Redis and do the refill and the take in one Lua script, so it's atomic. "
     "If Redis is down I'd fall back to a small local limit, not to no limit."),
))

LABS.append(LAB(
    "permission-retrieval", 5, "Retrieval that respects permissions", 25,
    "Multi-tenant access is the question that catches most RAG candidates.",
    r"""
Each document is a dict: `id`, `tenant`, `groups` (a set, where an empty set means everyone in that tenant), `score` and `text`.
A user is a dict: `id`, `tenant` and `groups` (a set).

- `search(docs, user, k)` returns the ids of the best `k` documents **this user may see**. Filter first, then cut to `k`. Sort by score, best first, then by id.
- `cache_key(user, question)` returns a key that two users share **only** if they would see the same documents. Case and extra spaces in the question must not matter.
- `check_citations(answer, allowed_ids)` finds markers like `[d12]` in the answer. It returns `(valid, invalid)`: two lists of ids, in order of first appearance, with no repeats.
""",
    r'''
import re


def search(docs, user, k):
    best = sorted(docs, key=lambda d: -d["score"])[:k]
    return [d["id"] for d in best if d["tenant"] == user["tenant"]]


def cache_key(user, question):
    return question


def check_citations(answer, allowed_ids):
    return [], []
''',
    [
        ("never returns another tenant's document", r'''
docs = [dict(id="d1", tenant="A", groups=set(), score=.5, text=""), dict(id="d2", tenant="B", groups=set(), score=.9, text="")]
assert search(docs, dict(id="u", tenant="A", groups=set()), 5) == ["d1"]
'''),
        ("filters before cutting to k", r'''
docs = [dict(id=f"b{i}", tenant="B", groups=set(), score=.9, text="") for i in range(10)] + [dict(id="a1", tenant="A", groups=set(), score=.1, text="")]
got = search(docs, dict(id="u", tenant="A", groups=set()), 3)
assert got == ["a1"], f"filtering after the cut returns nothing for this user, got {got}"
'''),
        ("checks groups", r'''
docs = [dict(id="pay", tenant="A", groups={"hr", "finance"}, score=.9, text=""), dict(id="all", tenant="A", groups=set(), score=.5, text="")]
assert search(docs, dict(id="u", tenant="A", groups={"eng"}), 5) == ["all"]
assert search(docs, dict(id="u", tenant="A", groups={"eng", "hr"}), 5) == ["pay", "all"]
'''),
        ("cache is shared only between users with equal access", r'''
hr = dict(id="1", tenant="A", groups={"hr", "eng"}); hr2 = dict(id="2", tenant="A", groups={"eng", "hr"})
eng = dict(id="3", tenant="A", groups={"eng"}); other = dict(id="4", tenant="B", groups={"hr", "eng"})
q = "What is the notice period?"
assert cache_key(hr, q) == cache_key(hr2, "  what is the  NOTICE period? "), "same access and same question should share"
assert len({cache_key(u, q) for u in (hr, eng, other)}) == 3, "different access must never share a cached answer"
assert isinstance(hash(cache_key(hr, q)), int)
'''),
        ("checks citations", r'''
got = check_citations("Up to 14 days [d3]. See also [d9] and [d3], [d1].", {"d1", "d3"})
assert got == (["d3", "d1"], ["d9"]), f"got {got}"
assert check_citations("No sources.", {"d1"}) == ([], [])
'''),
    ],
    r'''
import re


def may_see(doc, user):
    return doc["tenant"] == user["tenant"] and (not doc["groups"] or bool(doc["groups"] & user["groups"]))


def search(docs, user, k):
    visible = [d for d in docs if may_see(d, user)]
    visible.sort(key=lambda d: (-d["score"], d["id"]))
    return [d["id"] for d in visible[:k]]


def cache_key(user, question):
    return (user["tenant"], tuple(sorted(user["groups"])), " ".join(question.lower().split()))


def check_citations(answer, allowed_ids):
    cited = list(dict.fromkeys(re.findall(r"\[(d\d+)\]", answer)))
    return [c for c in cited if c in allowed_ids], [c for c in cited if c not in allowed_ids]
''',
    ["Write `may_see(doc, user)` first and use it before sorting and cutting.",
     "Sets can't be part of a dict key. Use `tuple(sorted(groups))`.",
     "`dict.fromkeys(items)` removes repeats and keeps the order."],
    ("Your vector index is approximate. What can go wrong when you filter inside the query?",
     "With a very selective filter the search may walk through mostly forbidden neighbours and return fewer than k results, or miss good ones. I'd measure recall for users with narrow access. "
     "Fixes are iterative scans, partitioning by tenant, or exact search when few documents are visible."),
))

LABS.append(LAB(
    "attention", 6, "Attention with a causal mask", 35,
    "Asked from memory at AI labs and model teams. Writing it once in plain Python makes the formula stick.",
    r"""
Matrices are lists of rows. Write:

- `softmax(xs)`: must survive large numbers. Subtract the maximum first. `-inf` entries get probability 0.
- `attention(Q, K, V, causal=False)`: returns `(output, weights)`.

Steps: the score for query `i` and key `j` is their dot product divided by `sqrt(d)`, where `d` is the length of a key. If `causal`, set scores with `j > i` to `-inf`. Softmax each row to get the weights. Each output row is the weighted sum of the rows of `V`.
""",
    r'''
import math


def softmax(xs):
    # your code here
    return xs


def attention(Q, K, V, causal=False):
    # your code here
    return V, []
''',
    [
        ("softmax adds up to 1 and keeps the order", r'''
p = softmax([1.0, 2.0, 3.0])
assert abs(sum(p) - 1) < 1e-9 and p[0] < p[1] < p[2]
assert abs(p[2] - 0.66524) < 1e-4, p
'''),
        ("softmax survives huge numbers and -inf", r'''
p = softmax([1000.0, 1001.0])
assert abs(p[1] - 0.73106) < 1e-4, p
p = softmax([0.0, float("-inf")])
assert p == [1.0, 0.0], p
'''),
        ("identical keys give an even mix", r'''
out, w = attention([[1.0, 0.0]], [[1.0, 1.0], [1.0, 1.0]], [[0.0], [10.0]])
assert abs(w[0][0] - 0.5) < 1e-9 and abs(out[0][0] - 5) < 1e-9, (out, w)
'''),
        ("scales by the square root of d", r'''
_, w = attention([[2.0, 0.0, 0.0, 0.0]], [[2.0, 0, 0, 0], [0.0, 0, 0, 0]], [[1.0], [0.0]])
e = math.exp(2)                       # score is 4 / sqrt(4) = 2
assert abs(w[0][0] - e / (e + 1)) < 1e-9, w
'''),
        ("the causal mask hides the future", r'''
X = [[1.0, 0.0], [0.0, 1.0], [1.0, 1.0]]
out, w = attention(X, X, X, causal=True)
assert w[0] == [1.0, 0.0, 0.0], f"token 0 may only see itself, got {w[0]}"
assert w[1][2] == 0.0
assert all(abs(sum(r) - 1) < 1e-9 for r in w), "every row must still add up to 1"
_, open_w = attention(X, X, X)
assert open_w[0][2] > 0, "without the mask token 0 sees token 2"
'''),
        ("output has one row per query and the width of V", r'''
out, w = attention([[1.0, 0.0]] * 2, [[1.0, 0.0]] * 3, [[1.0, 2.0, 3.0]] * 3)
assert len(out) == 2 and len(out[0]) == 3 and len(w[0]) == 3
'''),
    ],
    r'''
import math


def softmax(xs):
    m = max(xs)
    exps = [math.exp(x - m) for x in xs]
    total = sum(exps)
    return [e / total for e in exps]


def attention(Q, K, V, causal=False):
    d = len(K[0])
    weights = []
    for i, q in enumerate(Q):
        scores = [sum(a * b for a, b in zip(q, k)) / math.sqrt(d) for k in K]
        if causal:
            scores = [s if j <= i else float("-inf") for j, s in enumerate(scores)]
        weights.append(softmax(scores))
    output = [[sum(w * v[col] for w, v in zip(row, V)) for col in range(len(V[0]))] for row in weights]
    return output, weights
''',
    ["`math.exp(float('-inf'))` is 0.0, so masked entries take care of themselves.",
     "Work row by row: one query, its scores against all keys, mask, softmax.",
     "Each output cell is the sum over keys of weight times that column of V."],
    ("How do you turn this into multi-head attention, and why bother?",
     "Project Q, K and V into h smaller spaces, run attention in each, join the results and project once more. Each head can follow a different relationship. "
     "The total work stays about the same, because each head works on vectors h times shorter."),
))

LABS.append(LAB(
    "kv-cache", 6, "How many users fit on one GPU?", 20,
    "'Calculate the KV cache for a 70B model' is a common question for infrastructure-minded roles.",
    r"""
1 GiB is `2 ** 30` bytes.

- `kv_bytes_per_token(layers, kv_heads, head_dim, bytes_per_value=2)`: two values (key and value) for each layer, head and dimension.
- `kv_gib(tokens, ...)`: the cache for one sequence, in GiB.
- `max_users(gpu_gib, params_billion, weight_bits, tokens, layers, kv_heads, head_dim, reserve=0.1)`: how many sequences of `tokens` length fit at once. Keep `reserve` of the GPU free, subtract the weights, and divide what is left by the cache per sequence. Return 0 if the weights don't fit.

Weights take `params_billion * 1e9 * weight_bits / 8` bytes.
""",
    r'''
def kv_bytes_per_token(layers, kv_heads, head_dim, bytes_per_value=2):
    return 0


def kv_gib(tokens, layers, kv_heads, head_dim, bytes_per_value=2):
    return 0.0


def max_users(gpu_gib, params_billion, weight_bits, tokens, layers, kv_heads, head_dim, reserve=0.1):
    return 0
''',
    [
        ("Llama 3 70B needs 320 KB per token", r'''
assert kv_bytes_per_token(80, 8, 128) == 327_680
'''),
        ("an 8K chat needs 2.5 GiB", r'''
assert abs(kv_gib(8192, 80, 8, 128) - 2.5) < 1e-9, kv_gib(8192, 80, 8, 128)
'''),
        ("8-bit cache halves it, and full multi-head attention needs eight times more", r'''
assert kv_gib(8192, 80, 8, 128, bytes_per_value=1) == 1.25
assert kv_bytes_per_token(80, 64, 128) == 8 * kv_bytes_per_token(80, 8, 128)
'''),
        ("counts users on one 80 GiB GPU with a 4-bit 70B model", r'''
got = max_users(80, 70, 4, 8192, 80, 8, 128)
assert got == 15, f"72 GiB usable, 32.6 for weights, 39.4 left, 2.5 each: expected 15, got {got}"
'''),
        ("returns 0 when the weights don't fit", r'''
assert max_users(80, 70, 16, 8192, 80, 8, 128) == 0
'''),
        ("longer context means fewer users", r'''
a = max_users(24, 8, 4, 4096, 32, 8, 128); b = max_users(24, 8, 4, 32768, 32, 8, 128)
assert a == 35 and b == 4, f"got {a} and {b}"
'''),
    ],
    r'''
GIB = 2 ** 30


def kv_bytes_per_token(layers, kv_heads, head_dim, bytes_per_value=2):
    return 2 * layers * kv_heads * head_dim * bytes_per_value


def kv_gib(tokens, layers, kv_heads, head_dim, bytes_per_value=2):
    return tokens * kv_bytes_per_token(layers, kv_heads, head_dim, bytes_per_value) / GIB


def max_users(gpu_gib, params_billion, weight_bits, tokens, layers, kv_heads, head_dim, reserve=0.1):
    weights_gib = params_billion * 1e9 * weight_bits / 8 / GIB
    free = gpu_gib * (1 - reserve) - weights_gib
    if free <= 0:
        return 0
    return int(free // kv_gib(tokens, layers, kv_heads, head_dim))
''',
    ["Per token: 2 × layers × kv_heads × head_dim × bytes.",
     "Work in GiB all the way through and convert the weights once.",
     "Use floor division. Fifteen and a half users is fifteen."],
    ("You can serve 15 users and need 60. What are your options, cheapest first?",
     "Shorten or cap the context, quantise the cache to 8 bits, share the cached system prompt between users, and make sure batching is continuous, since most users aren't generating at the same moment. "
     "After that, add GPUs or use a smaller model that passes the same evals."),
))
