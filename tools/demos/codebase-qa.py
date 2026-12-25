"""Data for the Codebase-QA-RAG demo: the pieces, calls and words of Scrapy as the project's own index sees them, and its answers.

    PYTHONPATH=<clone>/src uv run --no-project --with numpy python tools/demos/codebase-qa.py <clone> <folder with Scrapy at the pinned commit> <file for the answers>
"""
import json
import re
import sys
import tomllib
from collections import defaultdict
from pathlib import Path

from codebase_qa.answer import Answerer
from codebase_qa.index import Index, query_words

clone, scrapy, expected = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
repo = tomllib.loads((clone / "data/repo.toml").read_text())
db = expected.with_suffix(".db")
db.unlink(missing_ok=True)


class Folder:  # stands in for git: the same files, no history
    def files(self, _):
        return {str(p.relative_to(scrapy)): "x" for p in sorted((scrapy / repo["folder"]).rglob("*.py"))}

    def read(self, _, path):
        return (scrapy / path).read_text()

    def blame(self, _, path):
        return [("", "")] * (len(self.read(_, path).splitlines()) + 1)

    def history(self, _):
        return []


index = Index(db, None)
print(index.update(Folder(), repo["commit"]))
pieces = index.db.execute("SELECT id, path, symbol, start, end, text FROM pieces ORDER BY id").fetchall()
at = {row[0]: i for i, row in enumerate(pieces)}
paths = sorted({p[1] for p in pieces})
defined = {p[2].rsplit(".", 1)[-1] for p in pieces if p[2] and p[2] != "<module>"}
calls = defaultdict(list)
for name, piece in index.db.execute("SELECT name, piece FROM calls ORDER BY name, piece"):
    calls[name].append(at[piece])
index.db.execute("CREATE VIRTUAL TABLE v USING fts5vocab(words, 'instance')")
words = defaultdict(lambda: defaultdict(int))
for term, doc in index.db.execute("SELECT term, doc FROM v"):
    words[term][at[doc]] += 1
names = sorted({w.lower() for p in pieces for w in re.findall(r"\w+", f"{p[5]} {p[1]} {p[2]}")})


def packed(ids):  # distances instead of numbers, so the file stays small
    out, last = [], 0
    for i in ids:
        out.append(i - last)
        last = i
    return out


asked = [json.loads(line) for line in (clone / "data/questions.jsonl").read_text().splitlines()]
out = Path(__file__).parents[2] / "live/codebase-qa/data.json"
out.parent.mkdir(exist_ok=True)
out.write_text(json.dumps({
    "url": f"{repo['url'].removesuffix('.git')}/blob/{repo['commit']}/", "tag": repo["tag"], "paths": paths,
    "pieces": [[paths.index(p[1]), p[2], p[3], p[4]] for p in pieces],
    "calls": {k: packed(v) for k, v in calls.items()},
    "words": {t: [packed(sorted(d)), [n for _, n in sorted(d.items())]] for t, d in sorted(words.items())},
    "names": " ".join(names),
    "asked": [{"q": q["question"], "kind": q["kind"], "answers": q["answers"]} for q in asked if q["kind"] != "change"],
}, ensure_ascii=False, separators=(",", ":")))

answerer = Answerer(index, neighbours=True)
questions = [q["question"] for q in asked if q["kind"] != "change"]
sample = [p[2] for p in pieces if p[2]][::23]
questions += [f"Who calls {s.rsplit('.', 1)[-1]}()?" for s in sample] + [f"What does {s} do?" for s in sample] + [f"What does {s}x_y do?" for s in sample[:20]]
rows = []
for q in questions:
    r = answerer.ask(q)
    rows.append([q, r.kind, [at[h.id] for h in r.hits], re.findall(r"Not found: (.+) does not occur", r.text)])
stems = {}
index.db.execute("CREATE VIRTUAL TABLE one USING fts5(body, tokenize = 'porter unicode61')")
index.db.execute("CREATE VIRTUAL TABLE onev USING fts5vocab(one, 'row')")
for w in sorted({w for n in names for w in re.findall(r"[^\W_]+", n)} | {w for q in questions for w in re.findall(r"[^\W_]+", q.lower())} | set("running flies happily relational conditional generalization hopefulness electrical adjustment controlling falling hoping agreed plastered sized".split())):
    if w.isascii():
        index.db.execute("DELETE FROM one")
        index.db.execute("INSERT INTO one VALUES (?)", (w,))
        got = [t for (t,) in index.db.execute("SELECT term FROM onev")]
        if len(got) == 1:
            stems[w] = got[0]
expected.write_text(json.dumps({"rows": rows, "stems": stems, "queries": [[q, query_words(q)] for q in questions]}))
print(len(pieces), "pieces,", len(defined), "names defined,", len(rows), "questions,", len(stems), "word stems;", out.stat().st_size, "bytes")
