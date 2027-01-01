"""Data for the Enterprise-Document-Intelligence demo: the archive of the second exam, its 40 invoices and what two systems said about them. Second output: what the audit of the project says about changed invoices.

    uv run --project <clone of Enterprise-Document-Intelligence> python tools/demos/enterprise-document.py <clone> <answers for check.mjs>

Companies, contracts and accounts are invented.
"""
import copy
import json
import random
import sys
from datetime import date, timedelta
from pathlib import Path

from doc_desk.forms import Invoice
from doc_desk.ledger import Entry, Ledger, audit

clone = Path(sys.argv[1])
truth = json.loads((clone / "data/truth2.json").read_text())
runs = {s: {i["file"]: i for i in json.loads((clone / f"evals/results/exam2/{s}__0.json").read_text())["invoices"]} for s in ("desk", "one_prompt")}

KEEP = ("number", "supplier", "contract", "date", "lines", "net", "discount", "vat", "total", "due", "iban")
ledger, suppliers = Ledger(), {}
for name, s in truth["suppliers"].items():
    rows = sorted(s["timeline"], key=lambda v: v["valid_from"])
    number = next(d["contract"] for d in truth["documents"].values() if d["supplier"] == name)
    source = {(v["what"], v["item"], str(v["value"]), v["valid_from"]): f for f, d in truth["documents"].items() if d["supplier"] == name and d["kind"] != "offer" for v in d["values"]}
    found = [[v["what"], v["item"], v["value"], v["valid_from"], source[(v["what"], v["item"], str(v["value"]), v["valid_from"])]] for v in rows]
    offers = [[f, v["item"], v["value"], v["valid_from"]] for f, d in truth["documents"].items() if d["supplier"] == name and d["kind"] == "offer" for v in d["values"]]
    suppliers[name] = {"contract": number, "rows": found, "offers": offers}
    ledger.contracts[number] = name
    ledger.suppliers[name] = [Entry(*r, "") for r in found]
bills = []
for file, b in truth["invoices"].items():
    desk, one = runs["desk"][file], runs["one_prompt"][file]
    bills.append({"file": file, "fault": b["fault"], **{k: b[k] for k in KEEP},
                  "desk": desk["faults"], "why": desk["why"], "desk_status": desk["status"], "one": one["faults"], "said": one["reason"]})
    ledger.bills.setdefault(b["number"], file)
out = Path(__file__).parents[2] / "live/enterprise-document/data.json"
out.write_text(json.dumps({"suppliers": suppliers, "bills": bills}, ensure_ascii=False, separators=(",", ":")))

# the real audit on every invoice and on forty changed copies of each
dice, want = random.Random(1), []
accounts = [r[2] for s in suppliers.values() for r in s["rows"] if r[0] == "iban"]
for n, b in enumerate(bills):
    for k in range(41):
        x = copy.deepcopy({key: b[key] for key in KEEP})
        for change in dice.sample(["date", "price", "count", "iban", "total", "discount", "due", "vat"], dice.randint(1, 3)) if k else []:
            if change == "date":
                x["date"] = (date.fromisoformat(x["date"]) + timedelta(days=dice.randint(-300, 300))).isoformat()
            elif change == "due":
                x["due"] = (date.fromisoformat(x["due"]) + timedelta(days=dice.randint(-40, 20))).isoformat()
            elif change in ("price", "count"):
                line = dice.choice(x["lines"])
                line[change] = round(line[change] * dice.choice([0.9, 1.1, 2]), 2)
            elif change == "iban":
                x["iban"] = dice.choice(accounts)
            else:
                x[change] = round(x[change] + dice.choice([-20, 0.01, 0.02, 15.5]), 2)
        x = Invoice(**x).model_dump()
        want.append([n, x, [[f["fault"], f["text"], f["file"]] for f in audit(Invoice(**x), b["file"], ledger)]])
Path(sys.argv[2]).write_text(json.dumps(want))
print(len(bills), "invoices,", len(want), "audits,", out.stat().st_size, "bytes")
