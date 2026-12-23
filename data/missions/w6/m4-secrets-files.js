/* World 6, Mission 4: Passwords, Sessions, Files */
(() => {
  const R = String.raw;
  CQ.addMission({
    id: 'w6-m4', world: 6, code: 'M4', level: 'Medium code', title: 'Passwords, Sessions, Files', xp: 380, minutes: 60,
    briefing: { from: 'Ops Lead Sam', lines: [
      'Three parts of every website are attacked again and again: the login, the session, and the upload of files.',
      'You know the theory from the Password Lab and from World 5. Now you write the production code.',
      'Drivers upload photos, customers log in, and robots try to guess passwords all night.',
      'Think of each case: normal, strange, hostile. The tests will do that too.'
    ] },
    steps: [{ type: 'code', lang: 'python', title: 'Three classic doors', intro: 'Only the standard library of Python, nothing to install.', tasks: [
      { title: 'Store a password', text: 'Write `make(password)` that returns a text `salt$hash` (both in hex), and `check_pw(password, stored)` that returns True or False. Use PBKDF2 with SHA-256, a random [[salt]] of 16 bytes and at least 100000 rounds.', learn: 'Slow on purpose: `hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 100000)`. The salt comes from `secrets.token_bytes(16)`. `.hex()` makes text, `bytes.fromhex()` goes back. Compare with `hmac.compare_digest`. For real projects, prefer a library with Argon2 or more rounds.',
        start: 'import hashlib, hmac, secrets\n\ndef make(password):\n    return password\n\ndef check_pw(password, stored):\n    return password == stored\n', tests: R`import re
m, c = need("make"), need("check_pw")
a, b = m("violet-tractor"), m("violet-tractor")
check("violet" not in a, "The password itself is visible in the stored text.")
check(re.fullmatch(r"[0-9a-f]{32}\$[0-9a-f]{64}", a), f"The format should be 32 hex digits, $, 64 hex digits. You have {a[:50]!r}.")
check(a != b, "The same password gives the same text twice. Take a new random salt each time.")
check(c("violet-tractor", a) is True and c("violet-tractor", b) is True, "The right password was refused.")
check(c("violet-tracto", a) is False, "A wrong password was accepted.")
check(int(max(re.findall(r"\d+", code.replace("_", "")), key=int)) >= 100000, "Use at least 100000 rounds.")
check("compare_digest" in code, "Compare with hmac.compare_digest.")`,
        solution: 'import hashlib, hmac, secrets\n\ndef slow(password, salt):\n    return hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 100000)\n\ndef make(password):\n    salt = secrets.token_bytes(16)\n    return salt.hex() + "$" + slow(password, salt).hex()\n\ndef check_pw(password, stored):\n    salt, digest = stored.split("$")\n    return hmac.compare_digest(slow(password, bytes.fromhex(salt)).hex(), digest)\n', why: 'If this database leaks one day, each guess costs time, for each user separately. That gives you the days you need to react.', hints: ['A helper that calculates the slow hash is useful in both functions.', '`salt, digest = stored.split("$")` then `bytes.fromhex(salt)`'] },
      { title: 'Slow down the guessers', text: 'Write a class `Limiter` with `allowed(account, now)` and `failed(account, now)`. After 5 failed logins within 300 seconds, allowed() returns False, until fewer than 5 failures are younger than 300 seconds. now is a number in seconds.', learn: 'Keep a list of times for each account: `self.times = {}`. When asked, count only those with `now - t < 300`. This is called [[rate-limit|rate limiting]] with a sliding window.',
        start: 'class Limiter:\n    def __init__(self):\n        self.times = {}\n\n    def failed(self, account, now):\n        pass\n\n    def allowed(self, account, now):\n        return True\n', tests: R`L = need("Limiter")
x = L()
check(x.allowed("ann", 0) is True, "A new account must be allowed.")
for t in range(4): x.failed("ann", t)
check(x.allowed("ann", 5) is True, "Four failures are still allowed.")
x.failed("ann", 6)
check(x.allowed("ann", 7) is False, "After five failures the login must be blocked.")
check(x.allowed("bo", 7) is True, "Other accounts must not be affected.")
check(x.allowed("ann", 299) is False, "At second 299 all five failures are younger than 300 seconds.")
check(x.allowed("ann", 300) is True, "At second 300 the first failure is old enough. Only four count.")`,
        solution: 'class Limiter:\n    def __init__(self):\n        self.times = {}\n\n    def failed(self, account, now):\n        self.times.setdefault(account, []).append(now)\n\n    def allowed(self, account, now):\n        recent = [t for t in self.times.get(account, []) if now - t < 300]\n        return len(recent) < 5\n', why: 'From millions of guesses per day to a few hundred. Real systems also count per address, because of password spraying, and never lock for good: otherwise attackers could lock out your customers.', hints: ['setdefault(account, []).append(now) stores the time.', '`recent = [t for t in self.times.get(account, []) if now - t < 300]`'] },
      { title: 'Accept a photo', text: 'Write `accept(name, data)` for uploads. Allow only .jpg, .jpeg and .png (any case), at most 5,000,000 bytes, and the content must begin with the signature of the right type. Return a NEW random file name such as `9f2c...e1.png` (32 hex digits plus the ending in small letters), otherwise None.', learn: 'Never use the name from outside for saving. The ending is only a claim; the first bytes tell more: JPEG begins with `b"\\xff\\xd8\\xff"`, PNG with `b"\\x89PNG\\r\\n\\x1a\\n"`. `secrets.token_hex(16)` gives 32 random hex digits.', award: 'CQ{new_name_known_type}',
        start: 'import secrets\n\ndef accept(name, data):\n    return name\n', tests: R`import re
f = need("accept")
J, P = b"\xff\xd8\xff\xe0" + b"x" * 50, b"\x89PNG\r\n\x1a\n" + b"x" * 50
a = f("Front Door.JPG", J)
check(a and re.fullmatch(r"[0-9a-f]{32}\.jpg", a), f"A normal photo should get a name like 32 hex digits + .jpg, got {a!r}.")
check(f("x.png", P) and f("x.png", P).endswith(".png"), "A PNG was refused.")
check(f("x.jpeg", J) and f("x.jpeg", J).endswith(".jpeg"), "A .jpeg was refused.")
check(f("x.jpg", J) != f("x.jpg", J), "Two uploads must not get the same name.")
for n, d, w in (("x.png", J, "the content is a JPEG, but the name says PNG"), ("x.jpg", b"hello", "the content is not a photo"), ("x.txt", J, "the ending .txt is not allowed"), ("photo.jpg.txt", J, "the LAST ending counts"), ("jpg", J, "there is no ending"), ("x.jpg", b"", "the file is empty"), ("x.jpg", J + b"0" * 5_000_000, "the file is too big")):
    check(f(n, d) is None, f"Accepted, although {w}.")`,
        solution: 'import secrets\n\nJPEG, PNG = b"\\xff\\xd8\\xff", b"\\x89PNG\\r\\n\\x1a\\n"\nTYPES = {"jpg": JPEG, "jpeg": JPEG, "png": PNG}\n\ndef accept(name, data):\n    _, dot, ending = name.rpartition(".")\n    ending = ending.lower()\n    if not dot or ending not in TYPES or len(data) > 5_000_000:\n        return None\n    if not data.startswith(TYPES[ending]):\n        return None\n    return secrets.token_hex(16) + "." + ending\n', why: 'New name, known type, limited size. Two more rules for the server: keep uploads outside the folder of the program, and never let the server run anything from there.', hints: ['A dictionary: ending -> signature. Test ending, size and beginning, in this order.', '`_, dot, ending = name.rpartition(".")`'] }
    ] }],
    real: { guide: 'wsl', text: 'The OWASP Cheat Sheets are the best free reference for builders. Read "Password Storage" and "File Upload" and compare them with your code: which extra rules do you find?' },
    debrief: { defended: ['Passwords survive a leak, robots are slowed down, and only real photos get in.'], learned: ['Slow, salted password hashing.', 'Rate limiting with a sliding window.', 'Uploads: new name, allow list, signature, size.', 'Test the normal, the strange and the hostile case.'] }
  });
})();
