"""Data for the Defence-Research-Agentic-RAG demo: the 48 test questions with what both systems did, and the planner's steps for many more.

    PYTHONPATH=<clone>/src python tools/demos/defence-research-agentic.py <clone> <file for the answers>

No text and no figure of NATO is copied: only the names of the documents, their links, and the names of the countries and years in the tables.
"""
import json
import random
import re
import sys
import types
from dataclasses import asdict
from pathlib import Path

import yaml

for name in ("qdrant_client", "dotenv"):  # not needed to plan
    fake = types.ModuleType(name)
    fake.QdrantClient, fake.models, fake.load_dotenv = object, types.SimpleNamespace(SparseVector=None), lambda *a, **k: None
    sys.modules.setdefault(name, fake)
from defence_research import figures, planner, sources, store  # noqa: E402

clone, expected = Path(sys.argv[1]), Path(sys.argv[2])
listed = sources.manifest()
if not (sources.config.DATA / "figures.sqlite").exists():
    import urllib.request

    table = sources.config.DATA / "figures-2026.xlsx"
    if not table.exists():
        table.write_bytes(urllib.request.urlopen(urllib.request.Request(listed["figures"]["url"], headers={"User-Agent": "Mozilla/5.0"}), timeout=60).read())
    sources.write_figures(sources.read_figures(table), sources.config.DATA / "figures.sqlite")
recorded = {name: json.loads((clone / f"evals/results/{name}.json").read_text())["rows"] for name in ("agent", "agent-model", "baseline-model")}
gold = yaml.safe_load((clone / "evals/gold.yaml").read_text())


class NoRouter:  # the browser has no embedding model: only the rules decide
    def route(self, text):
        return "figures"


planner.router = lambda: NoRouter()
steps = lambda q: [[s.tool, s.query, list(s.documents)] for s in planner.plan_with_rules(q)]  # noqa: E731


def read(question):
    try:
        r = asdict(figures.parse(question))
        return [r[k] for k in ("metric", "countries", "years", "operation", "compare", "threshold")]
    except figures.NoData as e:
        return str(e)


def evidence(line):
    one, *others = line.split("|")
    place, ref = one.split("/", 1)
    if place in figures_labels:
        country, year = ref.split("/")
        return [f"Table: {figures_labels[place]}, {'all Allies' if country == '*' else country}, {year}", listed["figures"]["url"]]
    doc = next(d for d in listed["documents"] if d["id"] == place)
    number = re.fullmatch(r"(article-)?(\d+)[a-z]?", ref)
    text = doc["title"] + (f", {'Article' if number[1] else 'paragraph'} {number[2]}" if number else "")
    return [text + (" or one that says the same" if others else ""), doc["url"]]


figures_labels = {m: label for m, label, _ in sources.METRICS.values()}
tidy = lambda text: re.sub(r"(\d+)\.0\b", r"\1", text.replace("[", "").replace("]", ""))  # noqa: E731
rows, agree = [], 0
for q in gold:
    a, b = ([r for r in recorded[n] if r["id"] == q["id"]] for n in ("agent-model", "baseline-model"))
    tools = [s[0] for s in steps(q["question"])]
    agree += tools == a[0]["tools"]
    rows.append({"question": q["question"], "type": q["type"], "tools": a[0]["tools"], "need": [evidence(e) for e in q.get("evidence") or []],
                 "agent": {"right": [int(r["correct"]) for r in a], "found": a[0]["evidence"], "refused": [tidy(t) for t in a[0]["refused"]], "by": a[0]["written_by"], "calls": a[0]["tool_calls"], "status": a[0]["status"]},
                 "plain": {"right": [int(r["correct"]) for r in b], "found": b[0]["evidence"], "invented": sorted({f"{n:g}" for r in b for n in r["uncovered_numbers"]}), "status": b[0]["status"]}})
folder = Path(__file__).parents[2] / "live/defence-research-agentic"
folder.mkdir(exist_ok=True)
data = {"rows": rows, "documents": [[d["id"], d["title"], d["names"], d["url"]] for d in listed["documents"]], "countries": figures._countries(), "first": figures.connection().execute("SELECT MIN(year) FROM figures").fetchone()[0], "last": figures.last_year(), "labels": figures_labels,
        "metrics": figures.METRIC_PATTERNS, "aliases": figures.ALIASES, "stop": sorted(store.STOPWORDS), "same": [agree, len(rows)]}
(folder / "data.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))

dice, want = random.Random(3), []
asked = [q["question"] for f in ("gold", "first", "dev") for q in yaml.safe_load((clone / f"evals/{f}.yaml").read_text())]
lines = yaml.safe_load((clone / "data/router_examples.yaml").read_text())
asked += lines["documents"] + lines["figures"]
places, years = ["Poland", "Turkey", "the U.S.", "Germany", "that country", "Britain", "Slovakia", "all Allies together", "Finland"], ["2014", "2019", "2023", "2026", "2005"]
for q in list(asked):
    other = dice.choice(asked)
    asked += [f"{q.rstrip('?')}, and {other[0].lower()}{other[1:]}", re.sub(r"\b20\d\d\b", lambda m: dice.choice(years), q)]
    for c in figures.find_countries(q)[:1]:
        asked.append(q.replace(c, dice.choice(places)))
want = [[q, steps(q), read(q)] for q in dict.fromkeys(asked)]
expected.write_text(json.dumps(want, ensure_ascii=False))
print(len(rows), "questions,", len(want), "plans; rules alone choose the recorded tools in", agree, "of", len(rows), (folder / "data.json").stat().st_size, "bytes")
