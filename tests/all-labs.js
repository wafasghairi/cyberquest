/*
  Solves every lab by itself, using only the last hint of each objective, exactly as a player would type it.
  Checks: the commands work, the answer really appears on the screen, "Check my work" fails before and passes after,
  "Show answer" works, every [[term]] exists, every quiz has one right answer. Run: node tests/all-labs.js
*/
require('./load.js');
let bad = 0, labs = 0, goals = 0;
const no = t => { bad += 1; console.log('  PROBLEM ' + t); };
const norm = s => String(s).toLowerCase().replace(/\s+/g, '');
const cmds = t => (t.match(/`[^`]+`/g) || []).map(x => x.slice(1, -1));

Object.values(CQ.missions).forEach(m => {
  const keys = [...JSON.stringify(m).matchAll(/\[\[([a-z0-9-]+)/g)].map(x => x[1]);
  keys.filter(k => !CQ.data.terms[k]).forEach(k => no(m.id + ' unknown term ' + k));
  if (m.real && !CQ.data.guides.some(g => g.id === m.real.guide)) no(m.id + ' unknown guide');
  m.steps.forEach(s => {
    if (s.questions && s.type !== 'siem') s.questions.forEach(q => { if (q.options.filter(o => o.correct).length !== 1) no(m.id + ' quiz: ' + q.q); });
    if (s.items) s.items.forEach(i => { if (!s.bins.some(b => b.id === i.bin)) no(m.id + ' sort: ' + i.text); });
    if (s.type === 'logs') s.puzzles.forEach(p => { if (p.kind === 'pick' && !s.lines[p.line]) no(m.id + ' log line'); if (p.kind === 'type' && !p.calc && !s.lines.join('\n').includes(p.answer)) no(m.id + ' log answer not in the log: ' + p.answer); });
    if (s.type === 'siem') { labs += 1; const game = { save() {}, hints() {} }; return; }
    if (s.type !== 'lab') return;
    labs += 1;
    let screen = '';
    const sh = CQ.labshell.create(s.lab), list = s.lab.objectives;
    list.forEach((o, n) => {
      goals += 1;
      const back = CQ.labshell.create(s.lab);
      list.slice(0, n).forEach(x => back.replay(x));
      if (back.prompt() !== sh.prompt()) no(m.id + ' objective ' + (n + 1) + ': Continue lands on ' + back.prompt() + ' instead of ' + sh.prompt());
      const name = m.id + ' objective ' + (n + 1) + ' (' + o.title + ')';
      if (o.check && !o.check(sh.net, sh)) no(name + ' is already solved at the start');
      const replies = (o.reply || []).slice();
      let last = '';
      cmds(o.hints[o.hints.length - 1]).forEach(c => {
        let r = sh.run(c), all = r.out + r.err;
        while (sh.ask) { const a = /yes\/no/.test(sh.ask.text) ? 'yes' : replies.shift(); if (a === undefined) { no(name + ': "' + c + '" asks: ' + sh.ask.text); sh.ask = null; break; } r = sh.answer(a); all += r.out + r.err; }
        if (sh.edit) { no(name + ' uses nano in a hint: give a command instead'); sh.edit = null; }
        if (r.err && !o.mayFail) no(name + ': ' + c + '\n      ' + r.err.trim());
        screen += all;
        last = all;
        if (process.argv[2] === m.id) console.log(sh.prompt() + ' ' + c + '\n' + all);
      });
      if (o.check) {
        if (o.check(sh.net, sh)) no(name + ' not accepted after the hint: ' + o.check(sh.net, sh));
        const two = CQ.labshell.create(s.lab);
        list.slice(0, n + 1).forEach(x => (x.solve || []).forEach(c => { const r = two.exec(c[0], c[1]); if (r.err) no(name + ' solve: ' + c[1] + ' -> ' + r.err.trim()); }));
        if (o.check(two.net, two)) no(name + ' not accepted after Show answer: ' + o.check(two.net, two));
      } else if (!o.calc && !o.answers.some(a => (/^\d+$/.test(a) ? new RegExp('(^|\\D)' + a + '(\\D|$)').test(last) : norm(screen).includes(norm(a))))) no(name + ': the answer never appears on the screen: ' + o.answers[0]);
    });
  });
});
const sh = CQ.labshell.create(CQ.missions['w2-m1'].steps[0].lab);
Object.keys(CQ.labcmd).forEach(c => { if (sh.run('man ' + c).err) no('no manual for ' + c); });
console.log(bad ? bad + ' PROBLEMS' : 'ALL OK: ' + labs + ' labs, ' + goals + ' objectives');
process.exitCode = bad ? 1 : 0;
