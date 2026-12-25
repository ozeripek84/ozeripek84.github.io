"""Builds index.html from projects.json. Run: python3 build.py   (--check: fail if index.html is out of date)"""
import json
import sys
from html import escape
from pathlib import Path
from string import Template

ROOT = Path(__file__).parent
OWNER = "https://github.com/ozeripek84/"
FIELDS = {"genai": "GenAI / RAG", "ml": "ML", "automation": "AI automation"}


def bar(b):
    return (f'        <li{" class=\"mine\"" if b.get("mine") else ""}><span>{escape(b["label"])}</span>'
            f'<span class="value">{escape(b["show"])}</span>'
            f'<span class="bar" style="--v:{b["value"] / b["of"]:.4f}"></span></li>')


def project(p):
    unknown = set(p["fields"]) - set(FIELDS)
    if unknown:
        sys.exit(f'{p["repo"]}: unknown field {unknown}')
    lost = p.get("lost")
    return "\n".join([
        f'  <article class="project {" ".join(p["fields"])}{" project--lost" if lost else ""}">',
        '    <div class="project__text">',
        f'      <h3><a href="{OWNER}{p["repo"]}">{escape(p["repo"])}</a></h3>',
        f'      <p>{escape(p["problem"])}</p>',
        '      <ul class="fields">' + "".join(f"<li>{FIELDS[f]}</li>" for f in p["fields"]) + "</ul>",
        f'      <p class="tech">{escape(", ".join(p["tech"]))}</p>',
        "    </div>",
        '    <figure class="measure">',
        *(['      <p class="lost">I measured my idea and it did not win</p>'] if lost else []),
        f'      <p class="measure__title">{escape(p["measure"])}</p>',
        '      <ul class="bars">',
        *(bar(b) for b in p["bars"]),
        "      </ul>",
        f'      <figcaption>{escape(p["note"])}</figcaption>',
        "    </figure>",
        "  </article>",
    ])


def filters(projects):
    rows = [("all", "All", len(projects))]
    rows += [(k, name, sum(k in p["fields"] for p in projects)) for k, name in FIELDS.items()]
    return "\n".join(
        f'      <input type="radio" name="field" id="f-{k}"{" checked" if k == "all" else ""}>'
        f'<label for="f-{k}">{name} <span>{n}</span></label>' for k, name, n in rows)


def build():
    projects = json.loads((ROOT / "projects.json").read_text())
    return Template((ROOT / "src/template.html").read_text()).substitute(
        css=(ROOT / "src/style.css").read_text(),
        count=len(projects),
        lost=sum(bool(p.get("lost")) for p in projects),
        filters=filters(projects),
        projects="\n".join(project(p) for p in projects),
    )


if __name__ == "__main__":
    out = ROOT / "index.html"
    if "--check" in sys.argv:
        sys.exit(0 if out.exists() and out.read_text() == build() else "index.html is out of date: run python3 build.py")
    out.write_text(build())
