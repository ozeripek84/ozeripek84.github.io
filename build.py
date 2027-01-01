"""Builds index.html and one page per live demo from projects.json. Run: python3 build.py   (--check: fail if a page is out of date)"""
import hashlib
import json
import sys
from html import escape
from pathlib import Path
from string import Template

ROOT = Path(__file__).parent
OWNER = "https://github.com/ozeripek84/"
FIELDS = {"genai": "GenAI / RAG", "ml": "RAG evaluation", "automation": "AI automation"}
AGENTIC = ("Agentic AI", "A model alone only talks. Here it gets tools, a plan and a job to finish, and plain code decides what it may do. Each agent was measured against simpler ways to do the same work.")
GROUPS = {  # the headings of the RAG section
    "trust": ("Answers you can trust", "They quote the page, know the date, keep secrets and stay silent when unsure."),
    "search": ("Finding the right page", "Across languages, across code, and across facts that hang together."),
    "data": ("Reports and databases", "Figures from annual reports, risk sections, scanned pages and SQL tables."),
    "agents": ("Agents and running systems", "They plan, remember, stay up when a part fails, and get graded."),
}


def slug(p):
    return p["repo"].rsplit("-", 1)[0].lower()


def demo(p):
    """the demo of a project, or None while it has none"""
    f = ROOT / "src/live" / f"{slug(p)}.html"
    return f.read_text() if f.exists() else None


def name(p):
    return escape(p["repo"]).replace("-", "-<wbr>")


def bar(b):
    return (f'        <li{" class=\"mine\"" if b.get("mine") else ""}><span>{escape(b["label"])}</span>'
            f'<span class="value">{escape(b["show"])}</span>'
            f'<span class="bar" style="--v:{b["value"] / b["of"]:.4f}"></span></li>')


def scene(p, up="", lazy=True):
    return (f'<div class="scene" data-scene="{p["scene"]}" role="img" aria-label="{escape(p["scene_text"])}">'
            f'<img src="{up}posters/{p["scene"]}.webp" alt="" width="1200" height="640"{" loading=\"lazy\"" if lazy else ""}></div>')


def notebook(p):
    """the executed notebook, which GitHub shows with its charts"""
    return f'<a class="btn" href="{OWNER}{p["repo"]}/blob/main/{p["notebook"] if isinstance(p["notebook"], str) else "walkthrough.ipynb"}">Notebook<span class="sr"> {escape(p["repo"])}</span></a>' if p.get("notebook") else ""


def card(p):
    head = p.get("headline")
    live = f'<a class="btn btn--primary" href="live/{slug(p)}/">Try it live<span class="sr"> {escape(p["repo"])}</span></a>' if demo(p) else ""
    return "\n".join(filter(None, [
        '      <article class="card">',
        f"        {scene(p)}",
        '        <div class="card__text">',
        f'          <h4>{name(p)}</h4>',
        f'          <p>{escape(p["problem"])}</p>',
        "        </div>",
        f'        <p class="headline"><strong>{escape(head["show"])}</strong> {escape(head["text"])}</p>' if head else f'        <p class="headline">{escape(p["wip"])}</p>',
        '        <p class="lost">My own idea did not win</p>' if p.get("lost") else "",
        '        <p class="lost">In progress</p>' if "wip" in p else "",
        f'        <div class="actions">{live}{notebook(p)}<a class="btn" href="{OWNER}{p["repo"]}">GitHub<span class="sr"> {escape(p["repo"])}</span></a></div>',
        "      </article>",
    ]))


def group(key, projects):
    title, line = GROUPS[key]
    mine = [p for p in projects if p["group"] == key]
    return "\n".join([
        f'    <section class="group group--{key}" aria-labelledby="g-{key}">',
        f'      <h3 id="g-{key}">{title}</h3>',
        f"      <p>{line}</p>",
        f'      <div class="cards cards--{len(mine)}">',
        *(card(p) for p in mine),
        "      </div>",
        "    </section>",
    ])


def portrait():
    """photo.webp, photo.jpg or photo.png next to this file; an initial until there is one"""
    photo = next((n for n in ("photo.webp", "photo.jpg", "photo.png") if (ROOT / n).exists()), None)
    if photo:
        return f'<img class="portrait" src="{photo}" alt="Özer İpek" width="480" height="480">'
    return '<span class="portrait portrait--empty" aria-hidden="true">Ö</span>'


def measured(p):
    if "bars" not in p:
        return f'<p class="lead">{escape(p["wip"])}</p>'
    return "\n".join(filter(None, [
        '<p class="lost">I measured my own idea and it did not win</p>' if p.get("lost") else "",
        f'      <p class="measure__title">{escape(p["measure"])}</p>',
        f'      <ul class="bars{" bars--lost" if p.get("lost") else ""}">',
        *(bar(b) for b in p["bars"]),
        "      </ul>",
        f'      <p>{escape(p["note"])}</p>',
        f'      <p class="measure__title">Why the score stops here</p>\n      <p>{escape(p["why"])}</p>' if "why" in p else "",
        f'      <p class="measure__title">The model is small, on purpose</p>\n      <p>{escape(p["model"])}</p>' if "model" in p else "",
    ]))


def others(p, projects):
    """the other demos under the same heading, then the first of the next heading"""
    ready = [q for q in projects if demo(q)]
    near = [q for q in ready if q["group"] == p["group"] and q is not p]
    near += [q for q in ready[ready.index(p) + 1:] + ready[:ready.index(p)] if q not in near]
    return "\n".join(f'    <a class="more__link group--{q["group"]}" href="../{slug(q)}/"><img src="../../posters/{q["scene"]}.webp" alt="" width="1200" height="640" loading="lazy"><b>{name(q)}</b></a>'
                     for q in near[:4])


def pages():
    projects = json.loads((ROOT / "projects.json").read_text())
    rag, ml, agentic = [p for p in projects if p["group"] in GROUPS], [p for p in projects if p["group"] == "ml"], [p for p in projects if p["group"] == "agentic"]
    unknown = [p["repo"] for p in projects if p["group"] not in {"ml", "agentic", *GROUPS} or set(p["fields"]) - set(FIELDS)]
    if unknown:
        sys.exit(f"unknown group or field: {unknown}")
    version = hashlib.sha256((ROOT / "style.css").read_bytes()).hexdigest()[:8]
    yield ROOT / "index.html", Template((ROOT / "src/template.html").read_text()).substitute(
        version=version, count=len(rag), lost=sum(bool(p.get("lost")) for p in rag), portrait=portrait(),
        models=f'<div class="cards cards--{len(ml)}">\n' + "\n".join(card(p) for p in ml) + "\n    </div>",
        groups="\n".join(group(k, rag) for k in GROUPS),
        agentic_title=AGENTIC[0], agentic_line=AGENTIC[1], agentic=f'<div class="cards cards--{len(agentic)}">\n' + "\n".join(card(p) for p in agentic) + "\n    </div>",
    )
    page = Template((ROOT / "src/live.html").read_text())
    for p in projects:
        if not (inside := demo(p)):
            continue
        yield ROOT / "live" / slug(p) / "index.html", page.substitute(
            version=version, slug=slug(p), repo=p["repo"], name=name(p), problem=escape(p["problem"]), group=p["group"], github=OWNER + p["repo"], notebook=notebook(p),
            kind={"ml": "model", "agentic": "agent"}.get(p["group"], "RAG"), scene=scene(p, "../../", lazy=False), demo=inside.rstrip(),
            runs=escape(p["runs"]), recorded=f'<div><dt>Recorded earlier</dt><dd>{escape(p["recorded"])}.</dd></div>' if p.get("recorded") else "",
            state='<p class="lost lost--top">In progress: the results are not final</p>' if "wip" in p else "", read="Read the code so far" if "wip" in p else "Read the code and the full results",
            measured=measured(p), tech=escape(", ".join(p["tech"])), more=others(p, projects),
        )


if __name__ == "__main__":
    old = []
    for path, html in pages():
        if "--check" in sys.argv:
            old += [] if path.exists() and path.read_text() == html else [str(path.relative_to(ROOT))]
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(html)
    if old:
        sys.exit(f"out of date: {', '.join(old)}; run python3 build.py")
