"""Data for the PR-Review-Agent demo: the 20 pull requests of the second exam in both versions, where the bug is, and what three reviewers wrote.

    uv run --project <clone of PR-Review-Agent> python tools/demos/pr-review.py <clone>

The package, the pull requests and the bugs are invented.
"""
import json
import sys
import tempfile
from pathlib import Path

clone = Path(sys.argv[1])
sys.path.insert(0, str(clone / "evals"))
from build import build  # noqa: E402
from prs2 import TEST2  # noqa: E402

from pr_review.change import changed_functions  # noqa: E402

SYSTEMS = ["proof", "no_proof", "one_prompt"]
runs = [{(r["id"], r["buggy"]): r for r in json.loads((clone / f"evals/results/exam2/{s}__0.json").read_text())["rows"]} for s in SYSTEMS]


def told(r):
    """Found or not, the comments, and for the agent with experiments what it threw away."""
    drop = [[d["line"], d["problem"], d["why"], d.get("look_at", ""), d.get("got", "")] for d in r["dropped"]]
    return [int(r["found"]), [[c["line"], c["problem"], c.get("fact", "")] for c in r["comments"]], drop]


rows = []
for pr in TEST2:
    twins = []
    for buggy in (False, True):
        with tempfile.TemporaryDirectory() as folder:
            place = build(pr, buggy, Path(folder))
            parts = [[f.file, f.first, f.code, f.lines, f.before, f.callers] for f in changed_functions(place["before"], place["after"])]
        bug = place["bug"] and [place["bug"]["file"], place["bug"]["first"], place["bug"]["last"]]
        twins.append({"parts": parts, "bug": bug, "runs": [told(r[pr["id"], buggy]) for r in runs]})
    rows.append({"title": pr["title"], "body": pr["body"], "right": pr["bug"][0], "wrong": pr["bug"][1], "twins": twins})
out = Path(__file__).parents[2] / "live/pr-review/data.json"
out.write_text(json.dumps({"systems": SYSTEMS, "rows": rows}, ensure_ascii=False, separators=(",", ":")))
print(len(rows), "pull requests,", out.stat().st_size, "bytes")
