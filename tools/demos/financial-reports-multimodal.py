"""Data for the Financial-Reports-Multimodal-RAG demo: twelve recorded calculations, and what the project's calculator says about many more.

    PYTHONPATH=<clone>/src python tools/demos/financial-reports-multimodal.py <clone> <file for the answers>

The questions of FinanceBench and its expected amounts are not copied: a case is told by the plan that the model wrote.
"""
import importlib.util
import json
import random
import re
import sys
from pathlib import Path

clone, expected = Path(sys.argv[1]), Path(sys.argv[2])
spec = importlib.util.spec_from_file_location("calc", clone / "src/finreport/calc.py")  # alone, so that no parser has to be installed
calc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(calc)

TITLES = {
    "03029": "3M: capital expenditures 2018",
    "04302": "Nike: cost of goods as a share of revenue, mean of three years",
    "07507": "Adobe: growth of operating income 2016",
    "03718": "Lockheed Martin: yearly growth of revenue, 2020 to 2022",
    "10499": "Kraft Heinz: how often the stock turned over in 2019",
    "06655": "Amazon: days until suppliers are paid, 2017",
    "09724": "Coca-Cola: cost of goods as a share of revenue 2021",
    "10136": "General Mills: share of the profit that is kept, 2022",
    "04700": "Microsoft: cost of goods sold 2016",
    "05915": "CVS Health: revenue per dollar of property 2018",
    "none01": "Netflix: stock of finished goods 2017 (the report has none)",
    "none06": "Walmart: operating income of its subsidiary Flipkart (not in the report)",
}
plans = json.loads((clone / "evals/results/test_plan.json").read_text())["plans"]
rows = {r["id"]: r for r in json.loads((clone / "evals/results/test_whole.json").read_text())["rows"]}
notes = json.loads((clone / "evals/failures.json").read_text())["parts"]["whole"]
digits = lambda text: re.sub(r"[^\d.]", "", text).strip(".")  # noqa: E731
cases = []
for i, title in TITLES.items():
    row, plan = rows[i], plans[i]
    said = {r["id"]: r for r in row.get("read") or []}
    items = []
    for item in plan["items"]:
        value = row["values"].get(item["id"])
        copied = said.get(item["id"], {}).get("printed", "")
        items.append({"id": item["id"], "name": item["name"], "year": item["fiscal_year"], **({
            "printed": value["printed"], "scale": value["scale"], "page": value["page"], "row": value["row"],
            **({"copied": copied.strip()} if digits(copied) != digits(value["printed"]) else {}),
        } if value else {})})
    cases.append({"title": title, "report": row["report"].replace("_10K", "").rsplit("_", 1)[1], "items": items, "formula": plan["formula"], "unit": plan["unit"], "decimals": plan["decimals"],
                  "outcome": row["outcome"], "text": row["text"], "reason": row["reason"], "note": notes.get(i, {}).get("note", "")})
folder = Path(__file__).parents[2] / "live/financial-reports-multimodal"
folder.mkdir(exist_ok=True)
(folder / "data.json").write_text(json.dumps(cases, ensure_ascii=False, separators=(",", ":")))

dice, want = random.Random(5), []


def sum_up(formula, values, unit, decimals):
    text = calc.without_hundred(formula) if unit == "percent" else formula
    try:
        amount = calc.calculate(text, values)
        return [amount, calc.show(amount, unit, min(max(decimals, 0), 4))]
    except ValueError:
        return None


for i, plan in plans.items():
    values = {k: v["amount"] for k, v in rows[i]["values"].items()} if i in rows else {}
    for turn in range(12):
        if turn:  # other amounts, and now and then a broken formula
            values = {item["id"]: round(dice.uniform(-1, 9) * 10 ** dice.randint(0, 10), 2) for item in plan["items"]}
        formula = plan["formula"]
        if turn > 8:
            at = dice.randrange(len(formula))
            formula = formula[:at] + dice.choice(["", "*", "(", ")", " ", "+", "-", "/", "[", "'", "x"]) + formula[at + dice.randint(0, 1):]
        want.append([formula, values, plan["unit"], plan["decimals"], sum_up(formula, values, plan["unit"], plan["decimals"])])
odd = ["__import__('os')", "a.real", "a if a else 1", "x", "a / 0", "a **", "9 ** 9 ** 9", "[a]", "'a'", "(0-a) ** 0.5", "-a", "-a ** 2", "2 ** -a", "{a} / 2", "pow(a, 1 / 2) - 1", "100 * a", "a * 100", "a * 1000", "a // 2", "a % 2", "+a", "a a", "()", "", "a / 2 / 2", "2 ** a ** 2", "1e3 * a", ".5 * a", "a - -a", "abs(a)", "pow(a)", "a; a", "a, a", "1_000 * a", "a <a"]
want += [[f, {"a": 1.5}, unit, 2, sum_up(f, {"a": 1.5}, unit, 2)] for f in odd for unit in ("percent", "USD", "ratio")]
printed = ["$ 1,577", "(1,577)", "$ (0.02)", "-$12.5", "—", "$ —", "8.738", "n/a", "", "about 12", "(12", "- 5", "−7", "12%", "1.2.3", ".5", "$.75", "1,2,3"] + [v["printed"] for r in rows.values() for v in r["values"].values()]
names = sorted({item["name"] for plan in plans.values() for item in plan["items"]})
expected.write_text(json.dumps({"sums": want, "printed": [[p, calc.amount(p)] for p in dict.fromkeys(printed)], "signs": [[n, calc.signed(n, -5.0)] for n in names]}, ensure_ascii=False))
print(len(cases), "cases,", len(want), "sums,", sum(w[4] is None for w in want), "refused")
for c in cases:
    print(c["title"], "|", c["outcome"], "|", c["text"], "|", [(x["name"], x.get("printed"), x.get("copied")) for x in c["items"]], "|", c["note"] or c["reason"])
