"""
Validates frontend/public/content/*.json: required files and fields, unique ids (per progress-key namespace),
MCQ answer indexes, that every site link in the plan, rounds and focus list points at real content, and that
every focus-list key resolves to a trackable item. Exit code 1 on any error.
Run: python3 content-gen/validate_content.py
"""
import json, pathlib, sys

from content_files import AI_COURSE_FILES, ROUND_FILES, SUBJECT_FILES, TRAP_FILES

C = pathlib.Path(__file__).resolve().parent.parent / "frontend/public/content"
errors, counts = [], {}

def load(name, optional=False):
    p = C / name
    if not p.exists():
        if not optional:
            errors.append(f"missing file {name}")
        return None
    try:
        return json.loads(p.read_text())
    except json.JSONDecodeError as e:
        errors.append(f"{name}: invalid JSON ({e})")
        return None

def need(obj, fields, where):
    for f in fields:
        if f not in obj or obj[f] in (None, "", []) and f not in ("leetcode", "askedAt", "companies", "sources", "resources", "quiz", "interviewQuestions"):
            errors.append(f"{where}: missing '{f}'")

def check_mcq(m, where):
    need(m, ["q", "options", "answer", "explanation"], where)
    if not isinstance(m.get("options"), list) or len(m.get("options", [])) != 4:
        errors.append(f"{where}: needs exactly 4 options")
    elif not isinstance(m.get("answer"), int) or not 0 <= m["answer"] < 4:
        errors.append(f"{where}: answer must be 0-3")

def unique(ids, where):
    seen = set()
    for i in ids:
        if i in seen:
            errors.append(f"{where}: duplicate id {i}")
        seen.add(i)

# DSA
dsa = []
for f in ("dsa-part1.json", "dsa-part2.json"):
    d = load(f)
    if d: dsa += d["patterns"]
unique([p["id"] for p in dsa], "dsa patterns")
unique([q["id"] for p in dsa for q in p["problems"]], "dsa problems")
for p in dsa:
    need(p, ["id", "name", "order", "intro", "problems"], f"dsa/{p.get('id')}")
    for q in p["problems"]:
        need(q, ["id", "title", "difficulty", "leetcode", "summary", "approach", "solution", "time", "space"], f"dsa/{p['id']}/{q.get('id')}")
        if q.get("difficulty") not in ("Easy", "Medium", "Hard"):
            errors.append(f"dsa/{q['id']}: bad difficulty")
counts["dsa problems"] = sum(len(p["problems"]) for p in dsa)

# System design
sd_ids = {}
hld, lld = load("system-design-hld.json"), load("system-design-lld.json")
for group, data, key in (("concepts", hld, "concepts"), ("case-studies", hld, "caseStudies"),
                         ("lld-fundamentals", lld, "fundamentals"), ("lld-problems", lld, "problems")):
    topics = (data or {}).get(key, [])
    sd_ids[group] = {t["id"] for t in topics}
    unique([t["id"] for t in topics], f"sd/{group}")
    for t in topics:
        need(t, ["id", "title", "order", "level", "minutes", "summary", "content", "keyPoints"], f"sd/{group}/{t.get('id')}")
    counts[f"sd {group}"] = len(topics)
senior = load("system-design-senior.json")
topics = (senior or {}).get("topics", [])
sd_ids["senior"] = {t["id"] for t in topics}
for t in topics:
    need(t, ["id", "title", "order", "level", "minutes", "summary", "content", "keyPoints", "kind"], f"sd/senior/{t.get('id')}")
    if t.get("kind") not in ("concept", "case-study"):
        errors.append(f"sd/senior/{t.get('id')}: kind must be concept or case-study")
counts["sd senior"] = len(topics)
# progress keys are sd:{id} without the group, so ids must be unique across groups
unique([i for g in sd_ids.values() for i in g], "sd (all groups)")

# Core subjects
subjects = []
for f in SUBJECT_FILES:
    d = load(f)
    if d: subjects += d["subjects"]
unique([s["id"] for s in subjects], "subjects")
unique([q.get("id") for s in subjects for q in s["qa"]], "core qa")
for s in subjects:
    need(s, ["id", "name", "order", "notes", "qa"], f"core/{s.get('id')}")
    unique([n["id"] for n in s["notes"]], f"core/{s['id']} notes")
    for q in s["qa"]:
        need(q, ["id", "q", "a"], f"core/{s['id']}/{q.get('id')}")
counts["core notes"] = sum(len(s["notes"]) for s in subjects)
counts["core questions"] = sum(len(s["qa"]) for s in subjects)

# Final round
days = []
for f in ("final-round-1.json", "final-round-2.json"):
    d = load(f)
    if d: days += d["days"]
if sorted(d["day"] for d in days) != list(range(1, 15)):
    errors.append(f"final round: expected days 1-14, got {sorted(d['day'] for d in days)}")
unique([x["id"] for d in days for x in d["mcqs"] + d["coding"] + d["theory"]], "final round items")
for d in days:
    for m in d["mcqs"]:
        check_mcq(m, f"final/d{d['day']}/{m.get('id')}")
    for c in d["coding"]:
        need(c, ["id", "title", "difficulty", "statement", "hints", "solution", "explanation"], f"final/d{d['day']}/{c.get('id')}")
    for t in d["theory"]:
        need(t, ["id", "q", "a"], f"final/d{d['day']}/{t.get('id')}")
counts["final mcqs"] = sum(len(d["mcqs"]) for d in days)
counts["final coding"] = sum(len(d["coding"]) for d in days)
counts["final theory"] = sum(len(d["theory"]) for d in days)

# AI course
mods = []
for f in AI_COURSE_FILES:
    d = load(f)
    if d: mods += d["modules"]
unique([m["id"] for m in mods], "ai modules")
unique([l["id"] for m in mods for l in m["lessons"]], "ai lessons")
for m in mods:
    need(m, ["id", "order", "title", "level", "lessons", "project"], f"ai/{m.get('id')}")
    for l in m["lessons"]:
        need(l, ["id", "title", "content", "exercise"], f"ai/{m['id']}/{l.get('id')}")
        for i, qz in enumerate(l.get("quiz", [])):
            check_mcq(qz, f"ai/{l['id']}/quiz{i}")
counts["ai modules"] = len(mods)
counts["ai lessons"] = sum(len(m["lessons"]) for m in mods)

# Traps
TRAP_AREAS = {"java", "concurrency", "spring", "jpa-hibernate", "sql", "dsa", "system-design", "distributed-systems",
              "api-design", "angular-js", "os-networking", "behavioral", "ai-engineering"}
traps = []
for f in TRAP_FILES:
    d = load(f)
    if d: traps += d["traps"]
unique([t["id"] for t in traps], "traps")
for t in traps:
    w = f"traps/{t.get('id')}"
    need(t, ["id", "area", "title", "level", "frequency", "prompt", "commonWrongAnswer", "whyPeopleGetItWrong", "correct",
             "interviewTip"], w)
    if t.get("area") not in TRAP_AREAS:
        errors.append(f"{w}: unknown area {t.get('area')}")
    if t.get("options") is not None:
        opts, ans = t["options"], t.get("answer")
        if not isinstance(opts, list) or not 2 <= len(opts) <= 5:
            errors.append(f"{w}: options must be a list of 2-5")
        elif not isinstance(ans, int) or not 0 <= ans < len(opts):
            errors.append(f"{w}: answer must index into options")
counts["traps"] = len(traps)

# Interview rounds
rounds_file = load("rounds.json")
rounds = [r for f in ROUND_FILES for r in (load(f) or {}).get("rounds", [])]
unique([r["id"] for r in rounds], "rounds")
for r in rounds:
    need(r, ["id", "order", "title", "icon", "summary", "format", "whatTheyTest", "rubric", "howToAce", "walkthrough",
             "commonFailures", "practice"], f"rounds/{r.get('id')}")
if rounds_file and not rounds_file.get("trends"):
    errors.append("rounds.json: missing 'trends'")
counts["interview rounds"] = len(rounds)

# Python labs. ai3_build.py also runs every solution against its tests.
labs = (load("ai-labs.json") or {}).get("labs", [])
unique([l["id"] for l in labs], "labs")
for l in labs:
    need(l, ["id", "week", "title", "minutes", "why", "brief", "starter", "tests", "solution", "hints", "followUp", "lesson"], f"labs/{l.get('id')}")
counts["python labs"] = len(labs)

# ---------- links and keys ----------
dsa_index = {p["id"]: {q["id"] for q in p["problems"]} for p in dsa}
subject_ids = {s["id"] for s in subjects}
ai_index = {m["id"]: {l["id"] for l in m["lessons"]} for m in mods}
trap_ids = {t["id"] for t in traps}
round_ids = {r["id"] for r in rounds}
lab_ids = {l["id"] for l in labs}
guide = load("guide.json")
guide_ids = {s["id"] for s in (guide or {}).get("sections", [])}
# Real progress keys, in the same format as catalog.service.ts keys.*
valid_keys = {f"dsa:{q}" for qs in dsa_index.values() for q in qs}
valid_keys |= {f"sd:{i}" for g in sd_ids.values() for i in g}
valid_keys |= {f"note:{s['id']}:{n['id']}" for s in subjects for n in s["notes"]}
valid_keys |= {f"qa:{q.get('id') or q['q']}" for s in subjects for q in s["qa"]}
valid_keys |= {f"trap:{i}" for i in trap_ids} | {f"round:{i}" for i in round_ids} | {f"lab:{i}" for i in lab_ids}
valid_keys |= {f"ai:{l}" for ls in ai_index.values() for l in ls} | {f"ai:{m}:project" for m in ai_index}

STATIC = {"/guide", "/revision", "/system-design", "/final-round", "/plan", "/dsa", "/core", "/ai", "/traps", "/rounds",
          "/habits", "/focus", "/account", "/mock", "/labs", "/ai-sprint", "/ai-career", "/"}

def link_ok(link):
    path, _, query = link.partition("?")
    params = dict(p.split("=", 1) for p in query.split("&") if "=" in p)
    if "section" in params and params["section"] not in guide_ids or "qa" in params and f"qa:{params['qa']}" not in valid_keys:
        return False
    if path in STATIC:
        return True
    parts = path.strip("/").split("/")
    if parts[0] == "dsa":
        return parts[1] in dsa_index and (len(parts) == 2 or parts[2] in dsa_index[parts[1]])
    if parts[0] == "system-design":
        return len(parts) == 3 and parts[2] in sd_ids.get(parts[1], set())
    if parts[0] == "core":
        return len(parts) == 2 and parts[1] in subject_ids
    if parts[0] == "ai":
        return parts[1] in ai_index and (len(parts) == 2 or parts[2] in ai_index[parts[1]])
    if parts[0] == "final-round":
        return len(parts) == 2 and parts[1].isdigit() and 1 <= int(parts[1]) <= 14
    if parts[0] == "traps":
        return len(parts) == 2 and parts[1] in trap_ids
    if parts[0] == "rounds":
        return len(parts) == 2 and parts[1] in round_ids
    if parts[0] == "labs":
        return len(parts) == 2 and parts[1] in lab_ids
    return False

for r in rounds:
    for pr in r.get("practice", []):
        if not link_ok(pr.get("link", "")):
            errors.append(f"rounds/{r['id']}: broken practice link {pr.get('link')}")

# Plan
plan = load("plan.json")
if plan:
    for d in plan["days"]:
        unique([t.get("id") for t in d["tasks"]], f"plan day {d['day']} task ids")
        for t in d["tasks"]:
            if not t.get("id"):
                errors.append(f"plan day {d['day']}: task without id ({t.get('title')})")
            if t.get("link") and not link_ok(t["link"]):
                errors.append(f"plan day {d['day']}: broken link {t['link']}")
    counts["plan tasks"] = sum(len(d["tasks"]) for d in plan["days"])

# Focus list
focus = load("focus.json")
if focus:
    n = 0
    for tier in focus["tiers"]:
        for g in tier["groups"]:
            unique([it["key"] for it in g["items"]], f"focus/{g['id']}")
            for it in g["items"]:
                n += 1
                if it["key"] not in valid_keys:
                    errors.append(f"focus/{g['id']}: unknown key {it['key']}")
                if not link_ok(it.get("link", "")):
                    errors.append(f"focus/{g['id']}: broken link {it.get('link')}")
    counts["focus items"] = n

# AI sprint: every task ticks a real item, or a key of its own ("aiplan:...") when it has no page
sprint = load("ai-sprint.json")
if sprint:
    if [d["day"] for d in sprint["days"]] != list(range(1, 57)):
        errors.append("ai-sprint: expected days 1-56 in order")
    unique([t["key"] for d in sprint["days"] for t in d["tasks"]], "ai-sprint keys")
    for d in sprint["days"]:
        for t in d["tasks"]:
            w = f"ai-sprint day {d['day']}/{t.get('id')}"
            need(t, ["id", "key", "type", "title", "minutes"], w)
            if t["key"] != f"aiplan:d{d['day']}:{t['id']}" and t["key"] not in valid_keys:
                errors.append(f"{w}: unknown key {t['key']}")
            if t.get("link") and not link_ok(t["link"]):
                errors.append(f"{w}: broken link {t['link']}")
    counts["sprint tasks"] = sum(len(d["tasks"]) for d in sprint["days"])
career = load("ai-career.json")
if career:
    need(career, ["updated", "caveat", "headlines", "skills", "payIndia", "payUs", "roles", "projects", "mistakes", "jobs", "sources"], "ai-career")
    source_ids = {s["id"] for s in career["sources"]}
    for used in [h["src"] for h in career["headlines"]] + [career["payIndia"]["src"], career["payUs"]["src"]]:
        if used not in source_ids:
            errors.append(f"ai-career: unknown source {used}")

counts["guide sections"] = len((guide or {}).get("sections", []))

# Catalog index: must be regenerated whenever content changes
if not errors:
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
    import build_catalog
    catalog = load("catalog.json")
    if catalog is not None and catalog != build_catalog.build():
        errors.append("catalog.json is out of date: run python3 content-gen/build_catalog.py")
    if load("outline.json") != json.loads(json.dumps(build_catalog.build_outline())):
        errors.append("outline.json is out of date: run python3 content-gen/build_catalog.py")
    counts["catalog items"] = len((catalog or {}).get("items", []))

# Learning overlays (learn-*.json): ids must exist, coverage of DSA and focus Q&A, files up to date
if not errors:
    import build_learn
    expected = build_learn.build_all()
    for name, data in expected.items():
        if load(name) != data:
            errors.append(f"{name} is out of date: run python3 content-gen/build_learn.py")
    dsa_ids = {q for qs in dsa_index.values() for q in qs}
    learn_dsa = expected["learn-dsa.json"]["problems"]
    errors += [f"learn-dsa: unknown problem {i}" for i in learn_dsa if i not in dsa_ids]
    errors += [f"learn-dsa: no coaching for {i}" for i in sorted(dsa_ids - set(learn_dsa))]
    qa_ids = {q.get("id") for s in subjects for q in s["qa"]}
    note_ids = {f"{s['id']}:{n['id']}" for s in subjects for n in s["notes"]}
    learn_core = expected["learn-core.json"]
    errors += [f"learn-core: unknown qa {i}" for i in learn_core["qa"] if i not in qa_ids]
    errors += [f"learn-core: unknown note {i}" for i in learn_core["notes"] if i not in note_ids]
    for tier in (focus or {}).get("tiers", []):
        for g in tier["groups"]:
            for it in g["items"]:
                k = it["key"]
                if k.startswith("qa:") and k[3:] not in learn_core["qa"] and k[3:] not in learn_core["dupOf"]:
                    errors.append(f"learn-core: focus question {k[3:]} has no short answer")
                if k.startswith("note:") and k[5:] not in learn_core["notes"]:
                    errors.append(f"learn-core: focus chapter {k[5:]} has no takeaways")
    core_set = set(learn_core["core"])
    errors += [f"learn-core: core question {i} does not exist" for i in core_set if i not in qa_ids]
    errors += [f"learn-core: core question {i} has no short answer" for i in sorted(core_set) if i not in learn_core["qa"]]
    for dup, main in learn_core["dupOf"].items():
        if dup not in qa_ids or main not in qa_ids:
            errors.append(f"learn-core: dupOf {dup} -> {main} names a missing question")
        if dup in core_set:
            errors.append(f"learn-core: duplicate {dup} must not be in the core set")
    counts["core questions"] = len(core_set)
    errors += [f"learn-core: core chapter {k} has no takeaways" for k in learn_core["coreNotes"] if k not in learn_core["notes"]]
    # Tier 1 of the focus list is the must-know list, so all of it must be in the core set the site shows first
    core_by_kind = {"qa": core_set, "note": set(learn_core["coreNotes"]), "sd": set(learn_core["coreSd"]),
                    "dsa": {q["id"] for p in dsa for q in p["problems"] if q.get("mustDo")}}
    for g in ((focus or {}).get("tiers") or [{}])[0].get("groups", []):
        for it in g["items"]:
            kind, _, rest = it["key"].partition(":")
            if kind in core_by_kind and rest not in core_by_kind[kind] and rest not in learn_core["dupOf"]:
                errors.append(f"focus tier 1 item {it['key']} is not in the core set (core_order.py / learn_core.py)")
    counts["coached problems"] = len(learn_dsa)
    counts["short answers"] = len(learn_core["qa"])
    counts["chapter guides"] = len(learn_core["notes"])

for k, v in counts.items():
    print(f"{k:>22}: {v}")
if errors:
    print(f"\n{len(errors)} problem(s):")
    for e in errors[:100]:
        print(" -", e)
    sys.exit(1)
print("\nAll content valid.")
