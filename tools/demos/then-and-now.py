"""Data for the Then-and-Now-RAG demo: the scores its notebooks printed, two texts to cut, and the recorded chat of the two bots.

    python3 tools/demos/then-and-now.py <clone> <file for check.mjs>

The second file holds every article cut by the notebook's own code, so that check.mjs can compare the browser version with it.
"""
import json
import re
import sys
from pathlib import Path

clone, answers = Path(sys.argv[1]), Path(sys.argv[2])
cells = {n: [c for c in json.loads((clone / n).read_text())["cells"] if c["cell_type"] == "code"] for n in ("1_chunking.ipynb", "2_old_rag_new_rag.ipynb")}


def cell(name, mark):
    return next(c for c in cells[name] if mark in "".join(c["source"]))


def printed(name, mark):
    return "".join("".join(o.get("text", "")) for o in cell(name, mark)["outputs"])


# the notebook's own code: it downloads the articles and cuts them
code = {}
for mark in ("def download(", "def fixed(", "def recursive(", "def headings("):
    source = "".join(cell("1_chunking.ipynb", mark)["source"])
    exec(source, code)
docs, rows = code["DOCS"], []
for name, text in docs.items():
    for size in (150, 300, 600, 1200, 2400):
        for way, cut in (("fixed", code["fixed"]), ("recursive", code["recursive"]), ("byHeading", code["by_heading"])):
            code["DOCS"] = {name: text}
            rows.append([name, size, way, cut(text, size), code["broken"](lambda t: cut(t, size))])
answers.write_text(json.dumps({"docs": docs, "rows": rows}, ensure_ascii=False))

sizes = [{"size": int(m[1]), "found": int(m[2])} for m in re.finditer(r"(?m)^ *(\d+) +\d+ +\d+ \| +(\d+) ", printed("1_chunking.ipynb", "for size in (150, 300, 600, 1200, 2400, 4800)"))]
methods = {k: int(re.search(rf"(?m)^{label} .*?(\d+)$", printed("1_chunking.ipynb", "SPLITTERS = {"))[1]) for k, label in (("fixed", "fixed"), ("recursive", "recursive"), ("heading", "by heading"))}

mars = docs["Mars"]
english = """A library before computers was a search engine made of wood. Every book had a paper card, and the cards stood in long drawers, sorted by author, by title and by subject. A reader who knew only the subject opened the third drawer.

== The card ==
A card had room for a few lines, so somebody had to decide what was worth writing down. The shelf number came first. Then came the author, the title and one or two subjects. A card that said too little was never found. A card that tried to say everything was no quicker to read than the book.

== The shelf ==
The number on the card led to one place in the building. Books on the same subject stood next to each other, which had a pleasant side effect: whoever came for one book saw its neighbours too. Many readers left with the neighbour.

== The librarian ==
Some questions fit no drawer. A reader might ask for the blue book about whales, or for whatever explains why bread rises. The librarian asked a question back, walked to two or three shelves, looked into a few books and only then answered. That took longer than opening a drawer, so nobody asked the librarian for a title they already knew.
"""
CHAT = json.loads((Path(__file__).parent / "then-and-now-chat.json").read_text())
out = Path(__file__).parents[2] / "live/then-and-now/data.json"
out.write_text(json.dumps({
    "asked": 64, "sizes": [s for s in sizes if s["size"] <= 2400], "methods": methods,
    "texts": [{"name": "Mars, in Turkish", "text": mars[:mars.index("\n=== ")].strip()}, {"name": "A library, in English", "text": english.strip()}, {"name": "Your own text", "text": ""}],
    "chat": CHAT,
}, ensure_ascii=False, separators=(",", ":")))
print(sizes, methods, len(mars), len(rows))
