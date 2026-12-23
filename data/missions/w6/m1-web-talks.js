/* World 6, Mission 1: How the Web Talks */
(() => {
  const R = String.raw;
  CQ.addMission({
    id: 'w6-m1', world: 6, code: 'M1', level: 'Easy code', title: 'How the Web Talks', xp: 320, minutes: 50,
    briefing: { from: 'Ops Lead Sam', lines: [
      'Halcyon is building its new parcel website. You are the security reviewer in the team.',
      'To protect a website you must know its language: [[http|HTTP]]. A browser sends a request, the server sends a response. That is all.',
      'Learn to read both, then write a small tool that checks whether our pages send the right protective headers.',
      'The website is a [[simulation]]. The headers are the ones that real browsers obey.'
    ] },
    steps: [
      { type: 'sort', title: 'What does the server say?', prompt: 'Every response starts with a number. The first digit tells you the kind. Sort the situations.', bins: [{ id: '2', label: '2xx: it worked' }, { id: '3', label: '3xx: go somewhere else' }, { id: '4', label: '4xx: the visitor made a mistake' }, { id: '5', label: '5xx: the server has a problem' }], items: [
        { text: 'The page is delivered normally (200)', bin: '2', why: '200 OK is the normal case.' }, { text: 'A visitor on http is sent to https (301)', bin: '3', why: 'You set this up yourself in On the Wire.' }, { text: 'The page does not exist (404)', bin: '4', why: 'Many of these from one address mean somebody is guessing names.' }, { text: 'You are not logged in (401)', bin: '4', why: '401 asks: who are you?' }, { text: 'You are logged in, but not allowed (403)', bin: '4', why: '403 says: I know you, and the answer is no.' }, { text: 'Too many tries, please wait (429)', bin: '4', why: 'A brake against password guessing.' }, { text: 'The program crashed (500)', bin: '5', why: 'Sudden 500s in a log deserve a look: something unexpected was sent.' }
      ], hints: ['4 = the request was wrong, 5 = the server failed.', '401 and 403 both start with 4.'] },
      { type: 'code', lang: 'python', title: 'Read and check', intro: 'Your tool gets responses as text, exactly as they travel through the network.', tasks: [
        { title: 'Take a response apart', text: 'Write `parse(text)`: return a tuple (status, headers). status is a number, headers is a dictionary with all names in small letters.', learn: 'The first line looks like `HTTP/1.1 200 OK`. Then one header per line, `Name: value`, until an empty line. Header names may be written in any case, so make them small. `line.partition(":")` cuts at the first colon.',
          start: 'def parse(text):\n    return 0, {}\n\nprint(parse("HTTP/1.1 200 OK\\nServer: nginx\\n\\n<h1>Hi</h1>"))\n', tests: R`f = need("parse")
s, h = f("HTTP/1.1 301 Moved Permanently\nLocation: https://a.example/x\nX-Test: a: b\n\nbody: not a header")
check(s == 301, f"The status should be the number 301, got {s!r}.")
check(h.get("location") == "https://a.example/x", "The value of Location contains colons itself. Cut only at the first one.")
check(h.get("x-test") == "a: b", "Spaces around the value should be removed.")
check("body" not in h, "After the empty line comes the page. It is not a header.")`,
          solution: 'def parse(text):\n    head = text.split("\\n\\n")[0].split("\\n")\n    status = int(head[0].split()[1])\n    headers = {}\n    for line in head[1:]:\n        name, _, value = line.partition(":")\n        headers[name.strip().lower()] = value.strip()\n    return status, headers\n\nprint(parse("HTTP/1.1 200 OK\\nServer: nginx\\n\\n<h1>Hi</h1>"))\n', why: 'You can now read any response. Every web security tool starts here.', hints: ['Split at the empty line first, then go through the lines of the first part.', '`name, _, value = line.partition(":")`'] },
        { title: 'Check the cookie', text: 'A login [[cookie]] is like a key: whoever has it is logged in. Write `cookie_problems(value)`: return a sorted list of the missing protections out of `HttpOnly`, `SameSite`, `Secure`.', learn: 'Example: `session=a81f; Path=/; HttpOnly; Secure; SameSite=Lax`. Secure = only over https. HttpOnly = scripts on the page cannot read it. SameSite = other websites cannot use it for you. The parts are separated by `;` and may be written in any case.',
          start: 'def cookie_problems(value):\n    return []\n\nprint(cookie_problems("session=a81f; Path=/"))\n', tests: R`f = need("cookie_problems")
check(f("session=a81f; Path=/") == ["HttpOnly", "SameSite", "Secure"], "All three are missing in the example.")
check(f("s=1; HttpOnly; Secure; SameSite=Lax") == [], "This cookie is complete.")
check(f("s=1; httponly; secure; samesite=strict") == [], "Small letters are valid too.")
check(f("secure=yes; HttpOnly; SameSite=Lax") == ["Secure"], "Here 'secure' is only the NAME of the cookie, not a protection. Skip the first part.")`,
          solution: 'def cookie_problems(value):\n    parts = [p.strip().split("=")[0].lower() for p in value.split(";")[1:]]\n    return [x for x in ("HttpOnly", "SameSite", "Secure") if x.lower() not in parts]\n\nprint(cookie_problems("session=a81f; Path=/"))\n', why: 'Three words that cost nothing and block whole families of attacks.', hints: ['Split at ";" and leave out the first part. Compare in small letters.', '`value.split(";")[1:]`'] },
        { title: 'The header report', text: 'Write `missing(headers)`: the dictionary has names in small letters. Return the sorted list of the missing ones out of `content-security-policy`, `strict-transport-security`, `x-content-type-options`. A header with a useless value counts as missing: `max-age=0` in strict-transport-security switches it off.', learn: 'strict-transport-security (HSTS): "use only https with me". content-security-policy ([[csp|CSP]]): which scripts may run on the page. x-content-type-options: "believe the file type I tell you".', award: 'CQ{headers_are_free_armour}',
          start: 'WANTED = ["content-security-policy", "strict-transport-security", "x-content-type-options"]\n\ndef missing(headers):\n    return []\n\nprint(missing({"server": "nginx"}))\n', tests: R`f = need("missing")
full = {"content-security-policy": "default-src 'self'", "strict-transport-security": "max-age=31536000", "x-content-type-options": "nosniff"}
check(f({}) == sorted(full), "Without headers all three are missing.")
check(f(full) == [], "This page has everything.")
check(f({**full, "strict-transport-security": "max-age=0; includeSubDomains"}) == ["strict-transport-security"], "max-age=0 switches the protection off, so it counts as missing.")
check(f({**full, "strict-transport-security": "max-age=05000"}) == [], "max-age=05000 is not zero.")`,
          solution: 'import re\n\nWANTED = ["content-security-policy", "strict-transport-security", "x-content-type-options"]\n\ndef missing(headers):\n    result = []\n    for name in WANTED:\n        value = headers.get(name, "")\n        if name == "strict-transport-security":\n            m = re.search(r"max-age=(\\d+)", value)\n            if not m or int(m.group(1)) == 0:\n                value = ""\n        if not value:\n            result.append(name)\n    return result\n\nprint(missing({"server": "nginx"}))\n', why: 'You can run this against every page of the company, each night. Checking that a header exists is easy; checking that it also does something is professional.', hints: ['Loop over WANTED and collect names without a value. Treat the HSTS header separately.', '`re.search(r"max-age=(\\d+)", value)` and compare the number with 0.'] }
      ] }
    ],
    real: { guide: 'wsl', text: 'Look at the headers of any website you visit: `curl -I https://example.com`. In the browser press F12 and open "Network". Reading responses of normal visits is always fine.' },
    debrief: { defended: ['The parcel website now sends its protective headers, and a tool checks it every night.'], learned: ['Request, response, status code, headers, cookies.', 'Secure, HttpOnly and SameSite protect a login cookie.', 'HSTS, CSP and nosniff are cheap extra layers.', 'Check the effect of a setting, not only its presence.'] }
  });
})();
