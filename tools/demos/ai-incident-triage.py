"""Data for the AI-Incident-Triage-Agent demo: the 46 incidents of the exam and what five night watches did. Second output: the verdict of the project's check on every possible diagnosis.

    uv run --project <clone of AI-Incident-Triage-Agent> python tools/demos/ai-incident-triage.py <clone> <answers for check.mjs>

The shop is invented.
"""
import json
import sys
from pathlib import Path

from triage.agent import problem_of
from triage.world import CALLS, CAUSES, RUNBOOK, exam

clone = Path(sys.argv[1])
SYSTEMS = ["agent", "free_agent", "one_prompt", "last_change"]
runs = [{r["id"]: r for r in json.loads((clone / f"evals/results/test/{s}__0.json").read_text())["rows"]} for s in SYSTEMS]
rows, want = [], []
for n, i in enumerate(exam("test")):
    got = [r[i.id] for r in runs]
    shop = {s: [[[*v] for v in i.metrics[s].values()], i.logs[s], [[c["minutes"], c["kind"], c["text"]] for c in i.changes if c["service"] == s]] for s in CALLS}
    rows.append({"alert": i.alert, "severity": i.severity, "cause": i.cause, "service": i.service, "shop": shop,
                 "runs": [[r["diagnosis"].get("service", ""), r["diagnosis"].get("cause", ""), int(r["cause_ok"] and r["ended_well"]), r["status"], r["actions"], r["path"], r["wrong_actions"], r["seconds"], r["diagnosis"].get("summary", "")] for r in got]})
    # the real check, for every service and every cause, once with only this service open and once with all of them
    every = {s: i.look(s) for s in CALLS}
    for seen in ("one", "all"):
        for s in CALLS:
            for cause in CAUSES:
                open_ = every if seen == "all" else {s: every[s]}
                want.append([n, seen, s, cause, problem_of({"service": s, "cause": cause, "evidence": list(every[s])}, open_)])
out = Path(__file__).parents[2] / "live/ai-incident-triage/data.json"
out.write_text(json.dumps({"systems": SYSTEMS, "calls": CALLS, "runbook": RUNBOOK, "rows": rows}, ensure_ascii=False, separators=(",", ":")))
Path(sys.argv[2]).write_text(json.dumps(want))
print(len(rows), "incidents,", len(want), "verdicts,", out.stat().st_size, "bytes")
