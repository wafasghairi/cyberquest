/* World 5, Mission 3: Keys for Strangers (hard code): Diffie-Hellman, RSA, signatures */
(() => {
  const R = String.raw;
  // A weak RSA key: the two primes are far too close together.
  const mod = (b, e, m) => { let r = 1n; b %= m; while (e > 0n) { if (e & 1n) r = r * b % m; b = b * b % m; e >>= 1n; } return r; };
  const prime = n => { const small = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n]; for (const p of small) if (n % p === 0n) return n === p; let d = n - 1n, s = 0; while (!(d & 1n)) { d >>= 1n; s++; } return small.every(a => { let x = mod(a, d, n); if (x === 1n || x === n - 1n) return true; for (let i = 1; i < s; i++) { x = x * x % n; if (x === n - 1n) return true; } return false; }); };
  const next = n => { n |= 1n; while (!prime(n)) n += 2n; return n; };
  const p = next(BigInt('0x' + CQ.sha256('halcyon weak key').slice(0, 40)) | (1n << 159n)), q = next(p + 4242n), n = p * q, m = BigInt('0x' + Array.from('CQ{close_primes_are_twins}').map(c => c.charCodeAt(0).toString(16)).join('')), c = mod(m, 65537n, n);
  CQ.addMission({
    id: 'w5-m3', world: 5, code: 'M3', level: 'Hard code', title: 'Keys for Strangers', xp: 400, minutes: 75,
    briefing: { from: 'Ops Lead Sam', lines: [
      'Until now both sides needed the same key. But how do you agree on a key with a website you have never met, while everybody listens?',
      'The answer changed the world in the 1970s: [[public-key|public key cryptography]]. It is mathematics, and Python calculates it for you.',
      'You will agree on a secret in public, break a badly made RSA key, and check a signature.',
      'No fear of the formulas: each one is a single line of Python. The numbers here are small, a [[simulation]] of the real size.'
    ] },
    steps: [{ type: 'code', lang: 'python', title: 'Secrets in public', intro: 'One function does most of the work: `pow(a, b, m)` calculates a to the power of b, modulo m, very fast.', files: { 'rsa.txt': 'n = ' + n + '\ne = 65537\nc = ' + c + '\n' }, tasks: [
      { title: 'Agree in public', text: 'Write `public(g, p, secret)` and `shared(other_public, p, secret)` for the [[diffie-hellman|Diffie-Hellman]] key exchange.', learn: 'Both know g and p; everybody may know them. Alice keeps a secret a and sends A = g^a mod p. Bob sends B = g^b mod p. Alice calculates B^a, Bob A^b, and both get the same number. A listener sees A and B, but cannot find a or b if the numbers are big enough.',
        start: 'g, p = 5, 2147483647\n\ndef public(g, p, secret):\n    return 0\n\ndef shared(other_public, p, secret):\n    return 0\n\na, b = 123456, 987654\nA, B = public(g, p, a), public(g, p, b)\nprint("sent over the network:", A, B)\nprint("Alice:", shared(B, p, a), " Bob:", shared(A, p, b))\n', tests: R`f, s = need("public"), need("shared")
import random
P = 2**127 - 1
for i in range(5):
    a, b = random.randrange(2, P), random.randrange(2, P)
    check(f(3, P, a) == pow(3, a, P), "public() should be g to the power of secret, modulo p.")
    check(s(f(3, P, b), P, a) == s(f(3, P, a), P, b) == pow(3, a * b, P), "Alice and Bob do not get the same secret.")`,
        solution: 'g, p = 5, 2147483647\n\ndef public(g, p, secret):\n    return pow(g, secret, p)\n\ndef shared(other_public, p, secret):\n    return pow(other_public, secret, p)\n\na, b = 123456, 987654\nA, B = public(g, p, a), public(g, p, b)\nprint("sent over the network:", A, B)\nprint("Alice:", shared(B, p, a), " Bob:", shared(A, p, b))\n', why: 'Your browser does this each time you open an https page (today mostly with elliptic curves, the same idea). But who is on the other side? A man in the middle could exchange keys with both. That is why we also need certificates.', hints: ['Both functions are one pow with three arguments.', '`return pow(g, secret, p)`'] },
      { title: 'Break a lazy key', text: 'rsa.txt contains a public [[rsa|RSA]] key (n, e) and an encrypted message c. The programmer took two prime numbers that are nearly the same. Find p and q, calculate the private key and print the message.', learn: 'n = p × q. If p and q are close, both are near the square root of n. Fermat\'s trick: start with a = isqrt(n) + 1 and raise a until a² - n is a square number b². Then p = a - b and q = a + b. After that: `phi = (p-1)*(q-1)`, `d = pow(e, -1, phi)`, `m = pow(c, d, n)`. A number becomes text with `m.to_bytes(99, "big").strip(b"\\0")`.', award: 'CQ{close_primes_are_twins}',
        start: 'from math import isqrt\n\nvalues = {}\nfor line in open("rsa.txt"):\n    name, number = line.split(" = ")\n    values[name] = int(number)\nn, e, c = values["n"], values["e"], values["c"]\n\ndef factor(n):\n    return 1, n\n\np, q = factor(n)\nprint(p, q)\n', tests: R`f = need("factor")
p, q = f(1000003 * 1000033)
check(sorted((p, q)) == [1000003, 1000033], f"factor(1000003 * 1000033) returned {p}, {q}.")
check("CQ{close_primes_are_twins}" in out, "The message was not printed yet. phi, then d, then m, then to_bytes.")`,
        solution: 'from math import isqrt\n\nvalues = {}\nfor line in open("rsa.txt"):\n    name, number = line.split(" = ")\n    values[name] = int(number)\nn, e, c = values["n"], values["e"], values["c"]\n\ndef factor(n):\n    a = isqrt(n) + 1\n    while True:\n        b = isqrt(a * a - n)\n        if b * b == a * a - n:\n            return a - b, a + b\n        a += 1\n\np, q = factor(n)\nphi = (p - 1) * (q - 1)\nd = pow(e, -1, phi)\nm = pow(c, d, n)\nprint(m.to_bytes(99, "big").strip(b"\\0").decode())\n', why: 'A 320 bit number fell in a moment, because its primes were twins. RSA depends on one fact: multiplying is easy, taking apart is hard, but only with big, random, independent primes. Use 2048 bits or more, made by a tested tool.', hints: ['while True: calculate b = isqrt(a*a - n) and test b*b == a*a - n. If yes, return a - b, a + b. Otherwise a += 1.', '`d = pow(e, -1, phi)` then `m = pow(c, d, n)`'] },
      { title: 'Who wrote this?', text: 'A [[signature]] turns RSA around: the owner signs with the private key, everybody can check with the public one. Write `verify(message, signature, n, e)`: True only if signature^e mod n equals the SHA-256 of the message (as a number).', learn: '`int.from_bytes(hashlib.sha256(message).digest(), "big")` gives the hash as a number. Real signatures also add padding, which protects against tricks. This is the core of the idea.',
        start: 'import hashlib\n\ndef verify(message, signature, n, e):\n    return True\n\nprint(verify(b"test", 1, 3233, 17))\n', tests: R`import hashlib
f = need("verify")
p, q, e = 2**127 - 1, 2**521 - 1, 65537
n, d = p * q, pow(e, -1, (p - 1) * (q - 1))
sign = lambda t: pow(int.from_bytes(hashlib.sha256(t).digest(), "big"), d, n)
s = sign(b"update 4.2.1")
check(f(b"update 4.2.1", s, n, e) is True, "A correct signature was refused.")
check(f(b"update 4.2.2", s, n, e) is False, "The message was changed, but the signature was accepted.")
check(f(b"update 4.2.1", s + 1, n, e) is False, "A wrong signature was accepted.")`,
        solution: 'import hashlib\n\ndef verify(message, signature, n, e):\n    want = int.from_bytes(hashlib.sha256(message).digest(), "big")\n    return pow(signature, e, n) == want\n\nprint(verify(b"test", 1, 3233, 17))\n', why: 'Software updates, certificates and git commits are protected like this. A signature proves two things at once: who made it, and that nothing changed since.', hints: ['Calculate the hash as a number, then compare it with pow(signature, e, n).', '`return pow(signature, e, n) == want`'] }
    ] }],
    real: { guide: 'wsl', text: 'You already own a real key pair: the one from ssh-keygen. For a signature in daily life, download any Linux image and check its signature, not only its hash, as the page of the project explains.' },
    debrief: { defended: ['The weak key of the parcel system was found and replaced, and updates are now checked by signature.'], learned: ['Diffie-Hellman: agree on a secret while everybody listens.', 'RSA stands on big, random primes that are not related.', 'Signatures prove origin and integrity.', 'Quantum computers could break these methods one day, so the world is moving to new, "post-quantum" ones.'] }
  });
})();
