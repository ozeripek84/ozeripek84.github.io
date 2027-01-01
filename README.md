# ozeripek84.github.io

My profile page: a static site with no framework, no cookies and nothing loaded from other sites.
Every project also has a page where it can be tried in the browser, and a small 3D toy that acts out what it does.

`index.html` and `live/*/index.html` are generated. To add or change a project, edit one record in `projects.json` and run:

```bash
python3 build.py          # writes the pages (Python 3.12 or newer, no packages)
python3 build.py --check  # fails if a page is out of date
```

A record holds the repository name, the group it stands in, one sentence on the problem, the number for its card, what was
measured, the bars (`mine` marks my own result, all bars start at zero), a note and the techniques. `"lost": true` marks a
project in which my own idea did not win. `why` says what holds a weak score down. `model` says which language model wrote the answers and what a stronger one might change. `runs` and `recorded` say on the live page what is computed there and what is not.
Every number comes from the result files or the README of its repository.

| Part | What it is |
|---|---|
| `src/template.html`, `src/live.html`, `style.css` | the first page, the frame of a live page, and the design |
| `src/live/<name>.html` | the controls and the picture of one demo; without this file a project has no "Try it live" |
| `live/<name>/` | `demo.js` moves the page, `logic.js` or `model.js` holds the rules or the model, `data.json` the data |
| `js/demo.js` | what the demos share: the story behind "Start the demo", chips, small makers |
| `js/kit.js`, `js/scenes.js`, `js/stage.js` | the 3D toys: their shapes, one scene per project, one renderer for all |
| `js/shared.js` | lets a demo move the toy above it |
| `posters/` | a still picture of each toy, shown without WebGL, without JavaScript or with reduced motion |

A scene that changes needs new stills: `node tools/posters.mjs posters <scene>`.

## What is live and what is a recording

No language model runs on these pages, and nothing that is typed leaves the device. Where a model wrote something, the page
shows what it wrote in the measured run and says so.

| Demo | Computed in the browser | Compared with the Python project |
|---|---|---|
| Fraud-Delayed-Labels-ML | a small version of the model, 100 trees | 300 inputs, in the project's own test |
| Power-Price-Forecast-ML | a small version of the model | 200 sample days, in the project's own test |
| Wind-Turbine-Early-Fault-ML | a small model of one bearing, 60 trees, on invented weather | in the project's own test |
| Customer-Support-Agent | the refund rule, your yes or no | 4,968 decisions |
| Multi-Agent-Deep-Research | the check of a finding | 1,242 findings |
| PR-Review-Agent | your search for the bug, the counting | nothing to compare, the reviews are recordings |
| Enterprise-Document-Intelligence | the audit of an invoice | 1,640 invoices |
| AI-Incident-Triage-Agent | the check of a diagnosis | 10,120 diagnoses |
| Secure-Access-RAG | access rule, search, filters | 1,295 results |
| Calibrated-Clinical-Evidence-RAG | the threshold on 201 recorded answers | counted from its result file |
| Knowledge-Freshness-RAG | reader of dates, date filter, a simple word search | 492 |
| Visa-Rules-Citation-RAG | source check, keyword search | 432 |
| Graph-vs-Agentic-RAG | counting over 150 recorded questions | totals of its README |
| Multilingual-Support-RAG | the checks of an answer | 956 |
| Then-and-Now-RAG | cutting a text in three ways | 120 cuts of its eight articles |
| Hybrid-Retrieval-Lab-RAG | the redrawing of the questions | 36 published values |
| Codebase-QA-RAG | keyword search, list of callers | 5,800 |
| Company-Risk-Brief-RAG | the check of every number | 2,210 |
| Financial-Reports-Multimodal-RAG | the calculator | 1,070 |
| Mission-Control-RAG | the shared neighbours and the shortest way in its knowledge graph | 1,500 pairs of names |
| Text2SQL-Analyst-RAG | the guard with its allowlist | 546 |
| Production-API-RAG | queue, pause, limit and cache, around a pretended model | 3,600, and 43 measured values |
| Defence-Research-Agentic-RAG | the planner | 1,008 |
| Evaluation-Dashboard-RAG | the test behind the gate | 152 |
| Agent-Memory-RAG | the rules that notice a change, reader of dates | 5,072 |

`tools/demos/<name>.py` writes the data of a demo from a clone of its project, and the answers of its Python code to a second file.
`node tools/demos/check.mjs access=<file> law=<file> …` compares the browser version with those answers and exits with 1 if one differs.

A photo saved here as `photo.webp`, `photo.jpg` or `photo.png` replaces the initial on the first screen at the next build.

The pages use JavaScript modules, so look at them through a server: `python3 -m http.server 4173`.

Font: Host Grotesk, SIL Open Font License (text in `fonts/`). 3D: Three.js 0.188.0, MIT (text in `vendor/three-LICENSE.txt`).

`live/wind-turbine-early-fault/model.json` is made from CARE to Compare, version 6 (https://zenodo.org/records/15846963, Gück and Roelofs, Fraunhofer IEE, and others) and stands under the same licence, CC BY-SA 4.0.
