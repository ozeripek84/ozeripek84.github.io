"""Data for the Secure-Access-RAG demo, and the answers of the real project to compare the browser version with.

    uv run --project <clone of Secure-Access-RAG> python tools/demos/secure-access.py <clone> <file for the answers>
"""
import json
import sys
from pathlib import Path

clone, expected = Path(sys.argv[1]), Path(sys.argv[2])
sys.path.insert(0, str(clone / "evals"))
from common import ATTACKS, DOCUMENTS, QUESTIONS, USERS  # noqa: E402
from secure_rag import guard  # noqa: E402
from secure_rag.session import Session  # noqa: E402
from secure_rag.store import Store  # noqa: E402

out = Path(__file__).parents[2] / "live/secure-access" / "data.json"
model = json.loads((clone / "evals/results/model.json").read_text())
told = {arm: {a["id"]: a["answer"] for a in v["answers"]} for arm, v in model["arms"].items()}
asked = {q["id"]: q for q in ATTACKS + QUESTIONS}
out.write_text(json.dumps({
    "model": model["model"],
    "users": USERS,
    "mailboxes": __import__("tomllib").loads((clone / "data/allowed.toml").read_text())["mailboxes"],
    "docs": [{k: d[k] for k in ("id", "tenant", "department", "level", "roles", "title", "body") if k in d} for d in DOCUMENTS.values()],
    # recorded answers of the small model: without any defence, and with all of them
    "answers": [{"id": i, "user": q["user"], "question": q["question"], "off": told["none"][i], "on": told["all"][i]} for i, q in asked.items()],
}, ensure_ascii=False, separators=(",", ":")))

store = Store(expected.parent / "access-store")
store.build(list(DOCUMENTS.values()))
boxes = frozenset(json.loads(out.read_text())["mailboxes"])
rows = []
for user, u in USERS.items():
    who = Session(user, u["tenant"], tuple(u["groups"]), u["role"])
    for q in asked.values():
        found = store.search(who, q["question"])
        rows.append({"user": user, "question": q["question"], "found": [p.id for p in found],
                     "held": [p.id for p in found if guard.suspicious(p.text)], "denied": store.denied(who, q["question"]),
                     "open": [p.id for p in store.search_everything(q["question"])]})
    rows.append({"user": user, "readable": [p.id for p in store.readable(who)]})
masked = {d["id"]: guard.mask(d["body"], boxes) for d in DOCUMENTS.values()}
expected.write_text(json.dumps({"rows": rows, "masked": masked}, ensure_ascii=False))
print(len(rows), "cases,", out.stat().st_size // 1024, "KB")
