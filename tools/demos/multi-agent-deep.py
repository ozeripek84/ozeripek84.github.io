"""Data for the Multi-Agent-Deep-Research demo: the library of the second exam, its 24 questions and what three systems reported. Second output: what the project's check says about true and spoiled findings.

    uv run --project <clone of Multi-Agent-Deep-Research> python tools/demos/multi-agent-deep.py <clone> <answers for check.mjs>

The towns and their documents are invented.
"""
import json
import random
import re
import sys
from pathlib import Path

from research_team import config, library
from research_team.team import problem_of

clone = Path(sys.argv[1])
config.LIBRARY = clone / "data/library2"
SYSTEMS = ["team", "single_agent", "one_search"]


def run(system):
    return {r["id"]: r for r in json.loads((clone / f"evals/results/exam2/{system}__0.json").read_text())["rows"]}


docs, runs = library.documents(), [run(s) for s in SYSTEMS]
rows = []
for i in sorted(runs[0]):
    team = runs[0][i]
    rows.append({"kind": team["kind"], "q": team["question"], "tasks": team["tasks"], "gaps": team["gaps"],
                 "good": [[f["claim"], f["source"], f["quote"]] for f in team["good"]], "bad": [[f["claim"], f["source"], f["quote"], f["why"]] for f in team["bad"]],
                 "runs": [[r[i]["report"], int(r[i]["complete"]), r[i]["right"], r[i]["cells"], r[i]["wrong"], r[i]["tokens"], r[i]["seconds"]] for r in runs]})
out = Path(__file__).parents[2] / "live/multi-agent-deep/data.json"
out.write_text(json.dumps({"systems": SYSTEMS, "rows": rows, "docs": {d.id: [d.title, d.kind, d.date, d.text] for d in docs.values()}}, ensure_ascii=False, separators=(",", ":")))

# the real check on every recorded finding, and on sentences of the library that were spoiled by chance
dice, want = random.Random(1), []
cases = [{k: f.get(k, "") for k in ("place", "claim", "source", "quote")} for r in runs[0].values() for f in r["good"] + r["bad"]]
cases += [c | {"place": dice.choice(["Ashcombe", "Juniper Hill", "Kelstow"])} for c in cases]
for d in docs.values():
    for sentence in re.split(r"(?<=\.)\s", d.text):
        cases.append({"claim": sentence, "source": d.id, "quote": sentence})
        words, k = sentence.split(), dice.randrange(5)
        if k == 0:
            words.pop(dice.randrange(len(words)))
        if k == 1:
            words[dice.randrange(len(words))] = dice.choice(["not", "47", "3.5", "never"])
        spoiled = " ".join(words)
        cases.append({"claim": sentence if k == 2 else re.sub(r"\d+", lambda m: str(int(m[0]) + 1), sentence) if k == 3 else spoiled, "source": dice.choice(list(docs)) if k == 4 else d.id,
                      "quote": spoiled.upper() if k == 2 else spoiled})
Path(sys.argv[2]).write_text(json.dumps([[c, problem_of(c, docs)] for c in cases]))
print(len(rows), "questions,", len(cases), "findings checked,", out.stat().st_size, "bytes")
