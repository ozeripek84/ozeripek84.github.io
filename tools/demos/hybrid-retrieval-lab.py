"""Data for the Hybrid-Retrieval-Lab-RAG demo: the score of every question and method, and the project's own intervals.

    python3 tools/demos/hybrid-retrieval-lab.py <clone>
"""
import json
import sys
from pathlib import Path

clone = Path(sys.argv[1])
quality = json.loads((clone / "evals/results/quality.json").read_text())
cost = json.loads((clone / "evals/results/cost.json").read_text())
rows = [json.loads(line) for line in (clone / "evals/results/per_query.jsonl").read_text().splitlines()]
METHODS = ["bm25", "minilm", "bge", "hybrid", "hybrid_tuned", "hybrid_rerank"]
sets = {}
for name, d in quality["datasets"].items():
    mine = [r for r in rows if r["dataset"] == name]
    ms = {m: v["p50_ms"] for m, v in cost["datasets"][name].items()}
    sets[name] = {
        "documents": d["documents"], "scores": {m: [r[m] for r in mine] for m in METHODS},
        "ms": {**ms, "hybrid_tuned": ms["hybrid"]},  # the same steps, only the weight differs
        "project": [{k: c[k] for k in ("a", "b", "diff", "low", "high") if k in c} for c in d["comparisons"]],
        "means": {m: d["methods"][m]["ndcg_at_10"] for m in METHODS},
    }
codes = quality["identifier_slice"]["rows"]
sets["codes"] = {"scores": {m: [int(r[m] is not None and r[m] <= 10) for r in codes] for m in METHODS}, "example": codes[0]["query"]}
out = Path(__file__).parents[2] / "live/hybrid-retrieval-lab/data.json"
out.parent.mkdir(exist_ok=True)
out.write_text(json.dumps({"machine": cost["machine"], "sets": sets}, separators=(",", ":")))
