# GamePy — Architecture (one page)

Version 1.0 · 23 November 2026 · Companion to `trace-format.md` v1.0

## 1. Constraints that shape the design

| Constraint | Consequence |
|---|---|
| "Genuine Python 3, no installation" (proposal §2.1) | CPython via Pyodide/WebAssembly, executed in the browser |
| Static hosting only (GitHub Pages) | No server, no database, no accounts |
| Code must not run on a shared machine | Execution happens in the learner's tab; nothing is uploaded |
| Learner code may loop forever | Step cap, time cap and blocked imports are mandatory |
| Report must show one technical contribution | The trace recorder is the core; everything else visualises it |

## 2. Components

| Component | Responsibility | Reads | Produces |
|---|---|---|---|
| App shell | Layout, routing between level list and workspace | URL hash | Mount points for the panels |
| Level loader | Loads and validates level JSON | `levels/*.json` | `{source, goal, hints, world}` |
| Runtime bridge | Starts Pyodide once, sends code, receives messages | Learner source | Raw trace messages |
| Trace recorder (Python) | Hooks `sys.settrace`, encodes variables, enforces limits | Running program | Steps per `trace-format.md` |
| Trace store | Holds the finished trace and the current index | Trace document | `{trace, index}` |
| Replay controller | Changes `index`, never re-runs Python | Trace store | Index events |
| Editor view | Highlights `steps[i].line` | Trace, index | Rendered code |
| Variable view | Diffs `steps[i]` against `steps[i-1]` | Trace, index | Table rows |
| Console view | Rebuilds output from output steps ≤ `i` | Trace, index | Text |
| Canvas view | Draws `steps[i].world` | Trace, index | Frame |
| Hint panel | Unlocks hints one level at a time | Level JSON | Visible hint |
| Progress store | Keeps unlocked levels in `localStorage` | Completion events | Unlock state |

## 3. Data flow

```mermaid
flowchart LR
  L[Learner] -->|edits code| E[Editor view]
  E -->|Run| B[Runtime bridge]
  B -->|assignAndRun| P[Pyodide + CPython]
  P -->|settrace events| R[Trace recorder]
  R -->|steps, bounded| T[(Trace store)]
  R -->|result| T
  T --> C[Replay controller]
  C -->|index| E
  C --> V[Variable view]
  C --> K[Console view]
  C --> W[Canvas view]
  LV[Level loader] -->|level JSON| E
  LV -->|hints| H[Hint panel]
  W -->|goalReached| G[Progress store]
```

The only path from Python to the screen is the trace store. Views never call into Pyodide and never keep their own copy of program state.

## 4. Run sequence

1. Validate the source locally; on a syntax error, stop before Pyodide starts and report the line.
2. Install the tracer and the output hooks, then run the source with the step and time caps.
3. Collect steps; on an exception, append one `exception` step and stop.
4. Build the trace document, set `index = 0`, render.
5. Show the result banner (`ok`, `error`, `timeout`, `step-limit`, `syntax-error`).

## 5. Replay sequence

1. A control changes `index` within `0 … steps.length - 1`.
2. Each view re-renders from the trace at that index.
3. No Python execution, no network access, no mutation of the trace.

## 6. State ownership

| State | Owner | Lifetime |
|---|---|---|
| Learner source | Editor | Until Run; sent to recorder |
| Trace document | Trace store | Until the next Run |
| Current index | Replay controller | Until the next Run |
| Unlocked levels | Progress store | Across visits (`localStorage`) |
| Hint level shown | Hint panel | Per level visit |
| Pyodide instance | Runtime bridge | Whole page lifetime, created once |

Rule: views are stateless renderers. If a view needs something, it reads it from the trace or the level JSON.

## 7. Failure handling

| Failure | Detection | Behaviour |
|---|---|---|
| Syntax error | `compile()` before execution | No steps; line and message shown |
| Runtime error | `sys.excepthook` / exception step | Partial trace kept and replayable |
| Infinite loop | Step cap (2000) or 5 s timer | Stop, keep partial trace, banner explains |
| Memory blow-up | Vars per frame and string limits | Values truncated with a marker |
| Blocked import | Import whitelist | `blocked` result with the module name |
| Pyodide load failure | Fetch error | Retry button; app stays usable |

## 8. Deployment

- Static files on GitHub Pages; no build step required for the first iteration.
- Pyodide pinned by version in the HTML, cached by the browser after first load.
- No secrets, no API keys, no learner data leaves the device.

## 9. Deliberate omissions

Accounts, cloud sync, teacher dashboards, code sharing links, multiple languages, and mobile layout are out of scope for this version (see proposal §2.2). Adding any of them would require a server and would put the "no installation, no data upload" promise at risk.

## 10. Risks and early signals

| Risk | Signal to watch | Mitigation |
|---|---|---|
| `sys.settrace` slows execution | Steps per second during the first spike | Record only `line`, `call`, `return`; skip library frames |
| Trace too large for the DOM | Step count × variables in a long program | Caps in `trace-format.md` §5; virtualise the variable list if needed |
| First load feels slow | Time to interactive on a school laptop | Show a loading state; cache Pyodide; keep the bundle small |
| Canvas redraw cost | Dropped frames during Play | Redraw only on index change; no animation loop |
