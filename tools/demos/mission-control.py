"""Data for the Mission-Control-RAG demo: 90 exam questions, what five systems answered, and the knowledge graph. Second output: what the graph code should say.

    python tools/demos/mission-control.py <clone> <answers for check.mjs>

The documents are NASA press kits; works of the US government are in the public domain.
"""
import json
import random
import sys
from pathlib import Path

clone = Path(sys.argv[1])
exam, graph = (json.loads((clone / "results" / n).read_text()) for n in ("answers.json", "graph.json"))
systems = list(exam["runs"])
rows = [{"way": q["way"], "q": q["q"], "gold": q["gold"], "pages": q["pages"],
         "runs": [[r["answer"], r["correct"], r["seconds"], r["path"], r["pages"], [t for t in r["tools"] if t != "done"]]
                  for r in (exam["runs"][s][i] for s in systems)]} for i, q in enumerate(exam["questions"])]
names = graph["nodes"]
edges = [[names.index(a), names.index(b), link, page] for a, b, link, page in graph["edges"] if a in names and b in names]
out = Path(__file__).parents[2] / "live/mission-control/data.json"
out.write_text(json.dumps({"systems": systems, "rows": rows, "names": names, "edges": edges}, ensure_ascii=False, separators=(",", ":")))

near = [set() for _ in names]
for a, b, *_ in edges:
    near[a].add(b), near[b].add(a)


def way(a, b):
    """the names on the shortest way from a to b, or None; ties go to the lower number"""
    seen, line = {a: None}, [a]
    for n in line:
        if n == b:
            path = []
            while n is not None:
                path.append(n)
                n = seen[n]
            return path[::-1]
        for m in sorted(near[n]):
            if m not in seen:
                seen[m] = n
                line.append(m)
    return None


dice, busy = random.Random(1), [i for i in range(len(names)) if near[i]]
pairs = [dice.sample(busy, 2) for _ in range(1500)]
Path(sys.argv[2]).write_text(json.dumps([[a, b, sorted(near[a] & near[b]), way(a, b)] for a, b in pairs]))
print(len(rows), "questions,", len(names), "names,", len(edges), "links,", out.stat().st_size, "bytes")
