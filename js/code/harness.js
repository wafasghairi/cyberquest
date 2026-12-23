/*
  CyberQuest: the Python program that runs and checks the player's code (Python and SQL).
  It gets one JSON text and returns one JSON text. The same code runs in the browser and in tests/all-code.js.
  Python task tests can use: out (what was printed), ns (all names of the program), need('name'), check(condition, 'message'),
  rerun({'file': 'other content'}) -> what it prints with other files.
  SQL tasks compare the rows with those of the solution, on the visible data and on hidden data.
*/
CQ.harness = String.raw`
import sys, io, os, json, importlib, contextlib, traceback, tempfile, shutil

class CqStop(Exception):
    pass

def cq_run(text):
    job = json.loads(text)
    res = {"out": "", "err": "", "ok": False, "message": "", "table": None}
    home, box = os.getcwd(), tempfile.mkdtemp()
    os.chdir(box)
    sys.path.insert(0, box)
    sys.dont_write_bytecode = True
    try:
        (cq_sql if job["lang"] == "sql" else cq_python)(job, res)
    except CqStop as e:
        res["message"] = str(e)
    except BaseException as e:
        res["message"] = "The check itself stopped: " + type(e).__name__ + ": " + str(e)
    finally:
        os.chdir(home)
        sys.path.remove(box)
        shutil.rmtree(box, ignore_errors=True)
    return json.dumps(res)

def cq_error(code):
    kind, e, tb = sys.exc_info()
    line = None
    if isinstance(e, SyntaxError):
        line = e.lineno
    else:
        for f in traceback.extract_tb(tb):
            if f.filename == "your_code.py":
                line = f.lineno
    t = kind.__name__ + ": " + str(e if not isinstance(e, SyntaxError) else e.msg)
    if line:
        rows = code.split("\n")
        t = "Line " + str(line) + ": " + (rows[line - 1].strip() if line <= len(rows) else "") + "\n" + t
    return t

def cq_python(job, res):
    code = job["code"]
    def once(files):
        for n, t in files.items():
            with open(n, "w", encoding="utf-8", newline="\n") as f:
                f.write(t)
        for n in files:
            sys.modules.pop(n.replace(".py", ""), None)
        importlib.invalidate_caches()
        ns, buf = {"__name__": "__main__"}, io.StringIO()
        with contextlib.redirect_stdout(buf):
            try:
                exec(compile(code, "your_code.py", "exec"), ns)
            except SystemExit:
                pass
            except BaseException:
                res["out"] = buf.getvalue()[:20000]
                raise
        return buf.getvalue(), ns
    base = job.get("files") or {}
    try:
        out, ns = once(base)
    except BaseException:
        res["err"] = cq_error(code)
        res["message"] = "Your program stopped with an error. Read the last line first."
        return
    res["out"] = out[:20000]
    if not job.get("tests"):
        res["ok"] = True
        return
    def check(ok, message):
        if not ok:
            raise CqStop(message)
    def need(name):
        if name not in ns:
            raise CqStop("Your code has no function or variable called " + name + ".")
        return ns[name]
    def rerun(files):
        return once({**base, **files})[0]
    env = {"out": out, "ns": ns, "check": check, "need": need, "rerun": rerun, "code": code}
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            exec(compile(job["tests"], "tests.py", "exec"), env)
        res["ok"] = True
    except CqStop:
        raise
    except BaseException:
        res["err"] = cq_error(code)
        res["message"] = "Your code stopped with an error while I tested it with other data."

def cq_sql(job, res):
    import sqlite3
    def rows(setup, query):
        db = sqlite3.connect(":memory:")
        try:
            db.executescript(setup)
            cur = db.execute(query)
            return [d[0] for d in cur.description or []], cur.fetchall()
        finally:
            db.close()
    query = job["code"].strip().rstrip(";")
    plain = "\n".join(l for l in query.split("\n") if not l.strip().startswith("--")).strip()
    if not plain:
        raise CqStop("Write a query first.")
    try:
        head, got = rows(job["setup"], query)
    except Exception as e:
        res["err"] = "SQL error: " + str(e)
        res["message"] = "The database did not understand the query."
        return
    res["table"] = {"head": head, "rows": [[None if v is None else str(v) for v in r] for r in got[:40]], "count": len(got)}
    if not job.get("solution"):
        res["ok"] = True
        return
    for part, setup in (("", job["setup"]), (" I also tried it on other data.", job.get("hidden") or "")):
        if not setup:
            continue
        a, b = rows(setup, query)[1], rows(setup, job["solution"])[1]
        norm = lambda r: tuple(round(v, 4) if isinstance(v, float) else v for v in r)
        a, b = [norm(r) for r in a], [norm(r) for r in b]
        if a and b and len(a[0]) != len(b[0]):
            raise CqStop("The result should have " + str(len(b[0])) + " column(s), yours has " + str(len(a[0])) + ".")
        if len(a) != len(b):
            raise CqStop("Expected " + str(len(b)) + " row(s), got " + str(len(a)) + "." + part)
        if job.get("ordered") and a != b:
            raise CqStop(("The rows are right, but the order is not." if sorted(map(str, a)) == sorted(map(str, b)) else "Some values are different from what I expected.") + part)
        if sorted(map(str, a)) != sorted(map(str, b)):
            raise CqStop("Some values are different from what I expected." + part)
    res["ok"] = True
`;
