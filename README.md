# GamePy

A browser tool that teaches Python by letting a beginner write real code, step through it line by line, and watch a small game world change with the program.

No installation, no account, and no code leaves the learner's machine: Python runs in the page through Pyodide (CPython compiled to WebAssembly).

## Status

| Item | Date | State |
|---|---|---|
| Project plan | 2026-11-12 | Done |
| User stories | 2026-11-20 | Done (`docs/user-stories.docx`) |
| Architecture and trace format | 2026-11-24 | Done (`docs/architecture.docx`, `docs/trace-format.docx`) |
| Five interface wireframes | 2026-11-21 | Done (`docs/wireframes/`) |
| Level file format and three levels | 2027-02-08 (ahead of plan) | Draft (`levels/`) |
| Python runs in the page | 2026-12-06 | **Done** — Pyodide 0.29.5 (CPython 3.13.2) runs the editor code and captures output |
| Trace recorder | 2026-12-10 | Not started |

The page now runs real Python: press Run and the program's `print` output appears in the console, with errors shown in red. Line-by-line recording, the replay controls and the game view land in the stages listed in `docs/backlog.xlsx`.

## Run locally

The page loads JSON files, so it needs a local server rather than `file://`:

```powershell
python -m http.server 8000
```

Then open http://localhost:8000.

(Nothing to install. Python is only used to serve static files; the app itself runs in the browser.)

## Structure

```
GamePy/
├─ index.html            three-region workspace: code, world, variables and console
├─ css/main.css          layout only, no theming work yet
├─ js/app.js             entry point; behaviour added stage by stage
├─ levels/               level definitions (data, not code)
├─ tests/fixtures/       sample trace used before the recorder exists
└─ docs/
   ├─ trace-format.docx  data contract for one run (v1.0, frozen)
   ├─ architecture.docx  components, data flow, failure handling
   ├─ user-stories.docx  stories and acceptance criteria
   ├─ backlog.xlsx       task order and status
   └─ wireframes/        five low-fidelity screens (SVG)
```

## Key decisions

- **One trace, many views.** Every panel renders from the same trace document and step index, so the highlighted line, the variable table and the game picture cannot fall out of step. See `docs/trace-format.docx`.
- **Client-side only.** Static hosting on GitHub Pages; no server, no database, no learner data uploaded.
- **Bounded execution.** Step cap, time cap and a blocked-import list, so a wrong loop cannot freeze the page.
- **Levels are data.** A teacher adds a level by editing a JSON file; no source changes.

## Data contract

`docs/trace-format.docx` is frozen at v1.0. Any structural change must bump `meta.schemaVersion` and be recorded in the progress report.

## Licence

For coursework use. Add a licence before publishing beyond the module.
