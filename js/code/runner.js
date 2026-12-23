/*
  CyberQuest: runs Python and SQL in the background with Pyodide (real Python for the browser, free).
  It is loaded from the internet the first time (some MB) and then kept by the browser.
  CQ.runner.run(job) -> Promise of { out, err, ok, message, table }.  An endless loop is stopped after 10 seconds.
*/
CQ.runner = (() => {
  const BASE = 'https://cdn.jsdelivr.net/pyodide/v0.29.5/full/';
  const LIMIT = 10000;
  let worker = null, ready = null, n = 0;
  const open = {};

  const source = () => `
    let py;
    self.onmessage = async e => {
      const m = e.data;
      try {
        if (m.start) {
          importScripts('${BASE}pyodide.js');
          py = await loadPyodide({ indexURL: '${BASE}' });
          await py.loadPackage(['sqlite3', 'hashlib'], { messageCallback() {} }); // hashlib brings OpenSSL: pbkdf2_hmac, scrypt
          py.runPython(m.start);
          self.postMessage({ ready: true });
        } else self.postMessage({ id: m.id, res: py.globals.get('cq_run')(m.job) });
      } catch (x) { self.postMessage({ id: m.id, fail: String(x && x.message || x) }); }
    };`;

  function start() {
    if (ready) return ready;
    ready = new Promise((ok, no) => {
      // A worker made from text also works when index.html is opened by double-click.
      worker = new Worker(URL.createObjectURL(new Blob([source()], { type: 'text/javascript' })));
      worker.onerror = () => { stop(); no(new Error('offline')); };
      worker.onmessage = e => {
        const m = e.data;
        if (m.ready) { ok(); return; }
        if (m.id === undefined) { stop(); no(new Error(m.fail)); return; }
        const o = open[m.id];
        delete open[m.id];
        if (o) o(m.fail ? { out: '', err: m.fail, ok: false, message: 'Python stopped.' } : JSON.parse(m.res));
      };
      worker.postMessage({ start: CQ.harness });
    });
    return ready;
  }
  function stop() { if (worker) worker.terminate(); worker = null; ready = null; }

  async function run(job) {
    try { await start(); }
    catch (e) { return { out: '', err: '', ok: false, offline: true, message: 'Python could not be loaded. The first time, this needs an internet connection. Check it and press the button again.' }; }
    const id = n += 1;
    return new Promise(done => {
      const t = setTimeout(() => { delete open[id]; stop(); start().catch(() => {}); done({ out: '', err: '', ok: false, message: 'Stopped after 10 seconds. Is there a loop that never ends?' }); }, LIMIT);
      open[id] = r => { clearTimeout(t); done(r); };
      worker.postMessage({ id, job: JSON.stringify(job) });
    });
  }
  return { run, start };
})();
