"""Data for the Company-Risk-Brief-RAG demo: the 170 written sentences with the verdict of the check and the label, and the numbers of their sources.

    PYTHONPATH=<clone>/src python tools/demos/company-risk-brief.py <clone> <file for the answers>

The text of the reports is not copied, only the numbers that stand in the cited passages. The clone downloads its own pinned reports for that.
"""
import json
import random
import re
import sys
from pathlib import Path

from riskbrief import check, data

clone, expected = Path(sys.argv[1]), Path(sys.argv[2])
key = lambda r: (r["company"], r["setup"], r["row"])  # noqa: E731
labels = {key(r): r for r in map(json.loads, (clone / "evals/labels/sentences.jsonl").read_text().splitlines())}
drafts = {d["company"]: d["search"]["rows"] for d in (json.loads(f.read_text()) for f in (clone / "evals/results/drafts").glob("*.json"))}
rows, want, dice, known = [], [], random.Random(11), {}


def cited(company, place):
    year, section, number = place.split("/")
    if (company, year, section) not in known:
        known[company, year, section] = data.passages(company, int(year), section)
    return known[company, year, section][int(number) - 1]


def other(text):  # the sentence with one of its numbers changed, or with another unit
    spots = [m for m in re.finditer(r"\d[\d,.]*\d|\d", text)]
    if not spots:
        return f"{text} {dice.choice(['Up 12%.', 'It paid $3.5 million.', 'Three new sites.', 'In 2024.', 'In 2019.'])}"
    m = dice.choice(spots)
    digits = list(m[0])
    at = dice.choice([i for i, c in enumerate(digits) if c.isdigit()])
    digits[at] = str(dice.randint(0, 9))
    return re.sub("million", "billion", text) if "million" in text and dice.random() < 0.2 else text[: m.start()] + "".join(digits) + text[m.end():]


for s in json.loads((clone / "evals/results/briefs.json").read_text())["sentences"]:
    if s["setup"] != "search":
        continue
    row, sources = drafts[s["company"]][s["row"]], [cited(s["company"], p) for p in drafts[s["company"]][s["row"]]["sources"]]
    assert [p.id for p in sources] == row["sources"]
    found = check.numbers("\n".join(f"{p.title}\n{p.text}" for p in sources))
    rows.append({"company": s["company"], "text": row["text"], "kind": row.get("kind", ""), "part": s["part"], "good": s["label"] == "cited", "heading": s["heading"], "why": labels[key(s)].get("why", ""), "problem": s["problem"],
                 "sources": [[p.year, data.SECTIONS[p.section]] for p in sources], "numbers": [list(n) for n in dict.fromkeys((v, u) for v, _, u in found)]})
    assert s["problem"].startswith("number") == bool(check.unknown_numbers(row["text"], sources))
    for text in [row["text"], *(other(row["text"]) for _ in range(12))]:
        want.append([len(rows) - 1, text, check.unknown_numbers(text, sources)])
links = {c: {y: data.link(c, y) for y in data.years(c)[-2:]} for c in dict.fromkeys(r["company"] for r in rows)}
folder = Path(__file__).parents[2] / "live/company-risk-brief"
folder.mkdir(exist_ok=True)
(folder / "data.json").write_text(json.dumps({"links": links, "rows": rows}, ensure_ascii=False, separators=(",", ":")))
expected.write_text(json.dumps(want, ensure_ascii=False))
print(len(rows), "sentences,", sum(not r["good"] for r in rows), "not in their source,", len(want), "answers of the number check,", sum(bool(w[2]) for w in want), "of them with a number that is missing")
