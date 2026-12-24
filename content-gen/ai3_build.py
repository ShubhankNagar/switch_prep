"""Builds the AI engineer track from ai3_*.py and checks it.

Writes to frontend/public/content:
  ai-course-3.json  the eight sprint modules (lessons s1-* ... s8-*)
  ai-labs.json      Python labs that run in the browser
  core-ai.json      the "AI Engineer Interview" subject (question bank and revision notes)
  traps-3.json      the ai-engineering trap area
  rounds-ai.json    AI interview rounds
  ai-career.json    market, pay, roles, projects and mistakes
  ai-sprint.json    the 56-day plan

Every lab is run here: its solution must pass all its tests and its starter must fail at least one.
Run: python3 content-gen/ai3_build.py   (then build_learn.py, build_catalog.py, validate_content.py)
"""
import json
import pathlib
import random
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
C = HERE.parent / "frontend/public/content"

import traps1_common  # noqa: E402
from ai3_career import CAREER  # noqa: E402
from ai3_labs import LABS  # noqa: E402
from ai3_notes import NOTES  # noqa: E402
from ai3_plan import MODULES, sprint  # noqa: E402
from ai3_questions import QUESTIONS  # noqa: E402
from ai3_rounds import ROUNDS  # noqa: E402
from ai3_traps import TRAPS  # noqa: E402

problems = []


def check(ok, message):
    if not ok:
        problems.append(message)


def spread_answers(items, options, answer, seed):
    """Answers are written mostly at one position. Move them evenly over the four, the same way on every run."""
    targets = ([0, 1, 2, 3] * (len(items) // 4 + 1))[:len(items)]
    random.Random(seed).shuffle(targets)
    for it, target in zip(items, targets):
        opts = list(it[options])
        right = opts.pop(it[answer])
        opts.insert(target, right)
        it[options], it[answer] = opts, target


def run_lab(lab, code):
    """Names of the tests that fail, each run alone like the browser worker does."""
    failed = []
    for t in lab["tests"]:
        ns = {"__name__": "lab"}
        try:
            exec(code, ns)
            exec(t["code"], ns)
        except Exception as e:
            failed.append(f"{t['name']} ({type(e).__name__}: {e})")
    return failed


# ---------- modules ----------
lab_ids = {l["id"] for l in LABS}
lessons = [l for m in MODULES for l in m["lessons"]]
check(len({l["id"] for l in lessons}) == len(lessons), "duplicate lesson id")
for l in lessons:
    n = len(l["content"].split())
    check(150 <= n <= 450, f"{l['id']}: {n} words")
    check(l["content"].count("```") % 2 == 0, f"{l['id']}: unbalanced code fence")
    check(l["exercise"] and l["say"] and l["resources"] and len(l["quiz"]) >= 2, f"{l['id']}: incomplete")
    check("lab" not in l or l["lab"] in lab_ids, f"{l['id']}: unknown lab {l.get('lab')}")
spread_answers([q for l in lessons for q in l["quiz"]], "options", "answer", 20261224)

# ---------- labs ----------
for lab in LABS:
    failed = run_lab(lab, lab["solution"])
    check(not failed, f"lab {lab['id']}: solution fails {failed}")
    check(run_lab(lab, lab["starter"]), f"lab {lab['id']}: the starter already passes")
lesson_of = {l["lab"]: f"/ai/{m['id']}/{l['id']}" for m in MODULES for l in m["lessons"] if "lab" in l}
for i, lab in enumerate(LABS, start=1):
    lab["order"] = i
    lab["lesson"] = lesson_of[lab["id"]]

# ---------- traps ----------
traps1_common.AREAS.add("ai-engineering")
problems += traps1_common.check(TRAPS)
spread_answers(TRAPS, "options", "answer", 20261225)

# ---------- questions ----------
for q in QUESTIONS:
    check(len(q["short"].split()) <= 45, f"{q['id']}: short answer too long")
subject = {
    "id": "ai-engineer-interview", "name": "AI Engineer Interview", "order": 30, "icon": "🧠",
    "description": "The questions AI engineer loops keep asking, from tokens to system design. Each has an opening line, a full answer, "
                   "the trap and the likely follow-up.",
    "notes": [{"id": i, "title": t, "content": c.strip()} for i, t, c in NOTES],
    "qa": [{"id": q["id"], "q": q["q"], "a": q["a"], "level": q["level"], "tags": q["tags"], "frequent": True} for q in QUESTIONS],
    "sources": [{"title": "AI engineer interview questions (AI Engineer Insights)", "url": "https://aiengineerinsights.com/blog/ai-engineer-interview-questions/"},
                {"title": "Awesome AI Engineer Interview", "url": "https://github.com/landthelab123/awesome-ai-engineer-interview"},
                {"title": "Evals FAQ (Hamel Husain, Shreya Shankar)", "url": "https://hamel.dev/blog/posts/evals-faq/"},
                {"title": "Demystifying evals for AI agents (Anthropic)", "url": "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents"}],
}

# ---------- plan ----------
plan = sprint()
keys = [t["key"] for d in plan["days"] for t in d["tasks"]]
check(len(keys) == len(set(keys)), f"plan: a key is scheduled twice: {sorted({k for k in keys if keys.count(k) > 1})}")
scheduled = set(keys)
for kind, ids in (("ai", [l["id"] for l in lessons]), ("lab", lab_ids), ("qa", [q["id"] for q in QUESTIONS]),
                  ("trap", [t["id"] for t in TRAPS]), ("round", [r["id"] for r in ROUNDS])):
    missing = [i for i in ids if f"{kind}:{i}" not in scheduled]
    check(not missing, f"plan: never scheduled ({kind}): {missing}")
for d in plan["days"]:
    limit = {"study": 185, "build": 280, "gate": 150}[d["kind"]]
    check(d["minutes"] <= limit, f"plan day {d['day']}: {d['minutes']} minutes")
for p in CAREER["projects"]:
    check(p["id"] in {m["id"] for m in MODULES}, f"career: unknown project module {p['id']}")

if problems:
    print("\n".join(problems))
    sys.exit(1)


def write(name, data):
    (C / name).write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n")
    print(f"{name}: {(C / name).stat().st_size // 1024} KB")


write("ai-course-3.json", {"modules": MODULES})
write("ai-labs.json", {"labs": LABS})
write("core-ai.json", {"subjects": [subject]})
write("traps-3.json", {"traps": TRAPS})
write("rounds-ai.json", {"rounds": ROUNDS})
write("ai-career.json", CAREER)
write("ai-sprint.json", plan)
mins = [d["minutes"] for d in plan["days"]]
print(f"{len(lessons)} lessons, {len(LABS)} labs, {len(QUESTIONS)} questions, {len(TRAPS)} traps, {len(ROUNDS)} rounds; "
      f"{len(keys)} plan tasks, {plan['hours']} hours")
print("minutes a day:", mins)
