"""Data for the Visa-Rules-Citation-RAG demo, and the answers of its Python check to compare the browser version with.

    PYTHONPATH=<clone>/src uv run --no-project --with numpy --with python-dotenv python tools/demos/visa-rules-citation.py <clone> <file for the answers>
"""
import json
import re
import sys
from pathlib import Path
from unittest.mock import MagicMock

for m in ("fastembed", "fastembed.common", "fastembed.common.model_description", "fastembed.rerank", "fastembed.rerank.cross_encoder", "httpx", "openai", "anthropic"):
    sys.modules[m] = MagicMock()  # the models are not needed here
sys.modules["visa_rag.llm"] = MagicMock()
from visa_rag.answer import ground, sentences  # noqa: E402
from visa_rag.corpus import load  # noqa: E402
from visa_rag.search import BM25  # noqa: E402

clone, expected = Path(sys.argv[1]), Path(sys.argv[2])
chunks = load(clone / "data/corpus")
at = {c.id: i for i, c in enumerate(chunks)}
gold = {q["id"]: q for q in map(json.loads, (clone / "evals/golden.jsonl").read_text().splitlines())}
run = json.loads((clone / "evals/results/golden-visa-rules-occ.json").read_text())
rows = run["configs"]["full"]["rows"]
docs = {c.doc_id: [c.title, c.url, c.retrieved] for c in chunks}
out = Path(__file__).parents[2] / "live/visa-rules-citation/data.json"
out.parent.mkdir(exist_ok=True)
out.write_text(json.dumps({
    "model": run["model"], "docs": docs, "chunks": [[c.doc_id, c.heading, c.text] for c in chunks],
    "asked": [{"id": r["id"], "q": gold[r["id"]]["question"], "draft": r["draft"], "answered": r["answered"], "reason": r["reason"], "right": r["correct"],
               "covered": r["answerable"], "hits": [at[i] for i in r["retrieved"]]} for r in rows],
}, ensure_ascii=False, separators=(",", ":")))

bm25, cases = BM25([c.indexed for c in chunks]), {"ground": [], "search": []}
for n, r in enumerate(rows):
    q, hits = gold[r["id"]]["question"], [at[i] for i in r["retrieved"]]
    other = rows[(n + 7) % len(rows)]["draft"]
    texts = {t for d in (r["draft"], gold[r["id"]]["reference"], other) for t in sentences(d)}
    texts |= {re.sub(r"\d", lambda m: str((int(m[0]) + 1) % 10), t, count=1) for t in texts}
    for t in sorted(texts):
        c = ground(t, q, [chunks[i] for i in hits], [])
        cases["ground"].append([q, t, hits, c and at[c.chunk.id], c and c.quotes, c and c.support])
    s = bm25.scores(q)
    cases["search"].append([q, [int(i) for i in sorted(range(len(chunks)), key=lambda i: (-round(s[i], 9), i))[:5]]])
expected.write_text(json.dumps(cases, ensure_ascii=False))
print(len(chunks), "paragraphs,", len(cases["ground"]), "checks,", sum(c[3] is not None for c in cases["ground"]), "pass")
