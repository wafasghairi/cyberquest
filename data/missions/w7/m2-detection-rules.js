/* World 7, Mission 2: Write Detection Rules */
(() => {
  const R = String.raw;
  const EV = R`"""Events as the SIEM delivers them: a list of dictionaries."""
EVENTS = [
    {"t": 100, "user": "ann", "src": "10.20.0.5", "action": "login_fail"},
    {"t": 101, "user": "ann", "src": "10.20.0.5", "action": "login_ok"},
    {"t": 200, "user": "root", "src": "203.0.113.9", "action": "login_fail"},
    {"t": 201, "user": "admin", "src": "203.0.113.9", "action": "login_fail"},
    {"t": 202, "user": "test", "src": "203.0.113.9", "action": "login_fail"},
    {"t": 203, "user": "tom", "src": "203.0.113.9", "action": "login_fail"},
    {"t": 204, "user": "bo", "src": "203.0.113.9", "action": "login_fail"},
    {"t": 205, "user": "cy", "src": "203.0.113.9", "action": "login_fail"},
    {"t": 300, "user": "bo", "src": "10.20.0.7", "action": "process", "cmd": "powershell -enc SQBFAFgA"},
    {"t": 400, "user": "cy", "src": "10.20.0.8", "action": "group_add", "group": "Domain Admins", "target": "helper9"},
]
`;
  CQ.addMission({
    id: 'w7-m2', world: 7, code: 'M2', level: 'Medium code', title: 'Write Detection Rules', xp: 360, minutes: 55,
    briefing: { from: 'Ops Lead Sam', lines: [
      'Searching by hand finds what you look for. [[detection-rule|Detection rules]] find what you did not think of today, every minute.',
      'You will write three rules in Python, each for a real attacker technique, and give each the right name from [[mitre-attack|MITRE ATT&CK]].',
      'A good rule catches the attack and stays quiet the rest of the time. Both are tested.',
      'Events are a [[simulation]]. Detection engineering is a real and well paid job.'
    ] },
    steps: [
      { type: 'sort', title: 'Name the technique', prompt: 'MITRE ATT&CK is a free public list of attacker techniques, used by almost every SOC. Match each behaviour to its tactic: the goal of the attacker at that moment.', bins: [{ id: 'ia', label: 'Initial access: get in' }, { id: 'ca', label: 'Credential access: steal logins' }, { id: 'pe', label: 'Privilege escalation: more rights' }, { id: 'pr', label: 'Persistence: stay' }, { id: 'ex', label: 'Exfiltration: take data out' }], items: [
        { text: 'A phishing mail with a malicious attachment', bin: 'ia', why: 'The first step into the company.' }, { text: 'Password spraying against all accounts', bin: 'ca', why: 'Trying to get working credentials.' }, { text: 'Kerberoasting a service account', bin: 'ca', why: 'Stealing a password offline.' }, { text: 'Abusing a sudo rule to become root', bin: 'pe', why: 'From a normal user to the top.' }, { text: 'Adding an SSH key or a cron job', bin: 'pr', why: 'A way back in after a restart or a password change.' }, { text: 'Uploading 700 MB to an outside address', bin: 'ex', why: 'Taking the data out.' }
      ], hints: ['Ask what the attacker wants at this step.', 'Getting in, getting logins, getting more rights, staying, leaving with data.'] },
      { type: 'code', lang: 'python', title: 'Rules that run', intro: 'events.py holds a few events. Your rules get a list of such dictionaries and return alerts.', files: { 'events.py': EV }, tasks: [
        { title: 'Password spraying', text: 'Write `spraying(events)`: return a sorted list of source addresses that had failed logins for 5 or more DIFFERENT users. (ATT&CK T1110.003)', learn: 'Count users per source, not failures: `users = {}` then `users.setdefault(src, set()).add(user)`. A set ignores repeated names. Only `login_fail` events count.',
          start: 'def spraying(events):\n    return []\n', tests: R`from events import EVENTS
f = need("spraying")
check(f(EVENTS) == ["203.0.113.9"], f"In events.py the answer is ['203.0.113.9'], got {f(EVENTS)}.")
one = [{"user": "ann", "src": "1.1.1.1", "action": "login_fail"}] * 50
check(f(one) == [], "50 failures for ONE user are not spraying, they are brute force on one account.")
four = [{"user": u, "src": "2.2.2.2", "action": "login_fail"} for u in "abcd"]
check(f(four) == [], "Four different users are below the limit of 5.")
ok = [{"user": u, "src": "3.3.3.3", "action": "login_ok"} for u in "abcdefg"]
check(f(ok) == [], "Successful logins do not count.")`,
          solution: 'def spraying(events):\n    users = {}\n    for e in events:\n        if e["action"] == "login_fail":\n            users.setdefault(e["src"], set()).add(e["user"])\n    return sorted(src for src, names in users.items() if len(names) >= 5)\n', why: 'This rule would have caught the attack on DC01 in World 5 at 09:11, before the attacker got in.', hints: ['A dictionary of sets, then keep sources whose set has 5 or more names.', '`sorted(src for src, names in users.items() if len(names) >= 5)`'] },
        { title: 'Hidden commands', text: 'Write `encoded_powershell(events)`: return the events of action process whose cmd starts PowerShell with an encoded command. Attackers hide their commands like this. Match "powershell" and an option that starts with "-e" (like -e, -enc, -encodedcommand), in any case. (T1059.001)', learn: 'Use a regular expression: `re.search(r"powershell.*\\s-e(nc(odedcommand)?)?\\s", cmd, re.I)`. Add a space after the command before testing, so that the last option also has a space after it.',
          start: 'import re\n\ndef encoded_powershell(events):\n    return []\n', tests: R`from events import EVENTS
f = need("encoded_powershell")
check(len(f(EVENTS)) == 1, "There is one such event in events.py.")
mk = lambda c: {"action": "process", "cmd": c}
for c in ("PowerShell.exe -NoP -EncodedCommand SQBFAFgA", "powershell -e aGk=", "POWERSHELL -ENC x"):
    check(len(f([mk(c)])) == 1, f"Missed: {c}")
for c in ("powershell -ExecutionPolicy Bypass -File update.ps1", "notepad -enc file", "powershell Get-Date"):
    check(len(f([mk(c)])) == 0, f"False alarm on: {c}")
check(f([{"action": "login_ok", "cmd": "powershell -enc x"}]) == [], "Only process events count.")`,
          solution: 'import re\n\nPATTERN = re.compile(r"powershell.*\\s-e(nc(odedcommand)?)?\\s", re.I)\n\ndef encoded_powershell(events):\n    return [e for e in events if e["action"] == "process" and PATTERN.search(e.get("cmd", "") + " ")]\n', why: 'Admins rarely need encoded commands; attackers love them. Note the false alarm test: "-ExecutionPolicy" starts with -e too, and your rule had to ignore it.', hints: ['Filter process events, then test the cmd with re.search and re.I.', 'Add " " to the cmd before testing so that "-enc" at the end still has a space after it.'] },
        { title: 'Power grab', text: 'Write `admin_added(events)`: return one alert text per event of action group_add where group is "Domain Admins", "Administrators" or "Enterprise Admins" (any case): `CRITICAL <user> added <target> to <group>`. (T1098)', learn: 'Keep the names in a set of small letters and compare `e["group"].lower()`. Changes to the most powerful groups should always wake somebody up.', award: 'CQ{rules_that_never_sleep}',
          start: 'def admin_added(events):\n    return []\n', tests: R`from events import EVENTS
f = need("admin_added")
check(f(EVENTS) == ["CRITICAL cy added helper9 to Domain Admins"], f"Got {f(EVENTS)}")
check(f([{"action": "group_add", "user": "a", "target": "b", "group": "administrators"}]) == ["CRITICAL a added b to administrators"], "Small letters must match too, and the group name is printed as it was.")
check(f([{"action": "group_add", "user": "a", "target": "b", "group": "Printer Users"}]) == [], "Normal groups are no alarm.")`,
          solution: 'POWER = {"domain admins", "administrators", "enterprise admins"}\n\ndef admin_added(events):\n    return [f"CRITICAL {e[\'user\']} added {e[\'target\']} to {e[\'group\']}" for e in events if e["action"] == "group_add" and e["group"].lower() in POWER]\n', why: 'In World 5 the attacker put helpdesk2 into Domain Admins at 13:52. With this rule, someone would have known at 13:52.', hints: ['Filter group_add events with the group in the set, then build the text.', '`e["group"].lower() in POWER`'] }
      ] }
    ],
    real: { guide: 'safe', text: 'Look at attack.mitre.org: every technique has examples and ideas for detection. Sigma (github.com/SigmaHQ/sigma) is a free, shared format for detection rules: read a few rules for PowerShell and compare them with yours.' },
    debrief: { defended: ['Three rules now watch for spraying, hidden PowerShell and new admins, every minute.'], learned: ['A rule must catch the attack and stay quiet otherwise: test both.', 'Count the right thing: users per source, not failures.', 'MITRE ATT&CK gives every behaviour a shared name and number.', 'Detection is a craft: write, test, tune, repeat.'] }
  });
})();
