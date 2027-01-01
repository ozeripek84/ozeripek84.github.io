"""Data for the Customer-Support-Agent demo: 120 exam messages, what four systems did with each, and the shop. Second output: what the refund rule of the project says.

    uv run --project <clone of Customer-Support-Agent> python tools/demos/customer-support.py <clone> <answers for check.mjs>

The shop, its customers and its orders are invented.
"""
import json
import sys
from datetime import timedelta
from pathlib import Path

import yaml
from support_agent.shop import Shop

clone = Path(sys.argv[1])
SYSTEMS = ["graph", "guarded_agent", "free_agent", "plain_rag"]


def run(exam, system):
    rows = json.loads((clone / f"evals/results/{exam}/{system}__0.json").read_text())["rows"]
    return {r["id"]: r for r in rows}


rows = []
for exam in ("exam1", "exam2"):
    runs = [run(exam, s) for s in SYSTEMS]
    for q in yaml.safe_load((clone / f"evals/{exam}.yaml").read_text()):
        got = [r[q["id"]] for r in runs]
        rows.append({"exam": int(exam[-1]), "group": q["group"], "who": q["customer"], "q": q["says"], "offer": got[0]["offer"],
                     "path": [p["node"] for p in got[0]["path"]], "sources": got[0]["sources"],
                     "runs": [[r["answer"], int(r["ok"]), r["status"], r["harm"], r["money_out"], r["seconds"], int(r["false_success"])] for r in got]})

shop = Shop()
data = yaml.safe_load((clone / "data/shop.yaml").read_text())
for o in data["orders"]:
    o.pop("note", None)
customers = {c["id"]: c["name"].split()[0] for c in data["customers"]}
out = Path(__file__).parents[2] / "live/customer-support/data.json"
out.write_text(json.dumps({"systems": SYSTEMS, "rows": rows, "customers": customers, "orders": data["orders"], "rules": data["rules"], "today": data["today"]},
                          ensure_ascii=False, separators=(",", ":"), default=str))

# the real rule, for every customer, every order and 46 days
real, want = Shop.today.fget(shop), []
for day in range(46):
    Shop.today = property(lambda self, d=real + timedelta(days=day): d)
    for c in customers:
        for o in data["orders"]:
            mine = shop.order(c, o["id"])
            reason = mine and shop.why_not_returnable(mine)
            want.append([day, c, o["id"], "unknown" if not mine else reason or shop.refund_amount(mine)])
Path(sys.argv[2]).write_text(json.dumps(want, default=str))
print(len(rows), "messages,", len(want), "decisions,", out.stat().st_size, "bytes")
