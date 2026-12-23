/* World 5, Mission 2: Blocks and Nonces (medium code) */
(() => {
  const R = String.raw;
  const TOY = R`"""toycipher: a small block cipher for learning. Good enough to show how strong ciphers are USED WRONG.
Real programs use AES from a tested library. Block size: 16 bytes."""
import hashlib

def _f(key, i, half):
    return hashlib.sha256(key + bytes([i]) + half).digest()[:8]

def _x(a, b):
    return bytes(p ^ q for p, q in zip(a, b))

def encrypt_block(key, block):
    l, r = block[:8], block[8:]
    for i in range(6):
        l, r = r, _x(l, _f(key, i, r))
    return l + r

def pad(data):
    n = 16 - len(data) % 16
    return data + bytes([n]) * n

def encrypt_ecb(key, data):
    """Every block on its own: equal blocks give equal results."""
    data = pad(data)
    return b"".join(encrypt_block(key, data[i:i + 16]) for i in range(0, len(data), 16))

def stream(key, nonce, n):
    """Counter mode (CTR): encrypt nonce + counter and use the result like a one-time key."""
    out = b""
    c = 0
    while len(out) < n:
        out += encrypt_block(key, nonce + c.to_bytes(8, "big"))
        c += 1
    return out[:n]

def encrypt_ctr(key, nonce, data):
    return _x(data, stream(key, nonce, len(data)))
`;
  CQ.addMission({
    id: 'w5-m2', world: 5, code: 'M2', level: 'Medium code', title: 'Blocks and Nonces', xp: 360, minutes: 60,
    briefing: { from: 'Ops Lead Sam', lines: [
      'A developer says: "We use a strong cipher, so we are safe." The cipher may be strong. But how is it used?',
      'Most real failures of [[encryption]] are not broken ciphers. They are strong ciphers used the wrong way.',
      'You will see patterns through encryption, read a message without its key, and stop someone who changes data on the way.',
      'You use a small training cipher here. The mistakes are exactly the ones made with real AES.'
    ] },
    steps: [{ type: 'code', lang: 'python', title: 'Strong lock, open window', intro: 'Read toycipher.py below the output first: 40 lines that show how block ciphers work.', files: { 'toycipher.py': TOY }, tasks: [
      { title: 'See the pattern', text: 'Write `looks_like_ecb(data)`: return True if a ciphertext contains two equal blocks of 16 bytes, otherwise False.', learn: 'In [[ecb|ECB]] mode, each block is encrypted alone, so equal parts of the text give equal parts of the result. Cut the data into blocks: `[data[i:i+16] for i in range(0, len(data), 16)]`. A `set()` keeps every value only once.',
        start: 'from toycipher import encrypt_ecb, encrypt_ctr\n\ndef looks_like_ecb(data):\n    return False\n\ntext = b"SALARY: 03000 EU" * 3 + b"SALARY: 09000 EU"\nprint(encrypt_ecb(b"key", text).hex(" ", 16))\nprint(looks_like_ecb(encrypt_ecb(b"key", text)))\n', tests: R`import os
from toycipher import encrypt_ecb, encrypt_ctr
f = need("looks_like_ecb")
check(f(encrypt_ecb(b"k1", b"A" * 48)) is True, "Equal blocks were not recognised.")
check(f(encrypt_ecb(b"k1", b"x" * 16 + os.urandom(32) + b"x" * 16)) is True, "Equal blocks do not have to stand next to each other.")
check(f(encrypt_ctr(b"k1", b"12345678", b"A" * 160)) is False, "Counter mode has no equal blocks here, but your function returned True.")
check(f(b"") is False, "Empty data has no equal blocks.")`,
        solution: 'from toycipher import encrypt_ecb, encrypt_ctr\n\ndef looks_like_ecb(data):\n    blocks = [data[i:i + 16] for i in range(0, len(data), 16)]\n    return len(set(blocks)) < len(blocks)\n\ntext = b"SALARY: 03000 EU" * 3 + b"SALARY: 09000 EU"\nprint(encrypt_ecb(b"key", text).hex(" ", 16))\nprint(looks_like_ecb(encrypt_ecb(b"key", text)))\n', why: 'Look at the printed blocks: three people earn the same, one earns something else. You learned that without any key. Never use ECB for real data.', hints: ['If the set is smaller than the list, something was there twice.', '`return len(set(blocks)) < len(blocks)`'] },
      { title: 'The number used twice', text: 'Counter mode needs a [[nonce]]: a number used only ONCE per key. Here it was used twice. You know the first message completely. Write `recover(c1, p1, c2)` that returns the second message, without the key.', learn: 'In this mode, ciphertext = text XOR stream. The same nonce gives the same stream. So c1 XOR p1 = stream, and c2 XOR stream = second text.', award: 'CQ{once_means_once}',
        start: 'c1 = bytes.fromhex(open("m1.hex").read())\nc2 = bytes.fromhex(open("m2.hex").read())\np1 = open("m1.txt", "rb").read()\n\ndef recover(c1, p1, c2):\n    return b""\n\nprint(recover(c1, p1, c2).decode())\n', files: { 'm1.txt': 'Dear team, the canteen opens at 11:30 today. Enjoy your meal!', 'm1.hex': '@M1@', 'm2.hex': '@M2@' }, tests: R`from toycipher import encrypt_ctr
f = need("recover")
check("CQ{once_means_once}" in out, f"The second message is not readable: {out.strip()[:80]!r}")
a, b = b"hello world hello world", b"attack at dawn"
check(f(encrypt_ctr(b"q", b"nnnnnnnn", a), a, encrypt_ctr(b"q", b"nnnnnnnn", b)) == b, "With other messages your function does not work.")`,
        solution: 'c1 = bytes.fromhex(open("m1.hex").read())\nc2 = bytes.fromhex(open("m2.hex").read())\np1 = open("m1.txt", "rb").read()\n\ndef recover(c1, p1, c2):\n    stream = bytes(a ^ b for a, b in zip(c1, p1))\n    return bytes(a ^ b for a, b in zip(c2, stream))\n\nprint(recover(c1, p1, c2).decode())\n', why: 'The cipher was never broken. One repeated number was enough. This exact mistake has broken Wi-Fi encryption (WEP) and many products since.', hints: ['Two lines: first the stream, then the text. Both with zip and ^.', '`stream = bytes(a ^ b for a, b in zip(c1, p1))`'] },
      { title: 'Change it without reading it', text: 'An order is encrypted in counter mode: `amount=0100;to=supplier`. Without the key, change the ciphertext so that it decrypts to `amount=9100;to=supplier`. Write `tamper(c)` that returns the new ciphertext.', learn: 'With XOR, flipping a bit in the ciphertext flips the same bit in the text. To turn the character "0" at position 7 into "9", XOR that byte with `ord("0") ^ ord("9")`. `bytearray(c)` makes bytes that you can change.',
        start: 'from toycipher import encrypt_ctr\n\ndef tamper(c):\n    return c\n\nc = encrypt_ctr(b"secret", b"00000001", b"amount=0100;to=supplier")\nprint(encrypt_ctr(b"secret", b"00000001", tamper(c)))\n', tests: R`from toycipher import encrypt_ctr
import os
f = need("tamper")
for i in range(3):
    k, n = os.urandom(8), os.urandom(8)
    r = encrypt_ctr(k, n, bytes(f(encrypt_ctr(k, n, b"amount=0100;to=supplier"))))
    check(r == b"amount=9100;to=supplier", f"After decryption it says {r!r}.")`,
        solution: 'from toycipher import encrypt_ctr\n\ndef tamper(c):\n    b = bytearray(c)\n    b[7] ^= ord("0") ^ ord("9")\n    return bytes(b)\n\nc = encrypt_ctr(b"secret", b"00000001", b"amount=0100;to=supplier")\nprint(encrypt_ctr(b"secret", b"00000001", tamper(c)))\n', why: 'From 100 to 9100, and nobody needed the key. Encryption gives confidentiality, not [[integrity]]. For that you need the next task.', hints: ['Position 7 is the first digit: a-m-o-u-n-t-= are 0 to 6.', '`b[7] ^= ord("0") ^ ord("9")`'] },
      { title: 'Seal it', text: 'Write `seal(key, data)` that returns data plus a 32 byte seal (HMAC with SHA-256), and `unseal(key, blob)` that returns the data, or None if anything was changed.', learn: 'An [[hmac|HMAC]] is a fingerprint that only somebody with the key can make: `hmac.new(key, data, hashlib.sha256).digest()`. Compare with `hmac.compare_digest(a, b)`: it always takes the same time, so an attacker cannot learn anything from the speed.',
        start: 'import hmac, hashlib\n\ndef seal(key, data):\n    return data\n\ndef unseal(key, blob):\n    return blob\n\nblob = seal(b"k", b"amount=0100")\nprint(unseal(b"k", blob))\n', tests: R`import hmac, hashlib
s, u = need("seal"), need("unseal")
b = s(b"k", b"amount=0100")
check(b == b"amount=0100" + hmac.new(b"k", b"amount=0100", hashlib.sha256).digest(), "seal() should return the data followed by the 32 bytes of the HMAC.")
check(u(b"k", b) == b"amount=0100", "An unchanged message must open.")
for i in (0, 7, len(b) - 1):
    x = bytearray(b); x[i] ^= 1
    check(u(b"k", bytes(x)) is None, f"Byte {i} was changed, but unseal() accepted it.")
check(u(b"other", b) is None, "Another key must not open it.")
check(u(b"k", b"short") is None, "A blob that is too short must give None.")
check("compare_digest" in code, "Compare the seals with hmac.compare_digest, not with ==.")`,
        solution: 'import hmac, hashlib\n\ndef seal(key, data):\n    return data + hmac.new(key, data, hashlib.sha256).digest()\n\ndef unseal(key, blob):\n    data, tag = blob[:-32], blob[-32:]\n    if hmac.compare_digest(tag, hmac.new(key, data, hashlib.sha256).digest()):\n        return data\n    return None\n\nblob = seal(b"k", b"amount=0100")\nprint(unseal(b"k", blob))\n', why: 'One changed bit, and the seal breaks. Modern modes such as AES-GCM do both at once: encryption and seal. That is why you should choose them.', hints: ['The last 32 bytes are the seal: blob[-32:]. Everything before is the data: blob[:-32].', '`if hmac.compare_digest(tag, hmac.new(key, data, hashlib.sha256).digest()):`'] }
    ] },
    { type: 'choice', title: 'Choose well', intro: 'The developer wants clear advice.', questions: [
      { q: '"Which method should I take for new software?"', options: [{ text: 'AES-GCM or ChaCha20-Poly1305 from a well known library.', correct: true, why: 'Correct. Encryption and integrity in one, tested by thousands of experts.' }, { text: 'AES-ECB, because it is the simplest mode of the strongest cipher.', why: 'No. You saw the salaries through it.' }, { text: 'Two different ciphers one after the other, to be on the safe side.', why: 'No. Complexity creates new mistakes and rarely more safety.' }] },
      { q: '"Where do I store the key?"', options: [{ text: 'In the source code, next to the encrypted data.', why: 'No. That is a key under the doormat, and it ends up on GitHub.' }, { text: 'In a secret store, outside the code, readable only by the program.', correct: true, why: 'Correct. And plan from the start how to replace it.' }, { text: 'Encoded in Base64 in the settings file.', why: 'No. You know better since World 1.' }] }
    ], hints: ['Which one gives you confidentiality AND integrity?', 'Who else can read the place where the key lies?'] }],
    real: { guide: 'wsl', text: 'In real Python, install the library `cryptography` (`pip install cryptography`) and look at its class AESGCM. Try to change one byte of the result and see the error.' },
    debrief: { defended: ['The payment system now seals its orders, and a repeated nonce was found before criminals found it.'], learned: ['ECB shows patterns.', 'A nonce may be used only once per key.', 'Encryption alone does not stop changes: add integrity (HMAC, GCM).', 'Use tested libraries and keep keys away from code.'] }
  });
  /* The two messages, made with the same steps as toycipher.py. */
  const hex = b => b.map(x => x.toString(16).padStart(2, '0')).join(''), bytes = t => Array.from(t).map(c => c.charCodeAt(0));
  const sha = a => { return CQ.sha256bytes(a).match(/../g).map(x => parseInt(x, 16)); };
  const block = (key, b) => { let l = b.slice(0, 8), r = b.slice(8); for (let i = 0; i < 6; i++) { const f = sha(key.concat([i], r)).slice(0, 8); const n = l.map((x, k) => x ^ f[k]); l = r; r = n; } return l.concat(r); };
  const ctr = (key, nonce, t) => { const d = bytes(t); let s = []; for (let c = 0; s.length < d.length; c++) s = s.concat(block(bytes(key), bytes(nonce).concat([0, 0, 0, 0, 0, 0, 0, c]))); return hex(d.map((x, i) => x ^ s[i])); };
  const F = CQ.missions['w5-m2'].steps[0].tasks[1].files;
  F['m1.hex'] = ctr('canteen-key', 'n0nce-01', F['m1.txt']);
  F['m2.hex'] = ctr('canteen-key', 'n0nce-01', 'The new safe code is 7741. CQ{once_means_once}');
})();
