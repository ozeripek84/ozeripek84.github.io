"""Data for the Knowledge-Freshness-RAG demo, and the answers of the real project to compare the browser version with.

    uv run python tools/demos/knowledge-freshness.py <clone of Knowledge-Freshness-RAG> <file for the answers> <folder for the law pages>

The first run fetches about 100 pages from legislation.gov.uk, five seconds apart as its robots.txt asks.
"""
import datetime as dt
import json
import re
import sys
from pathlib import Path

clone, expected, pages = map(Path, sys.argv[1:4])
sys.path.insert(0, str(clone / "src" / "freshness"))
import intent  # noqa: E402
import law  # noqa: E402

MONEY = r"£[\d,]+(?:\.\d\d)?"
# The rule, how the page calls it, what the number is, and where the number stands in the text. Two rules of the project
# are left out: the archive does not show every yearly change of the tax allowance and of National Insurance in the text.
RULES = {
    "uksi/2015/621/regulation/4": ("Minimum wage, full rate", "an hour", MONEY),
    "uksi/2015/621/regulation/4A": ("Minimum wage at 18 to 20", "an hour", MONEY + "(?= for a worker who is aged 18 years)"),
    "ukpga/1992/4/section/157": ("Statutory sick pay", "a week", MONEY),
    "uksi/1986/1960/regulation/6": ("Statutory maternity pay", "a week", MONEY),
    "uksi/2002/2818/regulation/2": ("Statutory paternity pay", "a week", MONEY),
    "ukpga/1994/23/schedule/1/paragraph/1": ("Turnover from which VAT is due", "a year", MONEY),
    "ukpga/1996/18/section/227": ("Highest week’s pay for redundancy", "a week", MONEY),
    "uksi/2015/621/regulation/16": ("Accommodation offset", "a day", MONEY),
}
law.UNITS = list(RULES)
found = law.versions(pages)
passages = []
for v in found:
    if v["to"] and v["to"] <= law.FIRST:
        continue
    topic, unit, pattern = RULES[v["path"]]
    kind, number = v["path"].split("/")[-2:]
    m = re.search(pattern, v["text"])
    passages.append({"id": f'{v["path"]}@{v["from"]}', "chain": v["path"], "title": f'{v["law"]}, {kind} {number}: {v["heading"]}',
                     "start": v["from"], "end": v["to"], "text": v["text"], "fact": m and m[0], "at": m and m.start()})
out = Path(__file__).parents[2] / "live/knowledge-freshness" / "data.json"
out.write_text(json.dumps({"first": law.FIRST, "today": law.TODAY, "topics": {k: v[:2] for k, v in RULES.items()}, "passages": passages}, ensure_ascii=False, separators=(",", ":")))

questions = [json.loads(line) for line in (clone / "evals/questions.jsonl").read_text().splitlines()]
extra = ["What was it before 6 April 2024?", "sick pay until April 2021", "maternity pay in summer 2019", "In the 2021/22 tax year, what was free of tax?", "end of 2018", "at the start of 2020",
         "I was hired in 2019, what is the wage now?", "Employment Rights Act 1996, week's pay", "three years ago", "10 months ago", "last year", "on 2022-05-04", "April 3rd, 2017", "the 2015 Super Cup", "in 2016 Budget terms",
         "during the 2019-20 tax year", "prior to 1 April 2016", "autumn of 2022", "as of March 2023, currently", "for 2020 and later", "back in 2017", "May 2018", "What is it today?"]
days = [[q, law.TODAY, intent.day(q, law.TODAY)] for q in [q["text"] for q in questions] + extra]
valid = [[p["id"], d, p["start"] <= d < (p["end"] or "9999-12-31")] for p in passages for d in {p["start"], p["end"] or "2026-12-25", (dt.date.fromisoformat(p["start"]) - dt.timedelta(1)).isoformat()}]
expected.write_text(json.dumps({"days": days, "valid": valid, "asked": [[q["text"], q["day"], q["chain"], q["kind"], q["facts"]] for q in questions if q["chain"] in RULES]}, ensure_ascii=False))
print(len(passages), "wordings,", out.stat().st_size // 1024, "KB; without a number:", [p["id"] for p in passages if not p["fact"]])
