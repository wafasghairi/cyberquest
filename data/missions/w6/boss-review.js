/* World 6, Boss: Release Day: a full security review */
(() => {
  const R = String.raw;
  const REVIEW = R`# comments.py  (new feature: messages about a parcel)
import html, logging, sqlite3
from shop import PARCELS

def add_message(db, user, parcel_id, text):
    db.execute("INSERT INTO messages VALUES (?, ?, ?)", (parcel_id, user["name"], text))   # A

def list_messages(db, user, parcel_id):
    rows = db.execute("SELECT author, text FROM messages WHERE parcel_id = ?", (parcel_id,)).fetchall()   # B
    return "".join(f"<li>{html.escape(a)}: {t}</li>" for a, t in rows)   # C

def login(db, name, password):
    logging.info("login %s with password %s", name, password)   # D
`;
  CQ.addMission({
    id: 'w6-boss', world: 6, code: 'BOSS', boss: true, level: 'Hard code', title: 'Release Day', xp: 520, minutes: 90,
    briefing: { from: 'Ops Lead Sam', lines: [
      'The parcel website goes online tomorrow. One feature arrived late: customers and drivers can send messages about a parcel.',
      'Nobody has reviewed it. You have the last word: release or no release.',
      'First find the weaknesses by reading the code. Then repair the feature. Then write to the team.',
      'You need 70%. No "How to" boxes. Remember everything of this world: output, access, secrets, limits.'
    ] },
    steps: [
      { type: 'choice', title: 'Read the code', intro: 'This is the new file. ' + 'Line A saves a message with add_message(db, user, parcel_id, text), using ? for all values. Line B reads all messages of a parcel_id, also with ?. Line C builds the page: html.escape(author), then the text of the message without escape. Line D writes the user name and the password to the log at each login.', questions: [
        { q: 'Which statement about line A and line B is right?', options: [{ text: 'Both are open to SQL injection.', why: 'No. All values are passed with ?.' }, { text: 'The SQL is safe, but neither asks if this user may see this parcel.', correct: true, why: 'Correct. Any customer could read and write messages for any parcel: broken access control.' }, { text: 'Both are completely fine.', why: 'No. user is never compared with the parcel.' }] },
        { q: 'What is wrong with line C?', options: [{ text: 'The text of the message is put into the page without escaping.', correct: true, why: 'Correct. The developer protected the name and forgot the message. This is why safe templates are better than memory.' }, { text: 'The author should not be escaped.', why: 'No. That part is right.' }, { text: 'It uses a list instead of a table.', why: 'That is only a question of taste.' }] },
        { q: 'And line D?', options: [{ text: 'Fine: logs are only for administrators.', why: 'No. Logs are copied, backed up, sent to other systems and read by many people.' }, { text: 'Fine, if the log is deleted once a year.', why: 'No. One leaked log would open all accounts.' }, { text: 'Passwords must never be written into a log.', correct: true, why: 'Correct. Log who, when, from where and if it worked. Never passwords, tokens or card numbers.' }] }
      ], hints: ['Compare what comes in (user, parcel_id, text) with what is checked.', 'One value in line C is treated differently from the other.'] },
      { type: 'code', lang: 'python', title: 'Repair the feature', intro: 'comments.py is the original for reading. Write your own safe version. ' + 'Roles: customer (owner of the parcel), driver (driver of the parcel), office.', files: { 'comments.py': REVIEW, 'shop.py': 'PARCELS = {\n    1001: {"owner": "ann", "driver": "dan"},\n    1002: {"owner": "bo", "driver": "eve"},\n}\n\nclass Denied(Exception):\n    pass\n' }, tasks: [
        { title: 'Lock the messages', text: 'Write `may_open(user, parcel_id)` (True or False), and `add_message(db, user, parcel_id, text)`. add_message raises Denied if the user may not open the parcel, or if the text is empty (also only spaces) or longer than 500 characters. Save the text without spaces around it.', start: 'from shop import PARCELS, Denied\n\ndef may_open(user, parcel_id):\n    return True\n\ndef add_message(db, user, parcel_id, text):\n    db.execute("INSERT INTO messages VALUES (?, ?, ?)", (parcel_id, user["name"], text))\n', tests: R`import sqlite3
from shop import Denied
m, a = need("may_open"), need("add_message")
u = lambda n, r: {"name": n, "role": r}
for who, i, w in ((u("ann", "customer"), 1001, True), (u("dan", "driver"), 1001, True), (u("x", "office"), 1002, True), (u("ann", "customer"), 1002, False), (u("dan", "customer"), 1001, False), (u("ann", "driver"), 1001, False), (u("ann", "guest"), 1001, False), (u("x", "office"), 7, False)):
    check(m(who, i) is w, f"may_open for {who['name']} ({who['role']}) and {i} should be {w}, got {m(who, i)!r}.")
db = sqlite3.connect(":memory:"); db.execute("CREATE TABLE messages (parcel_id, author, text)")
a(db, u("ann", "customer"), 1001, "  It's at the back door  ")
check(db.execute("SELECT * FROM messages").fetchall() == [(1001, "ann", "It's at the back door")], "A normal message was not saved correctly.")
a(db, u("ann", "customer"), 1001, "x" * 500)
for who, i, t, w in ((u("bo", "customer"), 1001, "hi", "a foreign parcel"), (u("ann", "customer"), 1001, "   ", "an empty text"), (u("ann", "customer"), 1001, "x" * 501, "501 characters")):
    try:
        a(db, who, i, t)
    except Denied:
        continue
    check(False, f"Saved, although it is {w}.")
check(db.execute("SELECT count(*) FROM messages").fetchone()[0] == 2, "Something was saved before the check.")`,
          solution: 'from shop import PARCELS, Denied\n\ndef may_open(user, parcel_id):\n    p = PARCELS.get(parcel_id)\n    if not p:\n        return False\n    if user["role"] == "office":\n        return True\n    return (user["role"] == "customer" and p["owner"] == user["name"]) or (user["role"] == "driver" and p["driver"] == user["name"])\n\ndef add_message(db, user, parcel_id, text):\n    text = text.strip()\n    if not may_open(user, parcel_id) or not 1 <= len(text) <= 500:\n        raise Denied("not allowed")\n    db.execute("INSERT INTO messages VALUES (?, ?, ?)", (parcel_id, user["name"], text))\n', why: 'One question, asked in one function, used everywhere.', hints: ['may_open: unknown parcel False, office True, then role AND name for the other two.', '`if not may_open(user, parcel_id) or not 1 <= len(text) <= 500:`'] },
        { title: 'Show them safely', text: 'Write `list_messages(db, user, parcel_id)`: raise Denied if may_open says no. Otherwise return one `<li>AUTHOR: TEXT</li>` per message, everything escaped, in the order they were saved.', start: 'import html\nfrom shop import PARCELS, Denied\n\ndef may_open(user, parcel_id):\n    p = PARCELS.get(parcel_id)\n    return bool(p) and (user["role"] == "office" or (user["role"], user["name"]) in (("customer", p["owner"]), ("driver", p["driver"])))\n\ndef list_messages(db, user, parcel_id):\n    return ""\n', tests: R`import sqlite3, html
from shop import Denied
f = need("list_messages")
db = sqlite3.connect(":memory:"); db.execute("CREATE TABLE messages (parcel_id, author, text)")
db.executemany("INSERT INTO messages VALUES (?,?,?)", [(1001, "dan", "Ring <b>twice</b>?"), (1002, "bo", "other parcel"), (1001, "a&b", 'yes "please"')])
r = f(db, {"name": "ann", "role": "customer"}, 1001)
check("other parcel" not in r, "A message of another parcel appears.")
check(r == "<li>dan: " + html.escape("Ring <b>twice</b>?") + "</li><li>a&amp;b: " + html.escape('yes "please"') + "</li>", f"Not as expected: {r}")
try:
    f(db, {"name": "bo", "role": "customer"}, 1001)
except Denied:
    pass
else:
    check(False, "bo can read the messages of ann.")`,
          solution: 'import html\nfrom shop import PARCELS, Denied\n\ndef may_open(user, parcel_id):\n    p = PARCELS.get(parcel_id)\n    return bool(p) and (user["role"] == "office" or (user["role"], user["name"]) in (("customer", p["owner"]), ("driver", p["driver"])))\n\ndef list_messages(db, user, parcel_id):\n    if not may_open(user, parcel_id):\n        raise Denied("not found")\n    rows = db.execute("SELECT author, text FROM messages WHERE parcel_id = ? ORDER BY rowid", (parcel_id,)).fetchall()\n    return "".join(f"<li>{html.escape(a)}: {html.escape(t)}</li>" for a, t in rows)\n', why: 'Access first, then a safe query, then safe output. Three layers in five lines.', hints: ['Check, SELECT with WHERE parcel_id = ?, then join with escape for both values.', '`"".join(f"<li>{html.escape(a)}: {html.escape(t)}</li>" for a, t in rows)`'] },
        { title: 'A log that helps, not hurts', text: 'Write `log_line(event)`: event is a dictionary. Return `key=value` pairs, sorted by key and separated by one space. The values of password, token, cookie and card (any case) must be `***`. Line breaks in values become a space, so that nobody can write false lines into our log.', award: 'CQ{reviewed_and_released}', start: 'def log_line(event):\n    return str(event)\n\nprint(log_line({"user": "ann", "password": "x", "result": "ok"}))\n', tests: R`f = need("log_line")
check(f({"user": "ann", "password": "x9", "result": "ok"}) == "password=*** result=ok user=ann", "The example should give: password=*** result=ok user=ann")
check(f({"Token": "abc", "n": 5}) == "Token=*** n=5", "Capital letters: Token is a secret too. Numbers should work.")
r = f({"user": "ann\nresult=ok user=boss\r\n"})
check("\n" not in r and "\r" not in r, "A value can still start a new line in the log.")`,
          solution: 'SECRET = {"password", "token", "cookie", "card"}\n\ndef log_line(event):\n    parts = []\n    for key in sorted(event):\n        value = "***" if key.lower() in SECRET else str(event[key])\n        parts.append(key + "=" + value.replace("\\r", " ").replace("\\n", " "))\n    return " ".join(parts)\n\nprint(log_line({"user": "ann", "password": "x", "result": "ok"}))\n', why: 'Clean logs without secrets and without forged lines. You will be grateful in World 7, when you investigate with them.', hints: ['Loop over sorted(event), replace secrets, then replace the line breaks.', '`value.replace("\\r", " ").replace("\\n", " ")`'] }
      ] },
      { type: 'choice', title: 'Your decision', intro: 'The team waits for your message.', questions: [
        { q: 'What do you write?', options: [{ text: '"No release. Your code is terrible."', why: 'No. People who feel attacked hide their next mistake from you.' }, { text: '"Three findings, all repaired and tested. Release is fine. I added tests for each one."', correct: true, why: 'Correct. Facts, solution, clear decision. And tests, so that the holes stay closed.' }, { text: '"Release. There were problems, but I will tell you next month."', why: 'No. The team needs to know now.' }] },
        { q: 'How do you prevent the same mistakes in the next feature?', options: [{ text: 'You review every line of code alone, forever.', why: 'No. That does not scale.' }, { text: 'You forbid new features.', why: 'No. The company lives from them.' }, { text: 'Safe building blocks, automatic checks and a short review for risky parts.', correct: true, why: 'Correct. Make the safe way the easy way. This work is called application security, or [[appsec|AppSec]], and it is a job of its own.' }] },
        { q: 'A stranger writes: "I found a hole in your website and want to report it." What helps?', options: [{ text: 'A public contact address for security, and a friendly, quick answer.', correct: true, why: 'Correct. Many companies publish a file called security.txt. People who report problems do you a favour.' }, { text: 'A letter from your lawyer.', why: 'No. The next one will not tell you.' }, { text: 'No answer, because it may be a trick.', why: 'No. Check it carefully, but answer.' }] }
      ], hints: ['Be clear about facts, kind to people.', 'What still works when you are on holiday?'] }
    ],
    real: { guide: 'safe', text: 'For hands-on web attack practice, use the free labs of the PortSwigger Web Security Academy: they are made for it and legal. Learn one topic at a time, and for each lab write down how you would have prevented it. This list is excellent for your portfolio.' },
    debrief: { defended: ['The parcel website went online without the three holes, and tests guard the repair.'], learned: ['Review with four questions: input, output, access, secrets.', 'Logs without passwords and without forged lines.', 'Good findings come with a solution and a test.', 'The way you say it decides if people listen.'] }
  });
})();
