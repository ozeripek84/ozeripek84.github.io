# ozeripek84.github.io

My profile page: a static site with no framework, no cookies and nothing loaded from other sites.
Every project has a small 3D toy that acts out what it does.

`index.html` is generated. To add or change a project, edit one record in `projects.json` and run:

```bash
python3 build.py          # writes index.html (Python 3.12 or newer, no packages)
python3 build.py --check  # fails if index.html is out of date
```

A record holds the repository name, one sentence on the problem, the fields it proves (`genai`, `ml`, `automation`),
what was measured, the bars (`mine` marks my own result, all bars start at zero), a note and the techniques.
`"lost": true` marks a project in which my own idea did not win. Every number is copied from the README of its repository.

`scene` names the toy and `scene_text` describes it for screen readers. A record without them gets jars of marbles filled from its own bars.

| Part | What it is |
|---|---|
| `src/template.html`, `src/style.css` | the text around the projects, and the design |
| `js/kit.js` | the shapes every toy is built from |
| `js/scenes.js` | one toy per project, plus the first screen, the shop and the wave |
| `js/stage.js` | draws the toys that are on screen, with one renderer for all of them |
| `posters/` | a still picture of each toy, shown without WebGL, without JavaScript or with reduced motion |
| `tools/posters.mjs` | makes those pictures again after a toy changes: `node tools/posters.mjs posters` |

## The demos

"Live ML models" and "Live RAG" run in the visitor's browser; nothing that is typed there leaves the device.

| Demo | What runs live | What is recorded |
|---|---|---|
| `demos/power` | the price model, copied from Power-Price-Forecast-ML with its equality test | nothing |
| `demos/access` | the access rule, the search and the filters of Secure-Access-RAG | the answers of the language model |
| `demos/law` | the date reader and the date filter of Knowledge-Freshness-RAG, with a simple word search | the law texts, Open Government Licence v3.0 |
| `demos/sure` | the threshold | 201 test answers of Calibrated-Clinical-Evidence-RAG |

`tools/demos/*.py` write the data from a clone of each project, together with the answers of its Python code.
`node tools/demos/check.mjs access=<file> law=<file>` compares the browser versions with those answers and exits with 1 if one differs.

A photo saved here as `photo.webp`, `photo.jpg` or `photo.png` replaces the initial on the first screen at the next build.

The page uses JavaScript modules, so look at it through a server: `python3 -m http.server 4173`.

Font: Host Grotesk, SIL Open Font License (text in `fonts/`). 3D: Three.js 0.188.0, MIT (text in `vendor/three-LICENSE.txt`).
