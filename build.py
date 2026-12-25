"""Builds index.html from projects.json. Run: python3 build.py   (--check: fail if index.html is out of date)"""
import json
import sys
from html import escape
from pathlib import Path
from string import Template

ROOT = Path(__file__).parent
OWNER = "https://github.com/ozeripek84/"
FIELDS = {"genai": "GenAI / RAG", "ml": "RAG evaluation", "automation": "AI automation"}
FILTERS = ("ml", "automation")  # every project here is about RAG, so that tag would filter nothing


def bar(b):
    return (f'        <li{" class=\"mine\"" if b.get("mine") else ""}><span>{escape(b["label"])}</span>'
            f'<span class="value">{escape(b["show"])}</span>'
            f'<span class="bar" style="--v:{b["value"] / b["of"]:.4f}"></span></li>')


def scene(name, text, bars=None):
    data = f" data-bars='{escape(json.dumps(bars), quote=True)}'" if bars else ""
    return (f'<div class="scene" data-scene="{name}"{data} role="img" aria-label="{escape(text)}">'
            f'<img src="posters/{name}.webp" alt="" width="1200" height="640" loading="lazy"></div>')


def ends(projects):
    """the last card of a view is wide when the wide first card leaves an odd number behind it"""
    views = {"all": projects, **{k: [p for p in projects if k in p["fields"]] for k in FIELDS}}
    return [(k, v[-1]["repo"]) for k, v in views.items() if len(v) % 2 == 0]


def project(p, i, last):
    unknown = set(p["fields"]) - set(FIELDS)
    if unknown:
        sys.exit(f'{p["repo"]}: unknown field {unknown}')
    lost = p.get("lost")
    # a record without its own scene gets jars of marbles filled from its bars
    own = p.get("scene")
    toy = scene(own, p["scene_text"]) if own else scene(
        "jars", p["measure"], [{"v": b["value"] / b["of"], "mine": b.get("mine", False)} for b in p["bars"]])
    return "\n".join([
        f'    <article class="card tint-{i % 6 + 1} {" ".join(p["fields"])}{" card--lost" if lost else ""}{"".join(f" end-{k}" for k, repo in last if repo == p["repo"])}">',
        f"      {toy}",
        '      <div class="card__text">',
        f'        <h3><a href="{OWNER}{p["repo"]}">{escape(p["repo"]).replace("-", "-<wbr>")}</a></h3>',
        f'        <p>{escape(p["problem"])}</p>',
        '        <ul class="fields">' + "".join(f"<li>{FIELDS[f]}</li>" for f in p["fields"]) + "</ul>",
        "      </div>",
        '      <figure class="measure">',
        *(['        <p class="lost">I measured my idea and it did not win</p>'] if lost else []),
        f'        <p class="measure__title">{escape(p["measure"])}</p>',
        '        <ul class="bars">',
        *(bar(b) for b in p["bars"]),
        "        </ul>",
        f'        <figcaption>{escape(p["note"])}</figcaption>',
        f'        <p class="tech">{escape(", ".join(p["tech"]))}</p>',
        "      </figure>",
        "    </article>",
    ])


def portrait():
    """photo.webp, photo.jpg or photo.png next to this file; an initial until there is one"""
    photo = next((n for n in ("photo.webp", "photo.jpg", "photo.png") if (ROOT / n).exists()), None)
    if photo:
        return f'<img class="portrait" src="{photo}" alt="Özer İpek" width="480" height="480">'
    return '<span class="portrait portrait--empty" aria-hidden="true">Ö</span>'


def filters(projects):
    rows = [("all", "All", len(projects))]
    rows += [(k, name, sum(k in p["fields"] for p in projects)) for k, name in FIELDS.items() if k in FILTERS]
    return "\n".join(
        f'      <input type="radio" name="field" id="f-{k}"{" checked" if k == "all" else ""}>'
        f'<label for="f-{k}">{name} <span>{n}</span></label>' for k, name, n in rows)


def build():
    projects = json.loads((ROOT / "projects.json").read_text())
    return Template((ROOT / "src/template.html").read_text()).substitute(
        css=(ROOT / "src/style.css").read_text(),
        count=len(projects),
        lost=sum(bool(p.get("lost")) for p in projects),
        portrait=portrait(),
        filters=filters(projects),
        projects="\n".join(project(p, i, ends(projects)) for i, p in enumerate(projects)),
    )


if __name__ == "__main__":
    out = ROOT / "index.html"
    if "--check" in sys.argv:
        sys.exit(0 if out.exists() and out.read_text() == build() else "index.html is out of date: run python3 build.py")
    out.write_text(build())
