/* World 4, Boss: The Automatic Analyst (hard) */
(() => {
  const R = String.raw;
  const mk = (seed, people, evil) => {
    const login = [], mail = [], fw = [];
    people.forEach((p, i) => { login.push('2026-03-23T07:' + String(40 + i).padStart(2, '0') + ':00Z login ok user=' + p + ' ip=10.20.0.' + (70 + i)); if (i % 2) login.push('2026-03-23T07:' + String(39 + i).padStart(2, '0') + ':30Z login fail user=' + p + ' ip=10.20.0.' + (70 + i)); mail.push(JSON.stringify({ time: '2026-03-23T08:' + String(i * 3).padStart(2, '0') + ':00Z', to: p, from: 'news@halcyon-freight.example', attachment: null })); fw.push('2026-03-23T09:' + String(10 + i) + ':00Z;10.20.0.' + (70 + i) + ';198.51.100.' + (20 + i) + ';443;' + (20000 + i * 911 + seed)); });
    evil.forEach(e => { mail.push(JSON.stringify({ time: e.t1, to: e.user, from: 'billing@' + e.dom, attachment: e.file })); for (let k = 0; k < e.fails; k++) login.push(e.t2.replace('00Z', String(10 + k) + 'Z').replace(/:(\d\d):/, (m, a) => ':' + a + ':') + ' login fail user=' + e.user + ' ip=' + e.ip); login.push(e.t3 + ' login ok user=' + e.user + ' ip=' + e.ip); fw.push(e.t4 + ';' + e.pc + ';' + e.ip + ';443;' + e.bytes); });
    login.sort(); fw.sort(); login.splice(3, 0, 'corrupt ### line'); fw.splice(2, 0, ''); mail.splice(1, 0, '{not json');
    return { 'login.log': login.join('\n') + '\n', 'mail.jsonl': mail.join('\n') + '\n', 'firewall.csv': 'time;src;dst;port;bytes\n' + fw.join('\n') + '\n' };
  };
  const A = mk(1, ['k.ito', 'l.meyer', 'tom', 'lea', 'j.okafor', 's.ng'], [{ user: 's.ng', dom: 'halcyon-freight-pay.example', file: 'bonus_2026.pdf.exe', t1: '2026-03-23T10:02:00Z', fails: 0, t2: '2026-03-23T10:20:00Z', t3: '2026-03-23T10:31:00Z', t4: '2026-03-23T10:44:00Z', pc: '10.20.0.75', ip: '203.0.113.199', bytes: 734003200 }]);
  const B = mk(7, ['ann', 'bo', 'cy', 'di'], [{ user: 'cy', dom: 'x-mail.example', file: 'plan.docm', t1: '2026-03-23T11:00:00Z', fails: 2, t2: '2026-03-23T11:10:00Z', t3: '2026-03-23T11:20:00Z', t4: '2026-03-23T11:30:00Z', pc: '10.20.0.72', ip: '203.0.113.61', bytes: 90000000 }]);
  const J = JSON.stringify, HID = 'hid = ' + J(B) + '\n';
  const READ = 'import re, json, csv\n\ndef read_logins():\n    rows = []\n    with open("login.log") as f:\n        for line in f:\n            m = re.match(r"(\\S+Z) login (ok|fail) user=(\\S+) ip=(\\S+)", line)\n            if m:\n                rows.append(m.groups())\n    return rows\n\ndef read_mails():\n    rows = []\n    with open("mail.jsonl") as f:\n        for line in f:\n            try:\n                rows.append(json.loads(line))\n            except ValueError:\n                continue\n    return rows\n\ndef read_firewall():\n    rows = []\n    with open("firewall.csv") as f:\n        for r in csv.DictReader(f, delimiter=";"):\n            rows.append({**r, "bytes": int(r["bytes"])})\n    return rows\n';
  CQ.addMission({
    id: 'w4-boss', world: 4, code: 'BOSS', boss: true, level: 'Hard code', title: 'The Automatic Analyst', xp: 480, minutes: 120,
    briefing: { from: 'Ops Lead Sam', lines: [
      'Something happened this morning, and three systems saw a part of it: the login server, the mail gateway and the firewall.',
      'Each one writes another format, and none of them understands the others. You do.',
      'Write a program that reads all three, connects the traces and names the victim. Tomorrow it must work again, with other data.',
      'You need 70%. No "How to" boxes: you have every piece from this world. The data is a [[simulation]].'
    ] },
    steps: [{ type: 'code', lang: 'python', title: 'Three logs, one story', intro: 'login.log is text, mail.jsonl has one JSON object per line, firewall.csv is separated by semicolons. All three contain broken lines. Look at them below the output.', files: A, tasks: [
      { title: 'Read everything', text: 'Write three functions without parameters. `read_logins()` returns a list of tuples (time, result, user, ip) with result ok or fail. `read_mails()` returns a list of dictionaries. `read_firewall()` returns a list of dictionaries with the keys time, src, dst, port and bytes, where bytes is a number (int). Broken and empty lines are skipped.',
        start: 'import re, json, csv\n\ndef read_logins():\n    return []\n\ndef read_mails():\n    return []\n\ndef read_firewall():\n    return []\n\nprint(len(read_logins()), len(read_mails()), len(read_firewall()))\n', tests: HID + R`a, b, c = need("read_logins")(), need("read_mails")(), need("read_firewall")()
check(len(a) == ${A['login.log'].split('\n').length - 2}, f"read_logins() found {len(a)} valid lines, expected ${A['login.log'].split('\n').length - 2}.")
check(tuple(a[0])[1] in ("ok", "fail") and len(a[0]) == 4, "Each login should be (time, result, user, ip).")
check(len(b) == ${A['mail.jsonl'].split('\n').length - 2} and all(isinstance(m, dict) for m in b), f"read_mails() found {len(b)} mails, expected ${A['mail.jsonl'].split('\n').length - 2}.")
check(len(c) == ${A['firewall.csv'].split('\n').length - 3}, f"read_firewall() found {len(c)} rows, expected ${A['firewall.csv'].split('\n').length - 3}.")
check(all(isinstance(r["bytes"], int) for r in c), "bytes must be a number: int(...).")
rerun(hid)`,
        solution: READ + '\nprint(len(read_logins()), len(read_mails()), len(read_firewall()))\n', why: 'Three formats, one clean shape. Data people say: 80 percent of the work is cleaning.', hints: ['Text: re.match. JSON: json.loads inside try. CSV: csv.DictReader(f, delimiter=";"), which skips empty lines by itself.', '`for r in csv.DictReader(f, delimiter=";"):` then `rows.append({**r, "bytes": int(r["bytes"])})`'] },
      { title: 'Bait', text: 'Write `suspicious_mails(mails)`: return only mails whose sender domain is not halcyon-freight.example AND whose attachment ends (in upper or lower case) with .exe, .scr, .docm, .xlsm or .js. Attachment can be None.',
        start: 'def suspicious_mails(mails):\n    return []\n\nprint(suspicious_mails([{"from": "a@b.example", "to": "x", "attachment": "bill.pdf.EXE"}]))\n', tests: R`f = need("suspicious_mails")
m = lambda s, a: {"from": s, "to": "x", "attachment": a, "time": "t"}
good = [m("a@evil.example", "bill.pdf.exe"), m("a@evil.example", "A.DOCM"), m("a@halcyon-freight.example.evil.example", "x.js"), m("a@nothalcyon-freight.example", "x.scr")]
bad = [m("a@halcyon-freight.example", "tool.exe"), m("a@evil.example", None), m("a@evil.example", "exe.pdf"), m("a@evil.example", "notes.txt")]
got = f(good + bad)
for x in good:
    check(x in got, f"Missed: from {x['from']} with {x['attachment']}.")
for x in bad:
    check(x not in got, f"Wrongly reported: from {x['from']} with {x['attachment']}.")`,
        solution: 'RISKY = (".exe", ".scr", ".docm", ".xlsm", ".js")\n\ndef suspicious_mails(mails):\n    found = []\n    for m in mails:\n        domain = m["from"].split("@")[-1].lower()\n        name = (m["attachment"] or "").lower()\n        if domain != "halcyon-freight.example" and name.endswith(RISKY):\n            found.append(m)\n    return found\n\nprint(suspicious_mails([{"from": "a@b.example", "to": "x", "attachment": "bill.pdf.EXE"}]))\n', why: 'Exact comparison of the domain: "nothalcyon-freight.example" and "halcyon-freight.example.evil.example" did not fool you.', hints: ['Take the part after the @ and compare it with !=, not with "in". endswith accepts a tuple of endings.', '`(m["attachment"] or "").lower().endswith((".exe", ".scr", ".docm", ".xlsm", ".js"))`'] },
      { title: 'Connect the traces', text: 'Now the whole program. Find each victim: a suspicious mail to a user, LATER a successful login of the same user from an ip outside 10.20., and LATER a transfer of more than 50,000,000 bytes to this same ip. Print one JSON list of objects with the keys user, attachment, ip, bytes, start (time of the mail) and end (time of the transfer), sorted by start.', award: 'CQ{three_logs_one_story}',
        start: READ + '\nincidents = []\n# connect mails, logins and firewall here\n\nprint(json.dumps(incidents, indent=2))\n', tests: HID + R`import json
def load(t):
    try:
        return json.loads(t)
    except ValueError:
        check(False, "Print only the JSON list, nothing else.")
r = load(out)
check(isinstance(r, list) and len(r) == 1, f"Expected exactly 1 incident, got {len(r) if isinstance(r, list) else r}.")
want = {"user": "s.ng", "attachment": "bonus_2026.pdf.exe", "ip": "203.0.113.199", "bytes": 734003200, "start": "2026-03-23T10:02:00Z", "end": "2026-03-23T10:44:00Z"}
for k, v in want.items():
    check(r[0].get(k) == v, f"The value of {k} should be {v}, you have {r[0].get(k)}.")
r = load(rerun(hid))
check(len(r) == 1 and r[0]["user"] == "cy" and r[0]["ip"] == "203.0.113.61", "With tomorrow's data your program does not find the right victim.")
late = dict(hid); late["mail.jsonl"] = hid["mail.jsonl"].replace("2026-03-23T11:00:00Z", "2026-03-23T12:59:00Z")
check(load(rerun(late)) == [], "The mail came AFTER login and transfer in this test, so it cannot be the cause. Compare the times.")
small = dict(hid); small["firewall.csv"] = hid["firewall.csv"].replace("90000000", "49000000")
check(load(rerun(small)) == [], "A transfer of 49,000,000 bytes is below the limit.")`,
        solution: READ + '\nRISKY = (".exe", ".scr", ".docm", ".xlsm", ".js")\n\nincidents = []\nfor m in read_mails():\n    if m["from"].split("@")[-1] == "halcyon-freight.example" or not (m["attachment"] or "").lower().endswith(RISKY):\n        continue\n    for time, result, user, ip in read_logins():\n        if user != m["to"] or result != "ok" or ip.startswith("10.20.") or time <= m["time"]:\n            continue\n        for t in read_firewall():\n            if t["dst"] == ip and t["time"] > time and t["bytes"] > 50_000_000:\n                incidents.append({"user": user, "attachment": m["attachment"], "ip": ip, "bytes": t["bytes"], "start": m["time"], "end": t["time"]})\n\nincidents.sort(key=lambda x: x["start"])\nprint(json.dumps(incidents, indent=2))\n', why: 's.ng opened "bonus_2026.pdf.exe" at 10:02 and lost 700 MB by 10:44. No single log showed that. Connecting sources is called [[correlation]], and it is the heart of every SIEM system. You will use one in World 7.', hints: ['Three loops inside each other, with tests that skip early (continue). Times in this format can be compared as text: "10:02" < "10:31".', 'Inside the mail loop: login with user == m["to"], result ok, ip not starting with 10.20., time > m["time"]. Inside that: firewall with dst == ip, time later, bytes > 50_000_000.'] }
    ] },
    { type: 'choice', title: 'Before it goes live', intro: 'Your program will run every hour. Sam asks two last questions.', questions: [
      { q: '"What if the attacker sends only 40 MB?"', options: [{ text: 'Then nothing bad has happened, because it is below the limit.', why: 'No. 40 MB can be the whole customer list.' }, { text: 'We miss it. So I note the limit as a known gap and add other signals.', correct: true, why: 'Correct. Each limit is a compromise between missed attacks and false alarms. Honest notes about gaps make a tool trustworthy.' }, { text: 'I set the limit to 0, then we never miss anything.', why: 'Then every web page becomes an alarm, and people stop reading them.' }] },
      { q: '"The program found s.ng. What happens next?"', options: [{ text: 'A human checks it, then isolates the PC and closes the account.', correct: true, why: 'Correct. The machine is fast, the human decides. For very clear cases, teams later automate the first step too.' }, { text: 'The program deletes the account of s.ng automatically.', why: 'No. One wrong alarm, and a person cannot work any more. Also, deleting destroys traces.' }, { text: 'Nothing, because the data is already gone.', why: 'No. The attacker still has access and will come back.' }] }
    ], hints: ['Every limit can be avoided by somebody who knows it.', 'What can go wrong if a program acts alone?'] }],
    real: { guide: 'wsl', text: 'You now have material for your first portfolio project: put the log analyser on GitHub with made-up sample data and a README that says what it finds and what it misses. Never publish real logs.' },
    debrief: { defended: ['You found the victim in minutes, and tomorrow the program does it alone.'], learned: ['Read, clean, connect, report: the four steps of every analysis.', 'Broken lines are normal: skip them, but never crash.', 'Compare domains exactly, not "somewhere inside".', 'Write down what your tool cannot see.'] }
  });
})();
