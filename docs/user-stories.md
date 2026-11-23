# GamePy — User stories and acceptance criteria

Version 1.0 · 23 November 2026 · Links to trace format v1.0 and the five wireframes.

## Personas

- **Learner (primary)** — first-year student, about three weeks of Python, works on a laptop in class. Cannot install software. Wants to see *why* the output happened, not only *that* it happened.
- **Teacher (secondary)** — sets exercises, wants to add a level without editing code.

## Priority (MoSCoW)

- **Must**: S1–S6, S8, S9, S11, S12
- **Should**: S7, S10, S13, S14
- **Could**: S15, S16
- **Won't (this version)**: accounts, cloud saving, sharing links, grading dashboards

---

## Epic 1 — Run and watch a program

### S1 Run code and see the result (Must)
As a learner, I want to run my code and see its output, so that I know whether it worked.
- Given a program with no syntax errors, when I press Run, then execution starts and step 1 is highlighted within 2 seconds.
- Given the program calls `print`, when it finishes, then the console shows the printed text in order.
- Given the program runs for more than 5 seconds, when the limit is reached, then execution stops and the console says the program was stopped.

### S2 Step forwards and backwards (Must)
As a learner, I want to move one step at a time in both directions, so that I can compare two neighbouring moments.
- Given a trace with at least two steps, when I press Next, then the highlighted line and the variable table update to the next step.
- Given I am at step 1, when I look at the controls, then Previous is disabled; the same applies to Next at the last step.
- Given I press Previous after Next, when the step changes, then the variable values return exactly to the earlier snapshot.

### S3 Play automatically (Must)
As a learner, I want the execution to play by itself, so that I can watch the overall flow before inspecting details.
- Given a trace, when I press Play, then steps advance automatically and the counter updates.
- Given playback is running, when I press Pause, then playback stops on the current step without losing position.
- Given I change the speed, when playback continues, then the new speed takes effect from the next step.

### S4 See the line that is running (Must)
As a learner, I want the current line highlighted, so that I can connect code to behaviour.
- Given a trace is loaded, when step `i` is shown, then exactly one line in `source` is highlighted (`steps[i].line`).
- Given the step changes, when the new line is rendered, then the previous highlight is removed in the same frame.

### S5 See variables at each step (Must)
As a learner, I want to see the value of every variable at the current step, so that I can explain the output.
- Given step `i` has variables, when it is rendered, then the table lists name, value and type.
- Given a variable was added or changed since step `i-1`, when the table renders, then that row is visually marked (not colour only — also a dot or label).
- Given a value is truncated, when it is rendered, then a marker shows that more content exists.

### S6 See the game world follow the code (Must)
As a learner, I want the game picture to match the current step, so that I trust the visualisation.
- Given a step includes `world`, when it is rendered, then the player, walls and goal match that snapshot.
- Given a step omits `world`, when it is rendered, then the canvas keeps the last known world and does not flicker.
- Given the player reaches the goal, when that step is shown, then the goal state is visible on the canvas.

### S7 Rebuild the console per step (Should)
As a learner, I want the console to show only what has been printed so far, so that output and code stay aligned.
- Given output steps 3 and 7 exist, when I view step 5, then only the output from step 3 is shown.
- Given I step backwards, when the index decreases, then later output disappears.

### S8 Survive an error (Must)
As a learner, I want to see where my code failed without losing the earlier steps, so that I can find the cause.
- Given code raises `NameError` on line 9, when the run ends, then line 9 is highlighted in red and the console shows the real message.
- Given the error occurred at step 12, when I step back, then steps 1–11 remain replayable.
- Given the code has a syntax error, when I press Run, then no steps are shown and the message names the line.

---

## Epic 2 — Help while working

### S9 Graded hints (Must)
As a learner, I want a small hint before the full answer, so that I still solve the problem myself.
- Given I have used no hints, when I open the hint panel, then only hint 1 is readable.
- Given hint 1 is shown, when I request the next hint, then hint 2 becomes readable and hint 3 stays locked.
- Given all hints are shown, when I read them, then no complete solution is displayed.

### S10 Understand the goal of a level (Should)
As a learner, I want to know what counts as success, so that I can tell when I am finished.
- Given a level is open, when I read the panel, then the goal is stated in one sentence.
- Given the goal is reached, when the last step is shown, then a completion message appears.
- Given the goal is not reached, when the program ends, then the message says the goal was not reached, without a score.

---

## Epic 3 — Levels

### S11 Choose a level (Must)
As a learner, I want to pick a level and see which ones are available, so that I am not overwhelmed.
- Given level 1 is not completed, when I open the level list, then level 2 is locked.
- Given level 1 is completed, when I return to the list, then level 2 is unlocked and level 1 can be replayed.
- Given a level is locked, when I click it, then nothing starts and the reason is shown.

### S12 Finish a level (Must)
As a learner, I want a short summary when I finish, so that I can decide whether to replay.
- Given the goal is reached, when the modal opens, then it shows moves, lines run and hints used.
- Given the modal is open, when I choose Replay, then the same trace is shown again from step 1.
- Given the modal is open, when I choose Next level, then the next level loads (if unlocked).

### S13 Add a level without code (Should)
As a teacher, I want to add a level by editing a file, so that I can reuse the tool for my own exercises.
- Given a valid level JSON file, when it is loaded, then the level appears in the list with its goal and hints.
- Given an invalid file (missing goal or start position), when it is loaded, then the tool reports which field is missing instead of failing silently.
- Given a new level is added, when I open it, then no source code changes are required.

---

## Epic 4 — Access

### S14 Use the tool with the keyboard only (Should)
As a learner who cannot use a mouse, I want full keyboard control, so that I can complete a level.
- Given focus is in the app, when I press the arrow keys, then the step moves forwards or backwards.
- Given focus is on a control, when I press Tab, then the focus outline is visible.
- Given I use only the keyboard, when I complete a level, then every action was reachable.

### S15 Read the interface comfortably (Could)
As a learner, I want readable text, so that I do not strain to use the tool.
- Given any panel, when it renders, then body text is at least 14 px.
- Given a value changed, when it is marked, then the marking includes a non-colour cue.

### S16 Keep my place (Could)
As a learner, I want my progress kept between visits, so that I do not restart each lesson.
- Given I completed level 1, when I reopen the page, then level 2 is still unlocked.
- Given I cleared my browser data, when I reopen, then progress resets without an error.

---

## Traceability

| Story | Uses trace field | Screen (wireframe) |
|---|---|---|
| S1 | `source`, `result` | 01 |
| S2, S3, S7 | `steps[i]`, `steps.length` | 01 |
| S4 | `steps[i].line` | 01 |
| S5 | `steps[i].frames[0].vars` | 01 |
| S6 | `steps[i].world` | 01 |
| S8 | `result.error`, exception step | 05 |
| S9 | level JSON `hints` | 03 |
| S11, S13 | level JSON | 02 |
| S12 | last step `world.goalReached` | 04 |
| S14–S16 | — | 02, 06 (accessibility block) |
