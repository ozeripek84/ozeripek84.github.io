"""Data for the Graph-vs-Agentic-RAG demo: 150 test questions, the passages each needs, and what the four systems found and answered.

    python tools/demos/graph-vs-agentic.py <clone, after `uv run gva setup`>

Questions and page titles come from MuSiQue (CC BY 4.0); no passage text is copied.
"""
import json
import sys
from collections import defaultdict
from pathlib import Path

clone = Path(sys.argv[1])
lines = lambda name: [json.loads(x) for x in (clone / "data" / f"{name}.jsonl").read_text().splitlines()]  # noqa: E731
titles, questions = {p["id"]: p["title"] for p in lines("passages")}, {q["id"]: q for q in lines("questions")}
SYSTEMS = ["plain", "graph", "agent", "agent-graph"]
exact = defaultdict(lambda: [0] * len(SYSTEMS))
for r in json.loads((clone / "evals/results/answers-qwen3.5_4b.json").read_text())["rows"]:
    if r["system"] in SYSTEMS:
        exact[r["id"]][SYSTEMS.index(r["system"])] += r["exact"]
used, rows = [], []


def at(passage):
    if titles[passage] not in used:
        used.append(titles[passage])
    return used.index(titles[passage])


for r in json.loads((clone / "evals/results/retrieval.json").read_text())["rows"]:
    if not r["answerable"]:
        continue
    q = questions[r["id"]]
    for s in SYSTEMS:
        assert r["systems"][s]["found"] == [p in r["systems"][s]["passages"] for p in q["support"]], r["id"]
    rows.append({"q": q["text"], "answer": q["answers"][0], "hops": q["hops"], "needs": [at(p) for p in q["support"]],
                 "found": ["".join("1" if f else "0" for f in r["systems"][s]["found"]) for s in SYSTEMS],
                 "calls": [r["systems"][s]["calls"] for s in SYSTEMS], "read": [[at(p) for p in r["systems"][s]["passages"]] for s in SYSTEMS], "exact": exact[r["id"]]})
out = Path(__file__).parents[2] / "live/graph-vs-agentic/data.json"
out.parent.mkdir(exist_ok=True)
out.write_text(json.dumps({"titles": used, "rows": rows}, ensure_ascii=False, separators=(",", ":")))
share = [sum(map(lambda r: r["found"][i].count("1") / r["hops"], rows)) / len(rows) for i in range(4)]
print(len(rows), "questions,", out.stat().st_size, "bytes, passages found:", [round(100 * s, 1) for s in share], "exact:", [round(sum(r["exact"][i] for r in rows) / 4.5, 1) for i in range(4)])
from collections import Counter
print(Counter((r["hops"], tuple(f.count("0") == 0 for f in r["found"])) for r in rows))
for r in rows:
    f = [x.count("0") == 0 for x in r["found"]]
    if f[0] != f[1] or f[0] != f[2]: print(f, r["exact"], r["hops"], r["q"], "|", r["answer"], "|", [used[i] for i in r["needs"]])
