/* World 4, Mission 3: Build Your Own Tools (medium): scanner and hash cracker */
(() => {
  const R = String.raw;
  const NET = R`"""A simulated network. connect(ip, port) returns the greeting of a service,
or raises ConnectionRefusedError (closed) or TimeoutError (a firewall drops the packets)."""
_OPEN = {("10.20.0.20", 22): "SSH-2.0-OpenSSH_9.2p1", ("10.20.0.20", 445): "", ("10.20.0.25", 22): "SSH-2.0-OpenSSH_9.2p1", ("10.20.0.25", 80): "HTTP nginx/1.22", ("10.20.0.45", 22): "SSH-2.0-OpenSSH_7.4", ("10.20.0.45", 21): "220 vsFTPd 2.3.4"}
_DROP = {"10.20.0.30"}
calls = []

def connect(ip, port):
    calls.append((ip, port))
    if ip in _DROP:
        raise TimeoutError("no answer")
    if (ip, port) in _OPEN:
        return _OPEN[(ip, port)]
    raise ConnectionRefusedError("closed")
`;
  CQ.addMission({
    id: 'w4-m3', world: 4, code: 'M3', level: 'Medium code', title: 'Build Your Own Tools', xp: 320, minutes: 75,
    briefing: { from: 'Ops Lead Sam', lines: [
      'You have used nmap and tested leaked password hashes. Now build small versions yourself. If you can build a tool, you understand it.',
      'First a port scanner that reads banners. Then a password auditor that also handles salted hashes.',
      'The scanner works on simnet, a [[simulation|simulated]] network inside your browser.',
      'You know the rule: scan and test only what you have permission for.'
    ] },
    steps: [{ type: 'code', lang: 'python', title: 'Scanner and auditor', intro: 'simnet.py and the other files are shown below the output. Read simnet.py first: reading other people\'s code is half of the job.', files: { 'simnet.py': NET }, tasks: [
      { title: 'Knock on one door', text: 'Write `check_port(ip, port)`. It returns `"open"`, `"closed"` or `"filtered"` (no answer).', learn: '`from simnet import connect` brings the function in. It raises a different error for each case, so use two except parts: `except ConnectionRefusedError:` and `except TimeoutError:`.',
        start: 'from simnet import connect\n\ndef check_port(ip, port):\n    connect(ip, port)\n    return "open"\n\nprint(check_port("10.20.0.25", 80))\n', tests: R`f = need("check_port")
check(f("10.20.0.25", 80) == "open", "10.20.0.25 port 80 is open.")
check(f("10.20.0.25", 81) == "closed", "10.20.0.25 port 81 refuses the connection: closed.")
check(f("10.20.0.30", 5432) == "filtered", "10.20.0.30 never answers: filtered.")`,
        solution: 'from simnet import connect\n\ndef check_port(ip, port):\n    try:\n        connect(ip, port)\n        return "open"\n    except ConnectionRefusedError:\n        return "closed"\n    except TimeoutError:\n        return "filtered"\n\nprint(check_port("10.20.0.25", 80))\n', why: 'The three answers you know from nmap, and now you know where they come from.', hints: ['try, then two except blocks with their own return.', '`except TimeoutError:` then `return "filtered"`'] },
      { title: 'Scan a list', text: 'Write `scan(ips, ports)`. Return a list of tuples `(ip, port, banner)` for each open port, sorted. Skip a machine after its FIRST timeout: more tries would only cost time.', learn: 'Two loops inside each other. `break` leaves the inner loop, so the next machine starts. `sorted(list)` sorts tuples from left to right.',
        start: 'from simnet import connect\n\ndef scan(ips, ports):\n    found = []\n    return sorted(found)\n\nfor row in scan(["10.20.0.20", "10.20.0.25", "10.20.0.30", "10.20.0.45"], [21, 22, 80, 445]):\n    print(row)\n', tests: R`import simnet
f = need("scan")
want = [("10.20.0.20", 22, "SSH-2.0-OpenSSH_9.2p1"), ("10.20.0.20", 445, ""), ("10.20.0.25", 22, "SSH-2.0-OpenSSH_9.2p1"), ("10.20.0.25", 80, "HTTP nginx/1.22"), ("10.20.0.45", 21, "220 vsFTPd 2.3.4"), ("10.20.0.45", 22, "SSH-2.0-OpenSSH_7.4")]
ns["connect"].__globals__["calls"].clear()
got = f(["10.20.0.45", "10.20.0.30", "10.20.0.25", "10.20.0.20"], [445, 80, 22, 21])
check(got == want, f"Expected {len(want)} sorted tuples (ip, port, banner). Got: {str(got)[:200]}")
n = len([c for c in ns["connect"].__globals__["calls"] if c[0] == "10.20.0.30"])
check(n == 1, f"You knocked {n} times on 10.20.0.30. Leave a machine after its first timeout.")`,
        solution: 'from simnet import connect\n\ndef scan(ips, ports):\n    found = []\n    for ip in ips:\n        for port in ports:\n            try:\n                banner = connect(ip, port)\n                found.append((ip, port, banner))\n            except ConnectionRefusedError:\n                pass\n            except TimeoutError:\n                break\n    return sorted(found)\n\nfor row in scan(["10.20.0.20", "10.20.0.25", "10.20.0.30", "10.20.0.45"], [21, 22, 80, 445]):\n    print(row)\n', why: 'A working scanner in fifteen lines. Real ones do the same with thousands of doors at the same time.', hints: ['Outer loop over ips, inner loop over ports, try inside. For a closed port: pass. For a timeout: break.', '`found.append((ip, port, banner))`: note the double brackets.'] },
      { title: 'Know the weak ones', text: 'Write `findings(rows)`: rows come from your scanner. Return the list of texts `"ip:port product version"` for each banner that is OLDER than the smallest safe version in `SAFE`. Compare versions as numbers: 9.10 is newer than 9.2!', learn: 'Turn "9.2p1" into a tuple of numbers: `re.findall(r"\\d+", text)` gives `["9", "2", "1"]`. Tuples of ints compare the right way: `(9, 2) < (9, 10)` is True. Compare only as many parts as SAFE has.',
        start: 'import re\n\nSAFE = {"OpenSSH": (9, 2), "vsFTPd": (3, 0), "nginx": (1, 22)}\n\ndef findings(rows):\n    result = []\n    for ip, port, banner in rows:\n        m = re.search(r"(OpenSSH|vsFTPd|nginx)[_/ ]([\\d.p]+)", banner)\n    return result\n\nrows = [("10.20.0.45", 21, "220 vsFTPd 2.3.4"), ("10.20.0.25", 80, "HTTP nginx/1.22")]\nprint(findings(rows))\n', tests: R`f = need("findings")
rows = [("a", 21, "220 vsFTPd 2.3.4"), ("b", 80, "HTTP nginx/1.22"), ("c", 22, "SSH-2.0-OpenSSH_7.4"), ("d", 22, "SSH-2.0-OpenSSH_9.10p2"), ("e", 445, ""), ("f", 22, "SSH-2.0-OpenSSH_10.0"), ("g", 80, "HTTP nginx/1.9.4")]
got = f(rows)
check(got == ["a:21 vsFTPd 2.3.4", "c:22 OpenSSH 7.4", "g:80 nginx 1.9.4"], f"Expected the three old ones a, c and g. Got: {got}. Versions 9.10, 10.0 and 1.22 are safe.")`,
        solution: 'import re\n\nSAFE = {"OpenSSH": (9, 2), "vsFTPd": (3, 0), "nginx": (1, 22)}\n\ndef findings(rows):\n    result = []\n    for ip, port, banner in rows:\n        m = re.search(r"(OpenSSH|vsFTPd|nginx)[_/ ]([\\d.p]+)", banner)\n        if not m:\n            continue\n        name, text = m.groups()\n        version = tuple(int(x) for x in re.findall(r"\\d+", text))\n        if version[:2] < SAFE[name]:\n            result.append(f"{ip}:{port} {name} {text}")\n    return result\n\nrows = [("10.20.0.45", 21, "220 vsFTPd 2.3.4"), ("10.20.0.25", 80, "HTTP nginx/1.22")]\nprint(findings(rows))\n', why: 'You built the heart of a [[vulnerability-scanner|vulnerability scanner]]. Comparing versions as text is a classic bug, also in expensive products: "9.10" < "9.2" as text.', hints: ['If m is None, continue. Then build the tuple of ints and compare version[:2] with SAFE[name].', '`tuple(int(x) for x in re.findall(r"\\d+", text))`'] },
      { title: 'Audit passwords', text: 'shadow.txt has lines `user:salt:hash`, where hash is the SHA-256 of salt + password. Print `user password` for every account whose password is in words.txt, in the order of shadow.txt.', learn: '`import hashlib`, then `hashlib.sha256((salt + word).encode()).hexdigest()`. Because each user has another [[salt]], you must hash every word again for every user.', award: 'CQ{salt_makes_work}',
        files: { 'shadow.txt': '@SHADOW@', 'words.txt': '123456\npassword\nqwerty\ndragon\nsunshine\nletmein\nHalcyon2026\nfootball\n' }, start: 'import hashlib\n\nwith open("words.txt") as f:\n    words = f.read().split()\n\nwith open("shadow.txt") as f:\n    for line in f:\n        user, salt, digest = line.strip().split(":")\n        # try every word\n', tests: R`import hashlib
h = lambda s, w: hashlib.sha256((s + w).encode()).hexdigest()
check(out.strip().split("\n") == ["j.okafor sunshine", "d.haddad Halcyon2026", "k.ito sunshine"], f"Expected three lines: j.okafor sunshine, d.haddad Halcyon2026, k.ito sunshine. Got: {out.strip()[:200]!r}")
other = rerun({"words.txt": "apple\npear\n", "shadow.txt": f"x:11:{h('11','pear')}\ny:22:{h('22','plum')}\n"})
check(other.strip() == "x pear", "With other files the result is wrong.")`,
        solution: 'import hashlib\n\nwith open("words.txt") as f:\n    words = f.read().split()\n\nwith open("shadow.txt") as f:\n    for line in f:\n        user, salt, digest = line.strip().split(":")\n        for word in words:\n            if hashlib.sha256((salt + word).encode()).hexdigest() == digest:\n                print(user, word)\n                break\n', why: 'j.okafor and k.ito have the same password, but because of the salt their hashes look different: you had to do the work twice. Real systems also use slow functions like bcrypt or Argon2, so that each single guess costs time.', hints: ['A second loop over words inside the first. Compare the hexdigest with digest.', '`hashlib.sha256((salt + word).encode()).hexdigest()`'] }
    ] }],
    real: { guide: 'wsl', text: 'Real Python can scan your own machine: replace simnet by the module `socket`. `s = socket.socket(); s.settimeout(1); s.connect_ex(("127.0.0.1", 22))` returns 0 for an open port. Use only 127.0.0.1, your own computer.' },
    debrief: { defended: ['You can now check a network and a password file with tools you fully understand.'], learned: ['Errors carry information: refused is not the same as no answer.', 'Compare versions as numbers, never as text.', 'A salt makes every account a separate problem for the attacker.', 'A tool you wrote yourself has no secrets from you.'] }
  });
  const crypto = CQ.sha256, sh = [['j.okafor', 'a1f3', 'sunshine'], ['s.ng', '77c0', 'violet-tractor-harbor-moon'], ['d.haddad', '09be', 'Halcyon2026'], ['k.ito', 'e5d2', 'sunshine']].map(x => x[0] + ':' + x[1] + ':' + crypto(x[1] + x[2])).join('\n') + '\n';
  CQ.missions['w4-m3'].steps[0].tasks[3].files['shadow.txt'] = sh;
})();
