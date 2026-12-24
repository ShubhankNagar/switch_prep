"""Shared helpers for the AI sprint content (ai3_*.py). Built by ai3_build.py."""


def Q(q, options, answer, explanation):
    assert len(options) == 4 and len(set(options)) == 4 and 0 <= answer <= 3, q
    return {"q": q, "options": options, "answer": answer, "explanation": explanation}


def R(title, url, kind, note=""):
    """One study link. `note` says how long it takes and which part to use."""
    return {"title": title, "url": url, "type": kind, "note": note}


def L(id, title, minutes, idea, content, exercise, trap, say, resources, quiz, widget=None, deeper=None, lab=None):
    """A sprint lesson: one idea, the usual mistake with its fix, and the sentence to say in an interview.
    `deeper` is "module/lesson" in the full course; `lab` is a lab id; `widget` names an explainer in ai-widgets.ts."""
    out = {"id": id, "title": title, "minutes": minutes, "idea": idea, "content": content.strip(),
           "exercise": exercise.strip(), "trap": {"mistake": trap[0], "fix": trap[1]}, "say": say,
           "quiz": quiz, "resources": resources}
    for k, v in (("widget", widget), ("deeper", deeper), ("lab", lab)):
        if v:
            out[k] = v
    return out


def words(md):
    return len(md.split())
