/* Runs the Python labs. Pyodide (CPython compiled to WebAssembly) is downloaded from the CDN on first use, about 5 MB,
   and then comes from the browser cache. The page starts this worker and terminates it when code runs too long. */
const VERSION = '0.28.3';
const BASE = `https://cdn.jsdelivr.net/pyodide/v${VERSION}/full/`;

const ready = (async () => {
  importScripts(`${BASE}pyodide.js`);
  const py = await loadPyodide({ indexURL: BASE });
  // each test gets a namespace of its own, so one test can't affect the next
  py.runPython(`
import io, json, sys, traceback
from contextlib import redirect_stdout

def _short_error(e, test):
    # keep only the learner's own frames, then the message
    lines = [f"line {f.lineno}" for f in traceback.extract_tb(e.__traceback__) if f.filename == "your code"]
    if isinstance(e, SyntaxError) and e.lineno:
        lines = [f"line {e.lineno}"]
    where = f" ({lines[-1]})" if lines else ""
    if isinstance(e, AssertionError):
        if str(e):
            return f"{e}{where}"
        # an assert without a message: show the check itself
        at = [f.lineno for f in traceback.extract_tb(e.__traceback__) if f.filename == "test"]
        return "expected: " + test.splitlines()[at[-1] - 1].strip().removeprefix("assert ") if at else f"an assert failed{where}"
    return f"{type(e).__name__}: {e}{where}"

def _run(code, tests):
    results, out = [], io.StringIO()
    for t in json.loads(tests):
        ns = {"__name__": "lab"}
        try:
            with redirect_stdout(out):
                exec(compile(code, "your code", "exec"), ns)
                exec(compile(t["code"], "test", "exec"), ns)
            results.append({"name": t["name"], "ok": True})
        except BaseException as e:
            results.append({"name": t["name"], "ok": False, "error": _short_error(e, t["code"])})
    return json.dumps({"results": results, "output": out.getvalue()[:4000]})
`);
  return py;
})();

ready.then(() => postMessage({ type: 'ready' }), e => postMessage({ type: 'failed', error: String(e && e.message || e) }));

onmessage = async ({ data }) => {
  try {
    const py = await ready;
    postMessage({ type: 'done', id: data.id, ...JSON.parse(py.globals.get('_run')(data.code, JSON.stringify(data.tests))) });
  } catch (e) {
    postMessage({ type: 'error', id: data.id, error: String(e && e.message || e) });
  }
};
