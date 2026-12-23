/* World 8, Mission 3: Your Portfolio */
(() => {
  const R = String.raw;
  CQ.addMission({
    id: 'w8-m3', world: 8, code: 'M3', level: 'Career code', title: 'Your Portfolio', xp: 300, minutes: 40,
    briefing: { from: 'Ops Lead Sam', lines: [
      'An employer cannot see inside your head. A [[portfolio]] lets them see what you can do.',
      'The best pieces are short: a write-up of a lab, a small tool on GitHub, an incident report. Clear problem, clear method, clear result.',
      'Today you write a tool that turns your notes into a clean write-up, and you check that it leaks nothing.',
      'Never publish real company data, real passwords or flags of live training platforms whose rules forbid it.'
    ] },
    steps: [{ type: 'code', lang: 'python', title: 'A write-up builder', intro: 'notes.txt holds rough notes of a lab, in a simple format.', files: { 'notes.txt': 'title: Zero to Root\ntarget: hf-vault-01 (training lab)\nstep: found robots.txt with a private folder\nstep: downloaded a forgotten SSH key\nstep: password: Paper_Mountain_61 in a settings file\nstep: root through an open cron folder\nfix: remove the key, chmod 600 the settings, lock the folder\n' }, tasks: [
      { title: 'Build it', text: 'Write `writeup(text)` that returns Markdown: a line `# TITLE`, a line `Target: TARGET`, then `## Steps` with numbered steps (`1. ...`), then `## Fix` with the fix.', learn: 'Markdown is the text format of GitHub. `line.partition(": ")` splits "step: found ..." into the kind and the text. Collect steps in a list, and number them with `enumerate(steps, 1)`.',
        start: 'def writeup(text):\n    return ""\n\nprint(writeup(open("notes.txt").read()))\n', tests: R`f = need("writeup")
r = f("title: T\ntarget: X\nstep: a\nstep: b\nfix: z\n")
check(r.strip() == "# T\nTarget: X\n## Steps\n1. a\n2. b\n## Fix\nz", f"For a small example the result is not as expected:\n{r}")`,
        solution: 'def writeup(text):\n    info, steps = {}, []\n    for line in text.splitlines():\n        kind, _, value = line.partition(": ")\n        if kind == "step":\n            steps.append(value)\n        elif kind:\n            info[kind] = value\n    out = ["# " + info["title"], "Target: " + info["target"], "## Steps"]\n    out += [f"{i}. {s}" for i, s in enumerate(steps, 1)]\n    out += ["## Fix", info["fix"]]\n    return "\\n".join(out)\n\nprint(writeup(open("notes.txt").read()))\n', why: 'Problem, method, result, fix. This shape works for every write-up you will ever publish.', hints: ['Split each line at ": ". Steps go into a list, the rest into a dictionary.', '`[f"{i}. {s}" for i, s in enumerate(steps, 1)]`'] },
      { title: 'Leak nothing', text: 'Your notes contain a password. Write `clean(text)` that replaces the value after `password:` or `token:` (any case) with `[removed]`, and replaces every flag `CQ{...}` with `CQ{...}` literally, so that nothing secret is published.', learn: '`re.sub(r"(?i)(password|token): \\S+", r"\\1: [removed]", text)` keeps the word and removes the value. For flags: `re.sub(r"CQ\\{[^}]*\\}", "CQ{...}", text)`.', award: 'CQ{show_your_work}',
        start: 'import re\n\ndef clean(text):\n    return text\n\nprint(clean("password: Paper_Mountain_61 and CQ{zero_to_root_in_six_steps}"))\n', tests: R`f = need("clean")
check(f("password: Paper_Mountain_61 and CQ{zero_to_root_in_six_steps}") == "password: [removed] and CQ{...}", f"Got {f('password: Paper_Mountain_61 and CQ{zero_to_root_in_six_steps}')!r}")
check(f("Token: abc123") == "Token: [removed]", "Capital letters must work too.")
check(f("normal text") == "normal text", "Normal text must not change.")`,
        solution: 'import re\n\ndef clean(text):\n    text = re.sub(r"(?i)(password|token): \\S+", r"\\1: [removed]", text)\n    return re.sub(r"CQ\\{[^}]*\\}", "CQ{...}", text)\n\nprint(clean("password: Paper_Mountain_61 and CQ{zero_to_root_in_six_steps}"))\n', why: 'A portfolio that leaks secrets shows the opposite of what you want to show. Clean every piece before you publish it.', hints: ['Two re.sub: one for password and token, one for flags.', '`re.sub(r"(?i)(password|token): \\S+", r"\\1: [removed]", text)`'] }
    ] }],
    real: { guide: 'safe', text: 'Make a free GitHub account if you do not have one. Publish one clean write-up and one small tool from this game (for example your log analyser from World 4) with made-up sample data. Pin them on your profile.' },
    debrief: { defended: ['Your write-ups show your work without leaking a single secret.'], learned: ['A good write-up: problem, method, result, fix.', 'Markdown is the language of GitHub.', 'Clean every piece before publishing.', 'Small, clear and honest beats big and vague.'] }
  });
})();
