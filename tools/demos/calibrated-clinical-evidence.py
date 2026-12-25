"""Data for the Calibrated-Clinical-Evidence-RAG demo: every recorded test answer with its two signals of confidence.

    python3 tools/demos/calibrated-clinical-evidence.py <clone>      needs numpy, scipy and scikit-learn
"""
import json
import sys
from pathlib import Path
from unittest.mock import MagicMock

clone = Path(sys.argv[1])
sys.path[:0] = [str(clone / "evals"), str(clone / "src")]
for unused in ("qdrant_client", "onnxruntime", "tokenizers", "huggingface_hub", "bs4", "dotenv"):  # only needed to search and ask
    sys.modules.setdefault(unused, MagicMock())
import measure  # noqa: E402
import run  # noqa: E402

answers = run.load("guidelines-qwen3.5_4b")
rows = [r for r in measure.guideline_rows(answers) if r["part"] == "test"]
asked = {q["id"]: q for q in run.questions()}
given = sorted((r for r in rows if r["outcome"] != "silent"), key=lambda r: (r["id"], r["run"]))
ids = sorted({r["id"] for r in rows})
out = Path(__file__).parents[2] / "live/calibrated-clinical-evidence" / "data.json"
out.write_text(json.dumps({
    "model": answers["model"], "asked": len(rows), "questions": {i: asked[i]["question"] for i in ids},
    "answers": [[r["id"], r["run"], int(r["outcome"] == "right"), r["said"], r["repeated"]] for r in given],
}, ensure_ascii=False, separators=(",", ":")))
print(len(rows), "asked,", len(given), "answered,", out.stat().st_size // 1024, "KB")
for name in ("said", "repeated"):
    sure = [r for r in given if r[name] >= 0.9]
    print(name, sum(r["outcome"] == "right" for r in sure), "of", len(sure), "right at 90% or more")
print(json.dumps(json.loads((clone / "evals/results/measured.json").read_text())["guidelines"].get("sure"))[:600])
