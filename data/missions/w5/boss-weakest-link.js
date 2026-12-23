/* World 5, Boss: The Weakest Link (hard) */
(() => {
  const R = String.raw, xor = (t, k) => Array.from(t).map((c, i) => (c.charCodeAt(0) ^ k[i % k.length]).toString(16).padStart(2, '0')).join('');
  const key = CQ.sha256('invoice service').match(/../g).slice(0, 24).map(x => parseInt(x, 16));
  const P1 = 'INVOICE 2026-03-0001;HALCYON FREIGHT;TO:BRIGHT BIKES;SUM:0001200.00 EUR;', P2 = 'INVOICE 2026-03-0002;HALCYON FREIGHT;TO:MARLOW TEA;SUM:0000350.00 EUR;NOTE:ADMIN TOKEN CQ{one_pad_two_letters};';
  const T = (id, u, act, time) => { const b = id + '|' + u + '|' + act + '|' + time; return b + '|' + CQ.sha256('halcyon-api|' + b).slice(0, 16); };
  const tok = [T('01', 'k.ito', 'read', '0800'), T('02', 'tom', 'admin', '0815'), T('03', 'lea', 'read', '0820').replace('|read|', '|admin|'), T('04', 's.ng', 'read', '0901'), T('05', 'l.meyer', 'read', '0915').replace('l.meyer', 'boss')];
  CQ.addMission({
    id: 'w5-boss', world: 5, code: 'BOSS', boss: true, level: 'Hard code', title: 'The Weakest Link', xp: 500, minutes: 90,
    briefing: { from: 'Ops Lead Sam', lines: [
      'A supplier wants to connect to our payment system. They say: "Our interface is protected with military grade encryption."',
      'Check it before we sign. You get two encrypted invoices, a list of access tokens, and their source code.',
      'Find every weak link, prove it, and write the parts that would make it safe.',
      'You need 70%. No "How to" boxes. The supplier agreed to this test in writing. It is a [[simulation]].'
    ] },
    steps: [
      { type: 'code', lang: 'python', title: 'Test the supplier', intro: 'Read supplier.py below the output before you start.', files: { 'supplier.py': R`"""PayLink 2.0 - military grade encryption (tm)"""
import hashlib, random

def encrypt(key, text):
    # key: 24 secret bytes, the same for all invoices
    return bytes(c ^ key[i % len(key)] for i, c in enumerate(text)).hex()

def make_token(ident, user, action, time):
    body = f"{ident}|{user}|{action}|{time}"
    return body + "|" + hashlib.sha256(("halcyon-api|" + body).encode()).hexdigest()[:16]

def reset_code(minute):
    # six digits, sent by e-mail when a password is forgotten
    random.seed(minute)
    return f"{random.randrange(1000000):06d}"
`, 'invoice1.hex': xor(P1, key) + '\n', 'invoice2.hex': xor(P2, key) + '\n', 'invoice1.txt': P1, 'tokens.txt': tok.join('\n') + '\n' }, tasks: [
        { title: 'Read the second invoice', text: 'You received invoice 1 also as plain text, because you were its customer. Read invoice 2, which was not meant for you, and print it.', award: 'CQ{one_pad_two_letters}', start: 'c1 = bytes.fromhex(open("invoice1.hex").read())\nc2 = bytes.fromhex(open("invoice2.hex").read())\np1 = open("invoice1.txt", "rb").read()\n\n', tests: R`check("CQ{one_pad_two_letters}" in out, "The second invoice is not completely readable yet. How long is the key?")
import os
k = os.urandom(24)
enc = lambda t: bytes(c ^ k[i % 24] for i, c in enumerate(t)).hex()
a, b = b"A known invoice that is long enough to cover the key.", b"Another secret text which is even longer than the first one, so repeat the key!"
check(b.decode() in rerun({"invoice1.hex": enc(a), "invoice1.txt": a.decode(), "invoice2.hex": enc(b)}), "With other invoices your program does not work.")`,
          solution: 'c1 = bytes.fromhex(open("invoice1.hex").read())\nc2 = bytes.fromhex(open("invoice2.hex").read())\np1 = open("invoice1.txt", "rb").read()\n\nkey = bytes(a ^ b for a, b in zip(c1, p1))[:24]\nprint(bytes(b ^ key[i % 24] for i, b in enumerate(c2)).decode())\n', why: 'One customer can read the invoices of all others. "Military grade" was a 24 byte XOR with the same key for everybody.', hints: ['Known text XOR encrypted text gives the key. Its length is in supplier.py.', '`key = bytes(a ^ b for a, b in zip(c1, p1))[:24]`, then repeat the key over c2 with i % 24.'] },
        { title: 'Forged tokens', text: 'Write `is_valid(token)` that recalculates the check value like make_token. Then print the lines of tokens.txt that were changed by somebody.', start: 'import hashlib\n\ndef is_valid(token):\n    return True\n\nfor line in open("tokens.txt"):\n    token = line.strip()\n', tests: R`import hashlib
f = need("is_valid")
mk = lambda b: b + "|" + hashlib.sha256(("halcyon-api|" + b).encode()).hexdigest()[:16]
check(f(mk("9|x|read|1000")) is True, "A correct token was refused.")
check(f(mk("9|x|read|1000").replace("read", "admin")) is False, "A changed token was accepted.")
check(f("nonsense") is False, "A broken token must give False, not an error.")
l = [x for x in out.strip().split("\n") if x]
check(len(l) == 2 and l[0].startswith("03|lea|admin") and l[1].startswith("05|boss|read"), f"Expected the two changed tokens (03 and 05). You printed {len(l)} line(s).")`,
          solution: 'import hashlib\n\ndef is_valid(token):\n    body, _, tag = token.rpartition("|")\n    return tag == hashlib.sha256(("halcyon-api|" + body).encode()).hexdigest()[:16]\n\nfor line in open("tokens.txt"):\n    token = line.strip()\n    if not is_valid(token):\n        print(token)\n', why: 'Two people tried to give themselves more rights. The check caught them this time. But look at the "secret" in it: halcyon-api stands in the source code that every customer gets.', hints: ['Cut the last part off: token.rpartition("|") returns three parts.', '`body, _, tag = token.rpartition("|")`'] },
        { title: 'Predict the secret code', text: 'Prove that reset_code is worthless. Write `guess(window)`: it gets a list of possible minutes and returns the set of all codes that can be sent in this time. Then print how many codes an attacker must try for a window of 10 minutes.', start: 'from supplier import reset_code\n\ndef guess(window):\n    return set()\n\n', tests: R`from supplier import reset_code
f = need("guess")
w = list(range(29500000, 29500010))
check(set(f(w)) == {reset_code(m) for m in w}, "guess() should return the code of every minute in the window.")
check(out.strip().split()[-1:] == ["10"], "Print the number of codes for 10 minutes at the end.")`,
          solution: 'from supplier import reset_code\n\ndef guess(window):\n    return {reset_code(m) for m in window}\n\nprint(len(guess(range(29500000, 29500010))))\n', why: '10 tries instead of a million. `random` is made for games: with the same start value it always gives the same numbers. For secrets, Python has the module `secrets`.', hints: ['Call reset_code for every minute and collect the results in a set.', '`return {reset_code(m) for m in window}`'] },
        { title: 'Build it right', text: 'Write the safe versions. `new_code()`: a random code of exactly six digits (as text) from the module secrets. `make_token(key, body)` and `check_token(key, token)`: body + "|" + full HMAC-SHA-256 as hex. check_token returns the body, or None.', award: 'CQ{boring_crypto_is_good_crypto}', start: 'import secrets, hmac, hashlib\n\ndef new_code():\n    return "000000"\n\ndef make_token(key, body):\n    return body\n\ndef check_token(key, token):\n    return token\n', tests: R`import hmac, hashlib
n, m, c = need("new_code"), need("make_token"), need("check_token")
codes = [n() for i in range(400)]
check(all(isinstance(x, str) and len(x) == 6 and x.isdigit() for x in codes), "new_code() must always return exactly six digits as text, also with zeros in front.")
check(len(set(codes)) > 380, "The codes are not random enough.")
check("import random" not in code and "secrets." in code, "Use the module secrets, not random.")
t = m(b"k", "7|tom|read")
check(t == "7|tom|read|" + hmac.new(b"k", b"7|tom|read", hashlib.sha256).hexdigest(), "make_token() should be body + '|' + HMAC-SHA-256 as hex.")
check(c(b"k", t) == "7|tom|read", "A correct token must return its body.")
for bad in (t.replace("read", "admin"), t[:-1] + ("0" if t[-1] != "0" else "1"), "x", ""):
    check(c(b"k", bad) is None, f"The bad token {bad[:30]!r} was accepted.")
check(c(b"other", t) is None, "A token made with another key was accepted.")
check("compare_digest" in code, "Compare with hmac.compare_digest.")`,
          solution: 'import secrets, hmac, hashlib\n\ndef new_code():\n    return f"{secrets.randbelow(1000000):06d}"\n\ndef make_token(key, body):\n    return body + "|" + hmac.new(key, body.encode(), hashlib.sha256).hexdigest()\n\ndef check_token(key, token):\n    body, _, tag = token.rpartition("|")\n    want = hmac.new(key, body.encode(), hashlib.sha256).hexdigest()\n    return body if body and hmac.compare_digest(tag, want) else None\n', why: 'No invention, no secret trick: known building blocks, used as intended. Boring crypto is good crypto. And the key stays on our server, never in the source code.', hints: ['secrets.randbelow(1000000) with the format :06d. For tokens: rpartition, HMAC, compare_digest.', '`f"{secrets.randbelow(1000000):06d}"`'] }
      ] },
      { type: 'choice', title: 'Your verdict', intro: 'The contract lies on the table. The supplier is on the phone.', questions: [
        { q: 'What do you recommend to the management?', options: [{ text: 'Sign. The problems are only theoretical.', why: 'No. You read a real invoice of another customer.' }, { text: 'Do not connect until the four findings are fixed and tested again.', correct: true, why: 'Correct. Clear, fair and with a way forward. A partner that is connected to us is part of our own security: [[supply-chain|supply chain]] risk.' }, { text: 'Sign, but do not tell anybody about the findings.', why: 'No. Then you would share the responsibility for the damage.' }] },
        { q: 'The supplier says: "Our method is secret, that is why it is safe."', options: [{ text: 'A good system stays safe even if everything except the key is known.', correct: true, why: 'Correct. This rule is from 1883 and is called Kerckhoffs\'s principle. AES is completely public and still unbroken.' }, { text: 'That is right, as long as the source code is not published.', why: 'No. Code gets out: through staff, customers or break-ins.' }, { text: 'That is right for banks, but not for freight companies.', why: 'No. The principle is the same for everyone.' }] },
        { q: 'How do you tell the other customers of the supplier?', options: [{ text: 'You write about it on social media tonight.', why: 'No. That helps attackers first.' }, { text: 'You say nothing: it is not your problem.', why: 'No. People could be harmed.' }, { text: 'You give the supplier a fixed time to fix it and to inform their customers.', correct: true, why: 'Correct. This is [[responsible-disclosure|coordinated disclosure]]: report privately, agree on a date, publish afterwards. 90 days is a common time.' }] }
      ], hints: ['Say clearly what must happen before the connection.', 'What must stay secret in a good system? Only one thing.'] }
    ],
    real: { guide: 'wsl', text: 'Read the first chapters of the free book "Crypto 101" (crypto101.io), then try the Cryptography tasks on picoCTF. For your portfolio: write a one page review of the "PayLink" case, with finding, risk and fix for each point.' },
    debrief: { defended: ['Halcyon did not connect its payments to a system that any customer could read.'], learned: ['"Military grade" is advertising. Ask for the method, the mode and the key handling.', 'random is for games, secrets is for security.', 'The key is the only secret.', 'Suppliers are part of your own security.'] }
  });
})();
