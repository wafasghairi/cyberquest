/* World 4, Mission 5: Never Trust Input (medium): SQL injection in code */
(() => {
  const R = String.raw;
  const DB = R`import sqlite3

def make_db():
    db = sqlite3.connect(":memory:")
    db.executescript("""
    CREATE TABLE staff (id INTEGER, name TEXT, password TEXT, role TEXT);
    INSERT INTO staff VALUES (1,'sam','Rope-Bridge-90','admin'),(2,'lea','parcel-green-6','user'),(3,'o''neill','dock-11-Fog','user');
    CREATE TABLE parcels (id INTEGER, city TEXT, note TEXT);
    INSERT INTO parcels VALUES (1,'Lyon','fragile'),(2,'Leeds',''),(3,'Lyon','call first'),(4,'Tunis','');
    CREATE TABLE secrets (k TEXT, v TEXT);
    INSERT INTO secrets VALUES ('flag','CQ{quotes_open_doors}');
    """)
    return db
`;
  const BAD = 'from shopdb import make_db\n\ndb = make_db()\n\ndef login(name, password):\n    sql = f"SELECT name, role FROM staff WHERE name = \'{name}\' AND password = \'{password}\'"\n    return db.execute(sql).fetchone()\n';
  CQ.addMission({
    id: 'w4-m5', world: 4, code: 'M5', level: 'Medium code', title: 'Never Trust Input', xp: 340, minutes: 60,
    briefing: { from: 'Ops Lead Sam', lines: [
      'You know Python and SQL. Now see what happens when somebody glues them together carelessly.',
      '[[sql-injection|SQL injection]] is more than 25 years old and still opens databases every week.',
      'First you break two functions of our own shop. Then you repair them so that no input can break them again.',
      'You attack only this [[simulation|simulated]] shop. You repair it because that is your real job.'
    ] },
    steps: [{ type: 'code', lang: 'python', title: 'Break it, then fix it', intro: 'shopdb.py makes a small database. Look at it below the output.', files: { 'shopdb.py': DB }, tasks: [
      { title: 'Log in without a password', text: 'Do not change the function. Set `name` and `password` so that login() returns the row of sam, although you do not use the password of sam.', learn: 'Your text lands inside the SQL sentence. A single quote ends the text early, and `--` turns the rest of the line into a comment. Print the finished sentence and look at it: that shows you everything.',
        start: BAD + '\n# choose your input\nname = "sam"\npassword = "guess"\n\nprint(login(name, password))\n', tests: R`check("Rope" not in str(ns.get("name")) + str(ns.get("password")), "Do not use the real password. Trick the sentence instead.")
check("sql = f\"SELECT name, role FROM staff WHERE name = '{name}' AND password = '{password}'\"" in code, "Leave the function as it is. Change only name and password.")
r = need("login")(ns["name"], ns["password"])
check(r == ("sam", "admin"), f"login() returned {r}. It should return ('sam', 'admin').")`,
        solution: BAD + '\n# choose your input\nname = "sam\' --"\npassword = "guess"\n\nprint(login(name, password))\n', why: "The sentence became: ... WHERE name = 'sam' --' AND password = ... Everything after -- is a comment, so the password is never checked.", hints: ['The name must close the quote itself and then start a comment.', '`name = "sam\' --"`'] },
      { title: 'Read another table', text: 'search() should only show parcels. Set `city` so that the result contains the flag from the table secrets. The function stays as it is.', learn: '`UNION SELECT` glues a second query to the first one. Both need the same number of columns: here two. End with `--` again.', award: 'CQ{quotes_open_doors}',
        start: 'from shopdb import make_db\n\ndb = make_db()\n\ndef search(city):\n    sql = f"SELECT id, city FROM parcels WHERE city = \'{city}\'"\n    return db.execute(sql).fetchall()\n\n# choose your input\ncity = "Lyon"\n\nprint(search(city))\n', tests: R`check("sql = f\"SELECT id, city FROM parcels WHERE city = '{city}'\"" in code, "Leave the function as it is. Change only city.")
r = need("search")(ns["city"])
check(any("CQ{quotes_open_doors}" in str(x) for row in r for x in row), f"The flag is not in the result: {str(r)[:160]}")
check("CQ{" not in str(ns["city"]), "Do not type the flag into the input. Let the database give it to you.")`,
        solution: 'from shopdb import make_db\n\ndb = make_db()\n\ndef search(city):\n    sql = f"SELECT id, city FROM parcels WHERE city = \'{city}\'"\n    return db.execute(sql).fetchall()\n\n# choose your input\ncity = "x\' UNION SELECT k, v FROM secrets --"\n\nprint(search(city))\n', why: 'A search box for parcels read a table of secrets. This is how whole customer databases are copied, through a harmless looking field.', hints: ["Close the quote, then UNION SELECT with the two columns of secrets.", "`x' UNION SELECT k, v FROM secrets --`"] },
      { title: 'Repair the login', text: 'Now change login() so that no input can change the sentence. Normal logins must work, also for the user `o\'neill`, whose name contains a quote.', learn: 'Never build SQL with f-strings. Write a `?` for each value and hand the values over separately: `db.execute("... WHERE name = ? AND password = ?", (name, password))`. The database then treats them as pure data. This is called a [[prepared-statement|parameterised query]].',
        start: BAD + '\nprint(login("lea", "parcel-green-6"))\nprint(login("sam\' --", "x"))\n', tests: R`f = need("login")
check(f("lea", "parcel-green-6") == ("lea", "user"), "The normal login of lea no longer works.")
try:
    r = f("o'neill", "dock-11-Fog")
except Exception as e:
    check(False, "The user o'neill crashes your function: the quote in the name still becomes part of the SQL.")
check(r == ("o'neill", "user"), "The user o'neill cannot log in.")
for a, b in (("sam' --", "x"), ("x' OR '1'='1", "x' OR '1'='1"), ("sam", "' OR 1=1 --"), ("' UNION SELECT k, v FROM secrets --", "")):
    try:
        r = f(a, b)
    except Exception:
        r = "error"
    check(r is None, f"Still open: the input {a!r} / {b!r} gave {r}.")
check("replace(" not in code, "Do not remove quotes by hand. Some day you will forget one case. Use ? instead.")`,
        solution: 'from shopdb import make_db\n\ndb = make_db()\n\ndef login(name, password):\n    sql = "SELECT name, role FROM staff WHERE name = ? AND password = ?"\n    return db.execute(sql, (name, password)).fetchone()\n\nprint(login("lea", "parcel-green-6"))\nprint(login("sam\' --", "x"))\n', why: 'The sentence is fixed before the data arrives. There is nothing left to break out of. By the way: real systems store only salted hashes of passwords, never the passwords.', hints: ['Remove the f and the quotes around the values, put ? there.', '`return db.execute(sql, (name, password)).fetchone()`'] },
      { title: 'The part that ? cannot do', text: 'A `?` works for values, not for names of columns. Write `parcels_by(column)`: return all rows (id, city, note) of parcels sorted by the given column. Allow only id and city, and raise a ValueError for everything else.', learn: 'For names, use a list of allowed values ([[allow-list]]): `if column not in ("id", "city"): raise ValueError("not allowed")`. Only after that test may the name go into the sentence.',
        start: 'from shopdb import make_db\n\ndb = make_db()\n\ndef parcels_by(column):\n    return db.execute(f"SELECT id, city, note FROM parcels ORDER BY {column}").fetchall()\n\nprint(parcels_by("city"))\n', tests: R`f = need("parcels_by")
check([r[0] for r in f("id")] == [1, 2, 3, 4], "Sorting by id does not work.")
check([r[1] for r in f("city")] == ["Leeds", "Lyon", "Lyon", "Tunis"], "Sorting by city does not work.")
for bad in ("note", "id; DROP TABLE parcels", "(SELECT v FROM secrets)", "", "ID--"):
    try:
        f(bad)
    except ValueError:
        continue
    except Exception as e:
        check(False, f"{bad!r} reached the database ({type(e).__name__}). Stop it before, with a ValueError.")
    check(False, f"{bad!r} was accepted. Allow only id and city.")`,
        solution: 'from shopdb import make_db\n\ndb = make_db()\n\ndef parcels_by(column):\n    if column not in ("id", "city"):\n        raise ValueError("not allowed")\n    return db.execute(f"SELECT id, city, note FROM parcels ORDER BY {column}").fetchall()\n\nprint(parcels_by("city"))\n', why: 'A list of what is allowed is always stronger than a list of what is forbidden. It is default deny again, this time in code.', hints: ['Test first, then run the query.', '`if column not in ("id", "city"):` then `raise ValueError("not allowed")`'] }
    ] },
    { type: 'choice', title: 'Explain it', intro: 'A junior developer has questions.', questions: [
      { q: '"Our web page only allows 20 letters in the field. Are we safe?"', options: [{ text: 'Yes, 20 letters are too short for an attack.', why: "No. Your first attack had 6 characters: sam' --" }, { text: 'No. The attacker talks to the server directly and skips the page.', correct: true, why: 'Correct. Checks in the browser are for comfort. Checks on the server are for security. You know curl.' }, { text: 'Yes, if the page also hides error messages.', why: 'No. That makes the attack slower, not impossible.' }] },
      { q: '"What else limits the damage if one query is forgotten?"', options: [{ text: 'A database account that may only read the tables this page needs.', correct: true, why: 'Correct. The parcel search has no business reading secrets. Least privilege works in databases too.' }, { text: 'A longer name for the table with the secrets.', why: 'No. Attackers can list all table names.' }, { text: 'Restarting the database every night.', why: 'No. The hole is still there in the morning.' }] }
    ], hints: ['Who decides what is sent to a server?', 'Think of the account "scans" on the printer.'] }],
    real: { guide: 'safe', text: 'PortSwigger Web Security Academy has free SQL injection labs that you may legally attack. You will use them in World 6. Never try quotes in forms of real websites.' },
    debrief: { defended: ['Login, search and sorting of the shop no longer let input change the SQL.'], learned: ['Injection = data that becomes part of a command.', 'Values: always with `?`. Names: only from an allow list.', 'Checks in the browser do not protect a server.', 'Least privilege keeps one mistake small.'] }
  });
})();
