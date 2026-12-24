"""
Builds frontend/public/content/catalog.json: a small index of every trackable item (key, section, title, link,
group). The dashboard, revision list and site search load this one file instead of all the content files.

Keys must match frontend/src/app/core/catalog.service.ts `keys.*` exactly (as in build_focus.py): a mismatch makes
progress look missing. validate_content.py fails when catalog.json is out of date with the content.

Also builds outline.json: titles, summaries and counts of the big areas (core subjects, system design, AI course), plus
the file each one lives in. Section pages show the outline, and a detail page then downloads only its own file.
Run after any content change: python3 content-gen/build_catalog.py
"""
import json, pathlib, re

from content_files import AI_COURSE_FILES, ROUND_FILES, SUBJECT_FILES, TRAP_FILES

C = pathlib.Path(__file__).resolve().parent.parent / "frontend/public/content"


def load(name):
    return json.loads((C / name).read_text())


DSA_FILES = ("dsa-part1.json", "dsa-part2.json")
FINAL_FILES = ("final-round-1.json", "final-round-2.json")
SD_GROUPS = [
    ("concepts", "HLD Concepts", "system-design-hld.json", "concepts"),
    ("case-studies", "HLD Case Studies", "system-design-hld.json", "caseStudies"),
    ("lld-fundamentals", "LLD Fundamentals", "system-design-lld.json", "fundamentals"),
    ("lld-problems", "LLD / Machine Coding", "system-design-lld.json", "problems"),
    ("senior", "Senior Design (2027)", "system-design-senior.json", "topics"),
]


def by_order(xs, field="order"):
    return sorted(xs, key=lambda x: x[field])


def slug(title):
    """A chapter's address: /core/java/<slug>/. Search engines index it, so change a chapter title only with reason."""
    return re.sub(r"[^a-z0-9]+", "-", title.lower().replace("'", "")).strip("-")


def build_outline():
    core = []
    for f in SUBJECT_FILES:
        for s in load(f)["subjects"]:
            slugs = [slug(n["title"]) for n in s["notes"]]
            assert len(set(slugs)) == len(slugs) and not {"questions", "flashcards"} & set(slugs), f"chapter addresses clash in {s['id']}"
            core.append({"id": s["id"], "name": s["name"], "order": s["order"], "description": s["description"], "file": f,
                         "notes": [{"id": n["id"], "title": n["title"], "slug": g} for n, g in zip(s["notes"], slugs)],
                         "qa": [q.get("id") or q["q"] for q in s["qa"]]})
    sd = []
    for gid, name, file, field in SD_GROUPS:
        topics = [{k: t[k] for k in ("id", "title", "level", "minutes", "summary")} for t in by_order(load(file)[field])]
        sd.append({"id": gid, "name": name, "file": file, "field": field, "topics": topics})
    ai = []
    for f in AI_COURSE_FILES:
        for m in load(f)["modules"]:
            entry = {k: m[k] for k in ("id", "order", "title", "level", "weeks", "description", "track") if k in m}
            ai.append({**entry, "file": f, "lessons": [{"id": l["id"], "title": l["title"]} for l in m["lessons"]]})
    problems = [q for f in DSA_FILES for p in load(f)["patterns"] for q in p["problems"]]
    final_days = [d for f in FINAL_FILES for d in load(f)["days"]]
    # quoted in page descriptions and on the landing page, so they never go stale
    counts = {
        "patterns": sum(len(load(f)["patterns"]) for f in DSA_FILES), "problems": len(problems),
        "mustDo": sum(q["mustDo"] for q in problems), "subjects": len(core), "chapters": sum(len(s["notes"]) for s in core),
        "questions": sum(len(s["qa"]) for s in core), "designs": sum(len(g["topics"]) for g in sd),
        "traps": sum(len(load(f)["traps"]) for f in TRAP_FILES), "rounds": sum(len(load(f)["rounds"]) for f in ROUND_FILES),
        "labs": len(load("ai-labs.json")["labs"]), "lessons": sum(len(m["lessons"]) for m in ai),
        "mcqs": sum(len(d["mcqs"]) for d in final_days), "coding": sum(len(d["coding"]) for d in final_days),
        "theory": sum(len(d["theory"]) for d in final_days),
    }
    return {"counts": counts, "core": by_order(core), "sd": sd, "ai": by_order(ai)}


def build():
    plan = load("plan.json")
    dsa = by_order([p for f in DSA_FILES for p in load(f)["patterns"]])
    sd = [(gid, name, load(file)[field]) for gid, name, file, field in SD_GROUPS]
    subjects = by_order([s for f in SUBJECT_FILES for s in load(f)["subjects"]])
    final_days = by_order([d for f in FINAL_FILES for d in load(f)["days"]], "day")
    ai = by_order([m for f in AI_COURSE_FILES for m in load(f)["modules"]])
    traps = [t for f in TRAP_FILES for t in load(f)["traps"]]
    rounds = by_order([r for f in ROUND_FILES for r in load(f)["rounds"]])
    labs = by_order(load("ai-labs.json")["labs"])
    sprint = load("ai-sprint.json")

    out = []
    add = lambda key, section, title, link, group: out.append(
        {"key": key, "section": section, "title": title, "link": link, "group": group})
    for d in plan["days"]:
        for t in d["tasks"]:
            add(f"plan:d{d['day']}:{t['id']}", "plan", f"Day {d['day']}: {t['title']}", f"/plan/{d['day']}", "Plan")
    for p in dsa:
        for q in p["problems"]:
            add(f"dsa:{q['id']}", "dsa", q["title"], f"/dsa/{p['id']}/{q['id']}", p["name"])
    for gid, gname, topics in sd:
        for t in by_order(topics):
            add(f"sd:{t['id']}", "sd", t["title"], f"/system-design/{gid}/{t['id']}", gname)
    for s in subjects:
        for i, n in enumerate(s["notes"]):
            add(f"note:{s['id']}:{n['id']}", "core", n["title"], f"/core/{s['id']}?chapter={i + 1}", f"{s['name']} notes")
        for q in s["qa"]:
            qid = q.get("id") or q["q"]
            add(f"qa:{qid}", "core", q["q"], f"/core/{s['id']}?view=qa&qa={qid}", f"{s['name']} Q&A")
    for d in final_days:
        for c in d["coding"]:
            add(f"fr:{c.get('id') or ''}", "final", c["title"], f"/final-round/{d['day']}?tab=coding&item={c['id']}",
                f"Final round day {d['day']}")
        for c in d["theory"]:
            add(f"fr:{c.get('id') or ''}", "final", c["q"], f"/final-round/{d['day']}?tab=theory&item={c['id']}",
                f"Final round day {d['day']}")
    for m in ai:
        for l in m["lessons"]:
            add(f"ai:{l['id']}", "ai", l["title"], f"/ai/{m['id']}/{l['id']}", m["title"])
        add(f"ai:{m['id']}:project", "ai", f"Project: {m['project']['title']}", f"/ai/{m['id']}", m["title"])
    for t in traps:
        add(f"trap:{t['id']}", "traps", t["title"], f"/traps/{t['id']}", "Common traps")
    for r in rounds:
        add(f"round:{r['id']}", "rounds", r["title"], f"/rounds/{r['id']}", "Interview rounds")
    for l in labs:
        add(f"lab:{l['id']}", "labs", l["title"], f"/labs/{l['id']}", "Python labs")
    # sprint tasks that have no page of their own; the others share the key of the lesson, lab or question they open
    for d in sprint["days"]:
        for t in d["tasks"]:
            if t["key"].startswith("aiplan:"):
                add(t["key"], "aiplan", f"Sprint day {d['day']}: {t['title']}", f"/ai-sprint/{d['day']}", "AI sprint")
    return {"items": out}


def render(catalog):
    # one item per line: small, and diffs stay readable
    return "{\"items\": [\n" + ",\n".join(json.dumps(i, ensure_ascii=False) for i in catalog["items"]) + "\n]}\n"


def render_outline(outline):
    rows = lambda xs: json.dumps(xs) if isinstance(xs, dict) else "[\n" + ",\n".join(json.dumps(x, ensure_ascii=False) for x in xs) + "\n]"
    return "{" + ",\n".join(f'"{k}": {rows(v)}' for k, v in outline.items()) + "}\n"


if __name__ == "__main__":
    catalog = build()
    (C / "catalog.json").write_text(render(catalog))
    print(f"catalog.json: {len(catalog['items'])} items")
    outline = build_outline()
    (C / "outline.json").write_text(render_outline(outline))
    print(f"outline.json: {len(outline['core'])} subjects, {sum(len(g['topics']) for g in outline['sd'])} design topics, {len(outline['ai'])} AI modules")
