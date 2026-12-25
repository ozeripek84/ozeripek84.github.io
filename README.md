# ozeripek84.github.io

My profile page: one static HTML file, no framework, no JavaScript, no cookies, nothing loaded from other sites.

`index.html` is generated. To add or change a project, edit one record in `projects.json` and run:

```bash
python3 build.py          # writes index.html (Python 3.12 or newer, no packages)
python3 build.py --check  # fails if index.html is out of date
```

A record holds the repository name, one sentence on the problem, the fields it proves (`genai`, `ml`, `automation`),
what was measured, the bars (`mine` marks my own result, all bars start at zero), a note and the techniques.
`"lost": true` marks a project in which my own idea did not win. Every number is copied from the README of its repository.

The text around the projects is in `src/template.html`, the design in `src/style.css`.

Fonts: Host Grotesk and Atkinson Hyperlegible Mono, both under the SIL Open Font License (texts in `fonts/`).
