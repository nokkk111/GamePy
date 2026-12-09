// GamePy — application entry point.
// Stage 1: real Python (CPython via Pyodide/WebAssembly) runs inside the page.
// Later stages (docs/backlog.xlsx): trace recorder (10 Dec), Run wired to steps
// (20 Dec), replay controls (8 Jan). Data contract: docs/trace-format.docx (v1.0).
//
// How to read this file:
//   1. Where Python comes from          (PYODIDE_URL)
//   2. The page elements we touch       (els)
//   3. Two small helpers                (setStatus, appendOutput)
//   4. boot()  — download and start Python
//   5. run()   — execute the code in the editor
//   6. Input handling at the bottom     (buttons, keys, tabs)

// ---------------------------------------------------------------------------
// 1. Where Python comes from
// ---------------------------------------------------------------------------
// Pyodide is CPython compiled to WebAssembly: a real Python interpreter that
// the browser can download and execute. There is no server involved, so the
// learner's code never leaves their computer.
// The campus network could not reach cdn.jsdelivr.net; I solved it with the Clash proxy.
const PYODIDE_URL = "https://fastly.jsdelivr.net/pyodide/v0.29.5/full/";

// ---------------------------------------------------------------------------
// 2. The page elements we need to touch
// ---------------------------------------------------------------------------
// Looked up once at load time and reused, instead of searching the page again
// on every click (that would be slower and harder to read).
const els = {
  run: document.getElementById("run-button"),
  code: document.getElementById("code-input"),
  output: document.getElementById("console-output"),
  variables: document.getElementById("variables-placeholder"),
  tabVariables: document.getElementById("tab-variables"),
  tabConsole: document.getElementById("tab-console"),
  status: document.getElementById("status-message"),
  counter: document.getElementById("step-counter"),
};

let pyodide = null; // stays null until boot() has finished loading the runtime
let running = false; // true while a program is executing, to block a second Run

// ---------------------------------------------------------------------------
// 3. Two small helpers
// ---------------------------------------------------------------------------

// Writes one line of text into the status bar above the editor.
function setStatus(text) {
  els.status.textContent = text;
}

// Adds one line to the Console panel.
// kind === "error" gives the line the red style from css/main.css.
// Output is appended and the panel scrolls down, so the newest line is visible.
function appendOutput(text, kind = "out") {
  const line = document.createElement("span");
  line.className = kind === "error" ? "console-line error" : "console-line";
  line.textContent = text.endsWith("\n") ? text : text + "\n";
  els.output.appendChild(line);
  els.output.scrollTop = els.output.scrollHeight;
}

// ---------------------------------------------------------------------------
// 4. boot() — download Python and get it ready
// ---------------------------------------------------------------------------
// async/await means: "start this step, wait for it to finish, then continue".
// Loading Python is a network download, so every step here has to wait.
async function boot() {
  // 4a. Add the Pyodide loader script to the page.
  //     A <script> tag does not tell us when it has finished, so we wrap it in
  //     a Promise: resolve() when it loads, reject() if the download fails.
  await new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = PYODIDE_URL + "pyodide.js";
    s.onload = resolve;
    s.onerror = () => reject(new Error("Could not load Pyodide from the CDN."));
    document.head.appendChild(s);
  });

  // 4b. Start the interpreter. This is the slow step (5–20 s on a first visit,
  //     cached afterwards). When it resolves, `pyodide` is the Python runtime.
  pyodide = await loadPyodide({ indexURL: PYODIDE_URL });

  // 4c. Route Python's output into our own console panel.
  //     "batched" means Pyodide collects the text and calls us with the chunk,
  //     instead of giving us one character at a time.
  //     stdout = normal print(), stderr = error messages (shown in red).
  pyodide.setStdout({ batched: (s) => appendOutput(s + "\n") });
  pyodide.setStderr({ batched: (s) => appendOutput(s + "\n", "error") });

  // 4d. Enable Run and show which Python version is loaded.
  els.run.disabled = false;
  let pyVersion = "";
  try {
    // Runs a tiny Python expression to read the version number.
    pyVersion = pyodide.runPython("import sys; sys.version.split()[0]");
  } catch (_) {
    /* version label is cosmetic; ignore */
  }
  const label = pyVersion ? "Python " + pyVersion + " · Pyodide " + pyodide.version : "Pyodide " + pyodide.version;
  setStatus("Ready — " + label + " · press Run");
}

// ---------------------------------------------------------------------------
// 5. run() — execute whatever is in the editor
// ---------------------------------------------------------------------------
async function run() {
  // Ignore the click if Python is not ready yet, or if a run is still going.
  if (!pyodide || running) return;
  running = true;
  els.run.disabled = true;
  els.output.textContent = "";
  setStatus("Running…");

  const started = performance.now(); // milliseconds timestamp, used for timing
  try {
    // Fresh namespace for every run: nothing survives from the previous program.
    // "dict" is Python's own dictionary type; asking Python to create one gives
    // us an empty scope to run the learner's code in.
    const globals = pyodide.globals.get("dict")();
    pyodide.runPython(els.code.value, { globals });
    globals.destroy(); // free the object created across the JS ↔ Python bridge
    setStatus("Finished in " + Math.round(performance.now() - started) + " ms");
  } catch (err) {
    // A Python error arrives here. Keep the message, drop empty lines, show red.
    const text = String(err.message || err).split("\n").filter(Boolean).join("\n");
    appendOutput(text, "error");
    setStatus("Stopped: " + (err.type || "PythonError"));
  } finally {
    // "finally" always runs, success or failure, so the button never stays
    // disabled after a crash.
    running = false;
    els.run.disabled = false;
    els.counter.textContent = "Step – / –";
  }
}

// ---------------------------------------------------------------------------
// 6. Input handling
// ---------------------------------------------------------------------------
els.run.addEventListener("click", run);

// Ctrl+Enter (or Cmd+Enter on a Mac) runs the program without using the mouse.
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    run();
  }
});

// Tab inserts four spaces instead of moving focus away from the editor.
// preventDefault() stops the browser's normal Tab behaviour.
els.code.addEventListener("keydown", (e) => {
  if (e.key !== "Tab") return;
  e.preventDefault();
  const { selectionStart: a, selectionEnd: b, value } = els.code;
  els.code.value = value.slice(0, a) + "    " + value.slice(b);
  els.code.selectionStart = els.code.selectionEnd = a + 4;
});

// Minimal tab switching so the panel is not dead; the variable table lands in stage C.
function showTab(which) {
  const isConsole = which === "console";
  els.tabConsole.setAttribute("aria-selected", String(isConsole));
  els.tabVariables.setAttribute("aria-selected", String(!isConsole));
  els.output.hidden = !isConsole;
  els.variables.hidden = isConsole;
}
els.tabConsole.addEventListener("click", () => showTab("console"));
els.tabVariables.addEventListener("click", () => showTab("variables"));

// Start everything. If loading fails (offline, blocked network), say so on the
// page instead of leaving a dead button.
boot().catch((err) => {
  setStatus("Python failed to load: " + err.message);
  appendOutput("Could not start Python. Check the network connection and reload.", "error");
});
