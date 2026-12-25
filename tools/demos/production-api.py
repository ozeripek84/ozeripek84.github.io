"""Data for the Production-API-RAG demo: the settings of the service, its measured times and results, and what its two guards say in random situations.

    PYTHONPATH=<clone>/src python tools/demos/production-api.py <clone> <file for the answers>
"""
import json
import random
import sys
import types
from pathlib import Path

fake = types.ModuleType("dotenv")
fake.load_dotenv = lambda *a, **k: None
sys.modules.setdefault("dotenv", fake)
from rag_api.config import Settings  # noqa: E402
from rag_api.guard import Breaker, RateLimit  # noqa: E402

clone, expected = Path(sys.argv[1]), Path(sys.argv[2])
measured = json.loads((clone / "evals/results/operate.json").read_text())
search = measured["model_down"]["ms_p50"]  # with the model down a reader waits only for the search
settings = Settings()
data = {
    "settings": {k: getattr(settings, k) for k in ("model_slots", "model_queue", "queue_seconds", "failures_to_pause", "pause_seconds", "rate_per_minute", "rate_burst")} | {"model_seconds": measured["model_seconds"]},
    "ms": {"search": search, "write": round(measured["cache_on"]["first_time"]["ms_p50"] - search, 1), "invent": round(measured["invented_amount"]["ms_p50"] - search, 1)},
    "measured": {k: {f: v for f, v in measured[k].items() if f in ("asked", "answered", "fallback", "not_found", "refused_429", "http_errors", "seconds_for_all", "model_calls")} for k in ("model_down", "model_hangs", "model_hangs_without_pause", "invented_amount", "burst_of_different", "burst_of_equal", "rate_limit", "rate_limit_off")},
    "questions": [q["question"] for q in map(json.loads, (clone / "evals/questions.jsonl").read_text().splitlines()) if q["answerable"]],
}
folder = Path(__file__).parents[2] / "live/production-api"
folder.mkdir(exist_ok=True)
(folder / "data.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))

dice, want = random.Random(4), {"limits": [], "breakers": []}
for _ in range(60):
    now = [0.0]
    args = dice.choice([(30, 10), (60, 3), (6, 1), (120, 20)])
    guard, log = RateLimit(*args, clock=lambda: now[0]), []
    for _ in range(30):
        now[0] += dice.choice([0, 0, 0, 0.25, 1, 2.5, 20])
        client = dice.choice("abc")
        log.append([now[0], client, guard.wait(client)])
    want["limits"].append([args, log])
    now, args = [0.0], dice.choice([(3, 30), (1, 5), (2, 3)])
    guard, log = Breaker(*args, clock=lambda: now[0]), []
    for _ in range(30):
        now[0] += dice.choice([0.25, 0.5, 1, 4, 12])
        act = dice.choice(["allows", "allows", "failed", "failed", "succeeded"])
        log.append([now[0], act, getattr(guard, act)(), guard.is_open])
    want["breakers"].append([args, log])
expected.write_text(json.dumps(want))
print(data["settings"], data["ms"], sum(len(log) for k in want for _, log in want[k]), "answers of the guards")
