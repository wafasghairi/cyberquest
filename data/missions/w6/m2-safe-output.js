/* World 6, Mission 2: Text Stays Text */
(() => {
  const R = String.raw;
  CQ.addMission({
    id: 'w6-m2', world: 6, code: 'M2', level: 'Medium code', title: 'Text Stays Text', xp: 340, minutes: 50,
    briefing: { from: 'Ops Lead Sam', lines: [
      'Customers can leave a note for the driver. The office reads these notes in the browser.',
      'If a note contains HTML, the browser of the office would treat it as part of our page. Text of a stranger becomes code. This is called [[xss|cross-site scripting]].',
      'It is the same idea as SQL injection: data crosses a border and turns into a command.',
      'Your job is the border control. You write the functions that every page of the project will use.'
    ] },
    steps: [
      { type: 'code', lang: 'python', title: 'Border control', intro: 'No website framework here: you build the core yourself, so that you understand what the good ones do for you.', tasks: [
        { title: 'Escape', text: 'Write `show_note(name, note)`: return `<p><b>NAME</b>: NOTE</p>`. Both values come from strangers and must appear exactly as typed, never as HTML.', learn: 'The signs `<`, `>`, `&` and quotes have a meaning in HTML. [[escaping|Escaping]] replaces them, for example `<` by `&lt;`. The browser then SHOWS the sign. Python has `html.escape(text)`.',
          start: 'import html\n\ndef show_note(name, note):\n    return f"<p><b>{name}</b>: {note}</p>"\n\nprint(show_note("Ann", "Ring <b>twice</b> & wait"))\n', tests: R`import html
f = need("show_note")
check(f("Ann", "Hello") == "<p><b>Ann</b>: Hello</p>", "A normal note must look as before.")
t = '3 < 5 & "fine" <i>x</i>'
check(f("Ann", t) == "<p><b>Ann</b>: " + html.escape(t) + "</p>", "The note still contains active HTML, or it was changed in another way.")
check(f("<i>Bo</i>", "x").startswith("<p><b>&lt;i&gt;Bo"), "The name comes from a stranger too.")
check("&amp;lt;" not in f("a", "<"), "Escape only once.")`,
          solution: 'import html\n\ndef show_note(name, note):\n    return f"<p><b>{html.escape(name)}</b>: {html.escape(note)}</p>"\n\nprint(show_note("Ann", "Ring <b>twice</b> & wait"))\n', why: 'Nothing was deleted and nothing was forbidden. The customer may write what they like, and it stays text.', hints: ['Both values need the function, at the moment of output.', '`{html.escape(name)}`'] },
        { title: 'Links from strangers', text: 'Customers may add a website. Write `safe_link(url)`: return `<a href="URL" rel="noopener">website</a>` with the escaped address, but only if it starts with `http://` or `https://` (any case, spaces around it removed). Otherwise return `""`.', learn: 'Escaping is not enough inside a link, because the kind of address decides what a click does. Use an allow list for the beginning: `url.lower().startswith(("http://", "https://"))`.',
          start: 'import html\n\ndef safe_link(url):\n    return f\'<a href="{url}" rel="noopener">website</a>\'\n\nprint(safe_link("https://bright-bikes.example"))\n', tests: R`f = need("safe_link")
check(f("https://a.example/?x=1&y=2") == '<a href="https://a.example/?x=1&amp;y=2" rel="noopener">website</a>', "The & in an address must be escaped as &amp;.")
check(f("  HTTPS://a.example ") == '<a href="HTTPS://a.example" rel="noopener">website</a>', "Capital letters are valid, and spaces around the address should be removed.")
for bad in ("ftp://a.example", "file:///x", "data:text", "a.example", "", "xhttps://a.example"):
    check(f(bad) == "", f"{bad!r} is not on the allow list and must give an empty text.")
check('"' not in f('https://a.example/"x')[9:].split('" rel')[0], "A quote in the address closes the attribute too early. Escape it.")`,
          solution: 'import html\n\ndef safe_link(url):\n    url = url.strip()\n    if not url.lower().startswith(("http://", "https://")):\n        return ""\n    return f\'<a href="{html.escape(url)}" rel="noopener">website</a>\'\n\nprint(safe_link("https://bright-bikes.example"))\n', why: 'The right protection depends on the place: page text, link, script and SQL each have their own rules. This is called context.', hints: ['strip first, then test the beginning, then escape.', '`if not url.lower().startswith(("http://", "https://")):` then `return ""`'] },
        { title: 'Safe by default', text: 'People forget. Build a mini template: `render(template, values)` replaces every `{{name}}` by the escaped value. Missing names become empty text. Values that contain `{{...}}` themselves must not be replaced again.', learn: '`re.sub(pattern, function, text)` calls your function for every match, exactly once and from left to right: `re.sub(r"\\{\\{(\\w+)\\}\\}", lambda m: ..., template)`.', award: 'CQ{safe_by_default}',
          start: 'import html, re\n\ndef render(template, values):\n    return template\n\nprint(render("<p>{{name}}: {{note}}</p>", {"name": "Ann", "note": "1 < 2"}))\n', tests: R`f = need("render")
check(f("<p>{{name}}: {{note}}</p>", {"name": "Ann", "note": "1 < 2"}) == "<p>Ann: 1 &lt; 2</p>", "The example should give <p>Ann: 1 &lt; 2</p>.")
check(f("[{{x}}]", {}) == "[]", "A missing name should become empty text.")
check(f("{{a}}-{{b}}", {"a": "{{b}}", "b": "secret"}) == "{{b}}-secret", "A value was replaced a second time. Go through the template only once.")
check(f("{{n}}", {"n": 5}) == "5", "Numbers should work too: use str().")`,
          solution: 'import html, re\n\ndef render(template, values):\n    return re.sub(r"\\{\\{(\\w+)\\}\\}", lambda m: html.escape(str(values.get(m.group(1), ""))), template)\n\nprint(render("<p>{{name}}: {{note}}</p>", {"name": "Ann", "note": "1 < 2"}))\n', why: 'Now the safe way is the easy way. Modern frameworks such as React, Django and Angular work like this. Holes appear where somebody switches it off on purpose.', hints: ['One re.sub with a small function that looks the name up and escapes the value.', '`html.escape(str(values.get(m.group(1), "")))`'] }
      ] },
      { type: 'choice', title: 'Review the pull request', intro: 'Three comments of developers in your project. What do you answer?', questions: [
        { q: '"I escape the notes when they are SAVED. Then I never have to think about it again."', options: [{ text: 'Escape when showing: only then do you know the place where the text lands.', correct: true, why: 'Correct. The same note may appear in a page, an email and a PDF. Save the original and protect at the output.' }, { text: 'Good idea, that is the usual way.', why: 'No. Then an SMS suddenly says &amp;amp; and old data stays unprotected.' }, { text: 'Do both, twice is safer.', why: 'No. Double escaping destroys the text.' }] },
        { q: '"I remove the word script from all notes. That solves it."', options: [{ text: 'Yes, without this word nothing can run.', why: 'No. Browsers run code in many other ways.' }, { text: 'No. Lists of forbidden words are always incomplete. Escape instead.', correct: true, why: 'Correct. And a customer who writes "please describe the manuscript" would be surprised.' }, { text: 'Yes, but only if capital letters are removed too.', why: 'No. The list stays incomplete.' }] },
        { q: '"We have a Content-Security-Policy. So escaping is not needed."', options: [{ text: 'Right, CSP replaces escaping.', why: 'No. It is a second net, and old browsers or loose rules let things through.' }, { text: 'CSP only matters for banks.', why: 'No. It helps every website.' }, { text: 'Keep both: escaping prevents, CSP limits the damage if one place is forgotten.', correct: true, why: 'Correct: defense in depth.' }] }
      ], hints: ['When do you know where the text will appear?', 'Allow lists beat forbidden words, and two layers beat one.'] }
    ],
    real: { guide: 'safe', text: 'PortSwigger Web Security Academy (portswigger.net/web-security) has free lessons and legal practice labs about cross-site scripting. Read the part about prevention and compare it with your three functions.' },
    debrief: { defended: ['Notes, links and templates of the parcel website treat the text of strangers as text.'], learned: ['Injection happens where data meets a language: SQL, HTML, commands.', 'Escape at the output, for the right place.', 'Allow lists for links, automatic escaping for templates.', 'CSP and HttpOnly are the second net.'] }
  });
})();
