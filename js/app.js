// GamePy — application entry point.
// Stage 1: real Python (CPython via Pyodide/WebAssembly) runs inside the page.
// Later stages (docs/backlog.xlsx): trace recorder (10 Dec), Run wired to steps
// (20 Dec), replay controls (8 Jan). Data contract: docs/trace-format.docx (v1.0).

// The campus network could not reach cdn.jsdelivr.net; I solved it with the Clash proxy.
const PYODIDE_URL = "https://fastly.jsdelivr.net/pyodide/v0.29.5/full/";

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

let pyodide = null;
let running = false;

function setStatus(text) {
  els.status.textContent = text;
}

function appendOutput(text, kind = "out") {
  const line = document.createElement("span");
  line.className = kind === "error" ? "console-line error" : "console-line";
  line.textContent = text.endsWith("\n") ? text : text + "\n";
  els.output.appendChild(line);
  els.output.scrollTop = els.output.scrollHeight;
}

async function boot() {
  await new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = PYODIDE_URL + "pyodide.js";
    s.onload = resolve;
    s.onerror = () => reject(new Error("Could not load Pyodide from the CDN."));
    document.head.appendChild(s);
  });

  pyodide = await loadPyodide({ indexURL: PYODIDE_URL });

  pyodide.setStdout({ batched: (s) => appendOutput(s + "\n") });
  pyodide.setStderr({ batched: (s) => appendOutput(s + "\n", "error") });

  els.run.disabled = false;
  let pyVersion = "";
  try {
    pyVersion = pyodide.runPython("import sys; sys.version.split()[0]");
  } catch (_) {
    /* version label is cosmetic; ignore */
  }
  const label = pyVersion ? "Python " + pyVersion + " · Pyodide " + pyodide.version : "Pyodide " + pyodide.version;
  setStatus("Ready — " + label + " · press Run");
}

async function run() {
  if (!pyodide || running) return;
  running = true;
  els.run.disabled = true;
  els.output.textContent = "";
  setStatus("Running…");

  const started = performance.now();
  try {
    // Fresh namespace for every run: nothing survives from the previous program.
    const globals = pyodide.globals.get("dict")();
    pyodide.runPython(els.code.value, { globals });
    globals.destroy();
    setStatus("Finished in " + Math.round(performance.now() - started) + " ms");
  } catch (err) {
    const text = String(err.message || err).split("\n").filter(Boolean).join("\n");
    appendOutput(text, "error");
    setStatus("Stopped: " + (err.type || "PythonError"));
  } finally {
    running = false;
    els.run.disabled = false;
    els.counter.textContent = "Step – / –";
  }
}

els.run.addEventListener("click", run);

document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    run();
  }
});

// Tab inserts four spaces instead of moving focus away from the editor.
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

boot().catch((err) => {
  setStatus("Python failed to load: " + err.message);
  appendOutput("Could not start Python. Check the network connection and reload.", "error");
});
