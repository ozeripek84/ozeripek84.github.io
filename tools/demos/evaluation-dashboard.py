"""Data for the Evaluation-Dashboard-RAG demo: the stored runs, one letter per question, and the verdicts of the project's own gate.

    PYTHONPATH=<clone>/src python tools/demos/evaluation-dashboard.py <clone> <file for the answers>
"""
import json
import random
import sys
from collections import defaultdict
from pathlib import Path

from rag_evalkit.metrics import compare, right, score
from rag_evalkit.runs import read

clone, expected = Path(sys.argv[1]), Path(sys.argv[2])
sets = defaultdict(list)
for f in sorted((clone / "runs").glob("*/*.json")):
    run = read(f)
    sets[run["project"], run["set"], tuple(r["id"] for r in run["rows"])].append(run)


def letter(row):  # right, wrong or not answered; capital: a question that has no answer in the documents
    if not row["answerable"]:
        return "R" if right(row) else "I"
    return "r" if right(row) else "w" if row["answered"] else "n"


def words(run, runs):  # only what differs between the runs of a set, in plain words
    if run.get("control"):
        kept = plain(run, runs)
        return f"Damaged on purpose: {run['control']}" if run["control"] in kept.lower() else f"{kept}. Damaged on purpose: {run['control']}"
    return plain(run, runs)


def plain(run, runs):
    said = []
    for key, value in run["settings"].items():
        if len({str(r["settings"].get(key)) for r in runs}) > 1:
            said.append({"chunk words": f"pieces of {value} words", "looks up callers": "plus the list of callers" if value else "", "defences": {"none": "no defences", "all layers": "all defences"}.get(value, value)}
                        .get(key, ("with " if value else "without ") + key if isinstance(value, bool) else str(value).removeprefix("control: ")))
    text = ", ".join(filter(None, said)) or "same settings"
    return text[0].upper() + text[1:]


out, want, dice = [], [], random.Random(7)
for (project, name, ids), runs in sets.items():
    if len(ids) < max(len(i) for p, n, i in sets if (p, n) == (project, name)):
        continue  # the runs over only a part of the questions
    names = list(dict.fromkeys(r.get("group", r["id"]) for r in runs[0]["rows"]))
    out.append({"project": project, "set": name, "ids": list(ids), "groups": None if len(names) == len(ids) else [names.index(r["group"]) for r in runs[0]["rows"]],
                "runs": [{"name": words(run, runs), "damaged": bool(run.get("control")), "baseline": run["baseline"], "rows": "".join(map(letter, run["rows"]))} for run in runs]})
    for a in runs:
        for b in runs:
            if a is b:
                continue
            for broken in (0, dice.randint(1, 30)):  # as they are, and with some answers turned round
                flips = sorted(dice.sample(range(len(ids)), broken))
                rows = [dict(r) for r in b["rows"]]
                for i in flips:
                    was = right(rows[i])
                    rows[i] |= {"answered": was, "correct": None} if not rows[i]["answerable"] else {"answered": True, "correct": not was}
                c, s = compare(a["rows"], rows), score(rows)
                want.append([project, name, runs.index(a), runs.index(b), flips, len(c["gained"]), len(c["lost"]), c["p"], c["verdict"], s["accuracy"]])
folder = Path(__file__).parents[2] / "live/evaluation-dashboard"
folder.mkdir(exist_ok=True)
(folder / "data.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
expected.write_text(json.dumps(want))
print(len(out), "question sets,", len(want), "comparisons,", (folder / "data.json").stat().st_size, "bytes")
