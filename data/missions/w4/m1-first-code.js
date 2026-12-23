/* World 4, Mission 1: First Code (guided): Python basics */
(() => {
  const R = String.raw;
  CQ.addMission({
    id: 'w4-m1', world: 4, code: 'M1', level: 'Guided code', title: 'First Code', xp: 260, minutes: 60,
    briefing: { from: 'Ops Lead Sam', lines: [
      'Bash glues tools together. For bigger ideas, security people use [[python|Python]]: scanners, log tools, exploits and defenses are written in it.',
      'You start from zero. Five small tasks, each one a real building block.',
      'Your code really runs, right here in your browser. Hidden tests check it with other data, so write a rule, not an answer.',
      'Mistakes are normal. Read the last line of the error message first: it usually tells you what is wrong.'
    ] },
    steps: [{ type: 'code', lang: 'python', title: 'Building blocks', intro: 'Write on the right. **Run** shows what your program prints, **Check** tests it.'.replace(/\*\*/g, ''), tasks: [
      { title: 'Say it', text: 'Print exactly two lines: first `Halcyon scan report`, then `Open ports: 3`. Use the list for the number.', learn: '`print("text")` writes a line. `name = value` stores something. A list looks like `[22, 80]`, and `len(list)` counts it. An f-string puts values into text: `print(f"Total: {len(ports)}")`.',
        start: 'ports = [22, 80, 443]\n# print two lines below\n', tests: R`lines = out.strip().split("\n")
check(len(lines) == 2, "Print exactly two lines. You printed " + str(len(lines)) + ".")
check(lines[0] == "Halcyon scan report", "The first line must be: Halcyon scan report")
check(lines[1] == "Open ports: 3", "The second line must be: Open ports: 3")
check("len(" in code, "Let Python count: use len(ports) instead of typing 3.")`,
        solution: 'ports = [22, 80, 443]\nprint("Halcyon scan report")\nprint(f"Open ports: {len(ports)}")\n', why: 'Text, a list, a function and an f-string: with these you can already print half of all reports.', hints: ['Two print lines. The second one starts with f"Open ports: and has {len(ports)} inside.', '`print(f"Open ports: {len(ports)}")`'] },
      { title: 'Decide', text: 'Write a function `risk(port)` that returns `"high"` for the ports 21 and 23, `"check"` for 3389 and 5432, and `"ok"` for everything else.', learn: '`def name(value):` starts a function, `return` gives the result back. The lines that belong to it are indented by four spaces. `if port in (21, 23):` tests several values, then `elif ...:` and `else:`.',
        start: 'def risk(port):\n    return "ok"\n\nprint(risk(23))\n', tests: R`risk = need("risk")
for p, want in ((21, "high"), (23, "high"), (3389, "check"), (5432, "check"), (22, "ok"), (443, "ok"), (2323, "ok")):
    got = risk(p)
    check(got == want, f"risk({p}) should return '{want}', but it returned {got!r}.")`,
        solution: 'def risk(port):\n    if port in (21, 23):\n        return "high"\n    elif port in (3389, 5432):\n        return "check"\n    else:\n        return "ok"\n\nprint(risk(23))\n', why: 'FTP and Telnet are unencrypted, remote desktop and databases should not be open to everybody. Your knowledge from World 2 is now a rule that a machine applies.', hints: ['Three branches: if, elif, else, each with its own return.', '`if port in (21, 23):` then `return "high"` on the next line, indented.'] },
      { title: 'Repeat', text: 'Write `risky(ports)`: it gets a list of ports and returns a new list with only those that are 21, 23 or 3389, in the same order.', learn: '`for p in ports:` does something for each element. Start with an empty list `found = []` and add with `found.append(p)`. Put the `return` after the loop, at the same indentation as `for`.',
        start: 'def risky(ports):\n    found = []\n    # your loop here\n    return found\n\nprint(risky([22, 23, 80, 3389]))\n', tests: R`risky = need("risky")
check(risky([22, 23, 80, 3389]) == [23, 3389], f"risky([22, 23, 80, 3389]) should be [23, 3389], but it is {risky([22, 23, 80, 3389])}.")
check(risky([]) == [], "An empty list should give an empty list.")
check(risky([443, 80]) == [], "A list without risky ports should give an empty list.")
check(risky([3389, 21, 21]) == [3389, 21, 21], "Keep the order and keep repeated ports.")`,
        solution: 'def risky(ports):\n    found = []\n    for p in ports:\n        if p in (21, 23, 3389):\n            found.append(p)\n    return found\n\nprint(risky([22, 23, 80, 3389]))\n', why: 'Loop, test, collect. This pattern is inside almost every security tool.', hints: ['A for loop, inside it an if, inside that an append.', 'If the result is too short, your return may stand inside the loop.'] },
      { title: 'Count', text: 'Write `count_ips(lines)`: every line starts with an IP address, then a space. Return a dictionary with the number of lines for each address.', learn: 'A [[dictionary]] stores pairs: `{"10.0.0.5": 3}`. `line.split()` cuts a text at the spaces, `[0]` takes the first piece. `counts.get(ip, 0)` gives the old value, or 0 if there is none yet.',
        start: 'def count_ips(lines):\n    counts = {}\n    return counts\n\nlog = ["10.0.0.5 GET /", "10.0.0.9 GET /admin", "10.0.0.5 GET /css"]\nprint(count_ips(log))\n', tests: R`f = need("count_ips")
check(f(["10.0.0.5 GET /", "10.0.0.9 GET /admin", "10.0.0.5 GET /css"]) == {"10.0.0.5": 2, "10.0.0.9": 1}, "The example should give {'10.0.0.5': 2, '10.0.0.9': 1}.")
check(f([]) == {}, "No lines: an empty dictionary.")
check(f(["1.1.1.1 a"] * 50) == {"1.1.1.1": 50}, "50 equal lines should give the number 50.")`,
        solution: 'def count_ips(lines):\n    counts = {}\n    for line in lines:\n        ip = line.split()[0]\n        counts[ip] = counts.get(ip, 0) + 1\n    return counts\n\nlog = ["10.0.0.5 GET /", "10.0.0.9 GET /admin", "10.0.0.5 GET /css"]\nprint(count_ips(log))\n', why: 'The Python version of `cut | sort | uniq -c`. Now you can go on working with the numbers.', hints: ['For each line: take the address, then counts[ip] = old value + 1.', '`counts[ip] = counts.get(ip, 0) + 1`'] },
      { title: 'Survive bad data', text: 'Write `to_port(text)`: return the number if the text is a valid port from 1 to 65535, otherwise return `None`. It must never crash.', learn: '`int("80")` turns text into a number, but `int("abc")` stops the program with a ValueError. Catch it: `try:` ... `except ValueError:` ... Real data is always dirty.', award: 'CQ{it_never_crashes}',
        start: 'def to_port(text):\n    return int(text)\n\nprint(to_port("443"))\nprint(to_port("abc"))\n', tests: R`f = need("to_port")
for t, want in (("80", 80), ("65535", 65535), ("1", 1), ("0", None), ("65536", None), ("-5", None), ("abc", None), ("", None), ("22x", None), (" 443 ", 443)):
    try:
        got = f(t)
    except Exception as e:
        check(False, f"to_port({t!r}) crashed with {type(e).__name__}.")
    check(got == want, f"to_port({t!r}) should return {want}, but it returned {got!r}.")`,
        solution: 'def to_port(text):\n    try:\n        n = int(text)\n    except ValueError:\n        return None\n    if 1 <= n <= 65535:\n        return n\n    return None\n\nprint(to_port("443"))\nprint(to_port("abc"))\n', why: 'You checked type, range and errors. Exactly this habit prevents a large part of all security holes: [[input-validation|input validation]].', hints: ['First try to convert, and return None in the except part. Then check the range.', '`if 1 <= n <= 65535:` then `return n`'] }
    ] }],
    real: { guide: 'wsl', text: 'Python is already on most Linux systems: type `python3` in WSL. On Windows, get it from python.org. Save your functions in a file, for example `tools.py`, and start it with `python3 tools.py`.' },
    debrief: { defended: ['You built five small tools that sort, count and check data without crashing.'], learned: ['`print`, variables, lists, dictionaries and f-strings.', '`if`, `for`, `def` and `return`; indentation shows what belongs together.', '`try` / `except` keeps a program alive.', 'Never trust data from outside: check type and range.'] }
  });
})();
