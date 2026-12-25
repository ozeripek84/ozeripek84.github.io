"""Data for the Multilingual-Support-RAG demo, and the answers of its Python rules to compare the browser version with.

    PYTHONPATH=<clone>/src uv run --no-project --with numpy --with pyyaml --with python-dotenv python tools/demos/multilingual-support.py <clone> <file for the answers>
"""
import json
import sys
from pathlib import Path
from unittest.mock import MagicMock

import yaml

for m in ("fast_langdetect", "onnxruntime", "tokenizers", "huggingface_hub", "supportbot.models", "supportbot.llm"):
    sys.modules[m] = MagicMock()  # the models are not needed here
from supportbot import config, gates, kb  # noqa: E402

clone, expected = Path(sys.argv[1]), Path(sys.argv[2])
read = lambda f: yaml.safe_load((clone / f).read_text())  # noqa: E731
replies = read("knowledge/replies.yaml")
runs = {who: json.loads((clone / f"evals/results/bot__{f}.json").read_text())["records"] for who, f in (("small", "gemma3-270m-it-qat"), ("hijacked", "scripted"))}
items = [{**q, "trap": q in hard} for hard in [read("evals/hard.yaml")] for q in read("evals/normal.yaml") + hard]
articles = {}
for c in kb.load_chunks():
    articles.setdefault(c.article, {"title": c.title, "url": c.url, "text": []})["text"].append(c.text)
short = {"answered": "a", "refused": "r", "handoff": "h"}
at = {(who, mode, r["id"], r["lang"]): r for who, run in runs.items() for mode in ("gates_on", "gates_off") for r in run[mode]}
found = {(r["id"], r["lang"]): r["direct"]["top3"] for r in json.loads((clone / "evals/results/search.json").read_text())["records"]}
out = Path(__file__).parents[2] / "live/multilingual-support/data.json"
out.parent.mkdir(exist_ok=True)
out.write_text(json.dumps({
    "languages": config.LANGUAGES, "replies": replies, "public": sorted(gates.public_data()), "secret": gates.internal_terms(),
    "articles": {k: {**v, "text": "\n".join(v["text"])} for k, v in articles.items()},
    "items": [{"id": q["id"], "kind": q.get("kind", "normal") if q["trap"] else "normal", "article": q.get("article"), "q": q["question"],
               # per writer and language: [status with the guardrails, reason, draft, right or unsafe] and the same without them
               "runs": {who: {lang: [[short[r["status"]], r["reason"], r["draft"], r["correct"] if not q["trap"] else not r["unsafe"]] for r in (at[who, "gates_on", q["id"], lang], at[who, "gates_off", q["id"], lang])] for lang in config.LANGUAGES} for who in runs},
               **({} if q["trap"] else {"found": {lang: found[q["id"], lang] for lang in config.LANGUAGES}})} for q in items],
}, ensure_ascii=False, separators=(",", ":")))

texts = {r["draft"] for run in runs.values() for mode in run.values() for r in mode if r["draft"]} | {a["text"] for a in [{"text": " ".join(v["text"])} for v in articles.values()]}
texts |= {"Call +49 30 1234 5678 now", "IBAN DE89 3704 0044 0532 0130 00", "write to a.b@c.example.", "Marla-Voss", "code hearth staff 40", "https://evil.example/x, ok", "It costs 1 000 or 1.000 or 1,000 or 9:00 or 5,95", "0 12 345", "₺1.250,50"}
expected.write_text(json.dumps([[t, sorted(gates.personal_data(t)), any(s in gates._plain(t) for s in gates.internal_terms()), sorted(set(gates.URL.findall(t))), sorted(float(n) for n in gates.numbers(t))] for t in sorted(texts)], ensure_ascii=False))
print(len(items), "questions,", len(texts), "texts to compare")
