# GamePy trace format — v1.0

Status: **frozen 2026-11-23**. Any change requires bumping `meta.schemaVersion`.
Owner: Leo (202318020325). Used by: editor highlight, variable table, console, canvas, replay controls.

## 1. Purpose

One run of a learner's program produces **one trace document**. Every view in the interface is rendered from this single document and a step index. No view keeps its own copy of program state, so the highlighted line, the variable table and the game world cannot drift apart.

Non-goals: debugging features for professional code, stepping into library internals, storing full object graphs, or replaying `input()`.

## 2. Top level

```json
{
  "meta": {
    "schemaVersion": "1.0",
    "pyodideVersion": "0.28.0",
    "pythonVersion": "3.12.1",
    "levelId": "level-2",
    "startedAt": "2026-12-01T10:15:00Z",
    "durationMs": 412,
    "sourceHash": "sha256:9f2c…"
  },
  "source": "# Reach the goal using a loop\nsteps = 0\n...",
  "steps": [ /* Step objects, ordered by i */ ],
  "result": { "status": "ok" }
}
```

| Field | Type | Required | Notes |
|---|---|---|---|
| `meta.schemaVersion` | string | yes | `"1.0"`. Bump on any breaking change. |
| `meta.pyodideVersion` | string | yes | Pin the exact version; needed for reproducibility in the report. |
| `meta.pythonVersion` | string | yes | From `sys.version` inside Pyodide. |
| `meta.levelId` | string | yes | Which level produced this run. |
| `sourceHash` | string | yes | Hash of `source`; lets the UI detect a stale trace after edits. |
| `source` | string | yes | Code exactly as executed (needed to re-render line numbers). |
| `steps` | array | yes | May be empty for syntax errors. |
| `result` | object | yes | See §6. |

## 3. Step object

```json
{
  "i": 12,
  "event": "line",
  "line": 6,
  "frames": [
    { "name": "<module>", "line": 6, "vars": { "steps": 3, "i": 2 } }
  ],
  "world": { "player": [4, 5], "goalReached": false, "collected": [] }
}
```

| Field | Type | Present when | Notes |
|---|---|---|---|
| `i` | integer | always | 0-based, strictly increasing, equals array position. |
| `event` | enum | always | `line`, `call`, `return`, `exception`, `output`. |
| `line` | integer | all except `output` | 1-based line in `source`. For `call`/`return` this is the line being entered/left. |
| `frames` | array | all except `output` | Innermost frame first. Only the top frame is shown by default. |
| `frames[].name` | string | — | `frame.f_code.co_name`; module level is `"<module>"`. |
| `frames[].line` | integer | — | Line number for that frame. `frames[0].line === line`. |
| `frames[].vars` | object | — | Snapshot of `frame.f_locals`, encoded per §4. |
| `world` | object | optional | Game state after this step; omitted if unchanged. Snapshot is tiny (player cell + flags). |
| `output` | object | only for `output` | `{ "stream": "stdout" \| "stderr", "text": "..." }`. |
| `error` | object | only for `exception` | `{ "type": "NameError", "message": "name 'score' is not defined" }`. |

### Event semantics

| Event | When it fires | What the UI does |
|---|---|---|
| `line` | Before a line executes (`sys.settrace` line event) | Highlight `line`, refresh variables and world |
| `call` | On entering a function | Push frame; used for the depth indicator in level 3 |
| `return` | On leaving a function | Pop frame; show the returned value in the console |
| `exception` | On an uncaught exception | Highlight `line` in red, print traceback, keep earlier steps replayable |
| `output` | When `print` writes text | Append text to the console; does not move the highlight |

Rules:
- R1. A `line` step is recorded **before** the line runs, so `steps = steps + 1` shows the value before and after on consecutive steps.
- R2. The loop header line is recorded once per iteration. It counts as a step.
- R3. The trace always starts with a `line` step at the first executable line.
- R4. `exception` is always the last step. No steps follow it.
- R5. `call` and `return` are recorded even when no `line` event occurs inside the function.

## 4. Variable encoding

`vars` must be valid JSON, so values are encoded with a small, lossless-where-possible scheme:

| Python value | JSON | Example |
|---|---|---|
| `None` | `null` | `null` |
| `bool` | boolean | `true` |
| `int` | number (suffix `n` if abs > 2^53) | `3`, `"9007199254740993n"` |
| `float` | number or string (`"nan"`, `"inf"`) | `3.14` |
| `str` | string, truncated at 200 chars | `"right"` |
| `list`, `tuple` | array, max 20 items | `[1, 2, 3]` |
| `dict` | object with string keys, max 20 entries | `{"a": 1}` |
| anything else | `{ "$type": "…", "$repr": "…" }` | `{"$type": "Node", "$repr": "<Node object>"}` |

Rules:
- R6. Only `f_locals` of each frame is captured; no object traversal beyond one level.
- R7. Truncation adds `"$truncated": true` at the parent container, so the UI can show `…`.
- R8. Variables added since the previous step are marked by the UI, not stored in the trace.
- R9. Private names (`__name__`, `__doc__`, …) are dropped.

## 5. Limits

| Limit | Value | Result when exceeded |
|---|---|---|
| Steps per run | 2000 | `result.status = "step-limit"`, keep the first 2000 steps |
| Frames per step | 20 | Deeper frames dropped, `truncated: true` on `frames` |
| Vars per frame | 50 | Extra names dropped |
| String length | 200 chars | Truncated |
| Wall-clock time | 5 s | `result.status = "timeout"` |
| stdout size | 20 KB | Truncated, console shows a notice |

## 6. Result states

```json
{ "status": "ok" }
{ "status": "error", "error": { "type": "NameError", "message": "…", "line": 9 } }
{ "status": "syntax-error", "error": { "type": "SyntaxError", "message": "…", "line": 9 } }
{ "status": "timeout" }
{ "status": "step-limit" }
{ "status": "blocked", "error": { "type": "ImportError", "message": "…" } }
```

- `syntax-error` and `blocked`: `steps` is empty, so the UI shows the message without replay.
- `timeout` and `step-limit`: `steps` is partial and fully replayable.
- `error`: last step is `exception`; earlier steps replayable.

## 7. How each view reads the trace

| View | Reads | Rule |
|---|---|---|
| Editor highlight | `steps[i].line` | Uses `source` to render; highlights only, never edits |
| Variable table | `steps[i].frames[0].vars` | Diffs against `steps[i-1]` |
| Console | all `output` steps with index ≤ `i`, plus `result.error` | Rebuilt per index, not appended |
| Canvas | `steps[i].world` | Falls back to the last step that had `world` |
| Step counter | `steps.length` | Shows `i+1 / length` |
| Level complete check | `steps[i].world.goalReached` | Never inferred from source text |

## 8. Worked example — level 2, line 6

```json
{
  "meta": { "schemaVersion": "1.0", "pyodideVersion": "0.28.0", "pythonVersion": "3.12.1",
            "levelId": "level-2", "startedAt": "2026-12-01T10:15:00Z", "durationMs": 412,
            "sourceHash": "sha256:9f2c" },
  "source": "steps = 0\nfor i in range(2):\n    move(\"right\")\n    steps = steps + 1\n",
  "steps": [
    { "i": 0, "event": "line", "line": 1,
      "frames": [{ "name": "<module>", "line": 1, "vars": {} }] },
    { "i": 1, "event": "line", "line": 2,
      "frames": [{ "name": "<module>", "line": 2, "vars": { "steps": 0 } }] },
    { "i": 2, "event": "line", "line": 3,
      "frames": [{ "name": "<module>", "line": 3, "vars": { "steps": 0, "i": 0 } }],
      "world": { "player": [4, 5], "goalReached": false, "collected": [] } },
    { "i": 3, "event": "output", "output": { "stream": "stdout", "text": "moved right\n" } },
    { "i": 4, "event": "line", "line": 4,
      "frames": [{ "name": "<module>", "line": 4, "vars": { "steps": 0, "i": 0 } }],
      "world": { "player": [5, 5], "goalReached": false, "collected": [] } },
    { "i": 5, "event": "line", "line": 2,
      "frames": [{ "name": "<module>", "line": 2, "vars": { "steps": 1, "i": 0 } }] }
  ],
  "result": { "status": "ok" }
}
```

Note how step 4 shows the player already moved while `steps` is still 0: the world snapshot is taken after `move()` runs, the variable changes on the next line. This is the behaviour the variable table must make visible.

## 9. Validation rules (for the recorder's unit tests)

- V1. `i` equals the array index and is strictly increasing.
- V2. `frames[0].line === line` for every non-output step.
- V3. `output` steps have no `line` and no `frames`.
- V4. No step follows an `exception` step.
- V5. Every value in `vars` is JSON-serialisable and respects §5 limits.
- V6. `result.status !== "ok"` implies `result.error` exists, except for `timeout` and `step-limit`.
- V7. `sourceHash` matches `source`.
- V8. Replaying `0..n` steps never throws in the UI even when `world` is missing.
