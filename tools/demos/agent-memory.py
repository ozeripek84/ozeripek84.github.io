"""Data for the Agent-Memory-RAG demo: recorded answers to six test questions, and what the project's own rules say about pairs of sentences.

    PYTHONPATH=<clone>/src uv run --no-project --with pytest python tools/demos/agent-memory.py <clone> <file for the answers>
"""
import importlib.util
import json
import random
import sys
from datetime import date
from pathlib import Path

clone, expected = Path(sys.argv[1]), Path(sys.argv[2])
spec = importlib.util.spec_from_file_location("agent_memory", clone / "src/agent_memory/__init__.py", submodule_search_locations=[str(clone / "src/agent_memory")])
from agent_memory.changes import amounts, names, says_something_else  # noqa: E402
from agent_memory.clock import period  # noqa: E402

rows = json.loads((clone / "evals/results/test_answers.json").read_text())["rows"]
SHOWN = ["5a4f22c0", "7401057b", "69fee5aa", "10e09553", "59524333", sys.argv[3] if len(sys.argv) > 3 else ""]
WAYS = ["search", "facts", "timed"]
out = [{"q": rows[i]["question"], "expected": rows[i]["expected"], "ways": [[[a["verdict"], a["answer"] or ""] for a in rows[i]["ways"][w]] for w in WAYS]} for i in SHOWN if i]
folder = Path(__file__).parents[2] / "live/agent-memory"
folder.mkdir(exist_ok=True)
(folder / "data.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))


def constants(name):
    spec = importlib.util.spec_from_file_location(name, clone / f"tests/{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


changes, dice = constants("test_changes"), random.Random(3)
said = [s for pair in changes.REPLACED + changes.BOTH_TRUE for s in pair]
said += [m.args[1][i][0] for m in constants("test_clock").test_periods.pytestmark for i in range(len(m.args[1]))]
questions = [r["question"] for r in rows.values()]
pairs = [(a, b) for a in said for b in said if a != b] + [(dice.choice(questions), dice.choice(questions + said)) for _ in range(800)]
days = [date(2023, 5, 24), date(2026, 12, 25), date(2024, 3, 1), date(2026, 1, 4)]
iso = lambda p: p and [d.isoformat() for d in p]  # noqa: E731
expected.write_text(json.dumps({
    "pairs": [[old, new, says_something_else(new, old)] for old, new in pairs],
    "texts": [[t, sorted(map(list, amounts(t))), sorted(names(t)), [[d.isoformat(), iso(period(t, d))] for d in days]] for t in dict.fromkeys(said + questions)],
}, ensure_ascii=False))
print(len(pairs), "pairs,", sum(says_something_else(n, o) for o, n in pairs), "replace;", len(said) + len(questions), "texts")
for i, r in rows.items():
    if r["kind"] == "single-session-assistant" and all(a["verdict"] == "right" for a in r["ways"]["search"]):
        print(i, r["question"], "|", r["expected"], "|", [[a["verdict"], a["answer"]] for a in r["ways"]["facts"]])
