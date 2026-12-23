/* Checks every SIEM question: the shown solution must give the wanted answer. node tests/all-siem.js */
require('./load.js');
let bad = 0, n = 0;
// A tiny copy of the query engine, kept in step with js/games/siem.js.
function run(step, q) {
  let data = step.events.slice();
  const parts = q.split('|').map(s => s.trim()); const search = parts.shift() || '';
  (search.match(/(?:[^\s"]+|"[^"]*")+/g) || []).forEach(tok => {
    const m = /^(\w+)(!?=)(.*)$/.exec(tok);
    if (m) { const f = m[1], neg = m[2] === '!=', raw = m[3].replace(/"/g, ''), re = raw.includes('*') ? new RegExp('^' + raw.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$', 'i') : null;
      data = data.filter(e => { const v = String(e[f] ?? ''); const hit = re ? re.test(v) : v.toLowerCase() === raw.toLowerCase(); return neg ? !hit : hit; }); }
    else { const t = tok.replace(/"/g, '').toLowerCase(); data = data.filter(e => Object.values(e).some(v => String(v).toLowerCase().includes(t))); }
  });
  parts.forEach(p => { let m;
    if (m = /^stats count by (\w+)$/.exec(p)) { const by = {}; data.forEach(e => by[e[m[1]]] = (by[e[m[1]]] || 0) + 1); data = Object.keys(by).map(k => ({ [m[1]]: k, count: by[k] })); }
    else if (m = /^(top|rare) (\w+)$/.exec(p)) { const by = {}; data.forEach(e => by[e[m[2]]] = (by[e[m[2]]] || 0) + 1); data = Object.keys(by).map(k => ({ [m[2]]: k, count: by[k] })).sort((a, b) => m[1] === 'top' ? b.count - a.count : a.count - b.count); }
    else if (m = /^sort (-?)(\w+)$/.exec(p)) { const k = m[2], d = m[1] ? -1 : 1; data.sort((a, b) => { const x = a[k], y = b[k]; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * d; }); }
    else if (m = /^head (\d+)$/.exec(p)) data = data.slice(0, +m[1]);
    else if (m = /^where count ?([<>]=?) ?(\d+)$/.exec(p)) data = data.filter(e => { const c = e.count, nn = +m[2]; return m[1] === '>' ? c > nn : m[1] === '<' ? c < nn : m[1] === '>=' ? c >= nn : c <= nn; });
    else if (m = /^table (.+)$/.exec(p)) {}
    else if (p) throw new Error('bad pipe: ' + p);
  });
  return data;
}
Object.values(CQ.missions).forEach(m => m.steps.filter(s => s.type === 'siem').forEach(s => s.questions.forEach(q => {
  n++; const name = m.id + ': ' + (q.title || q.q.slice(0, 40));
  const sol = q.solution || (q.hints && (q.hints[1].match(/`([^`]+)`/) || [])[1]);
  if (!sol) { bad++; console.log('  PROBLEM ' + name + ': no solution/hint query'); return; }
  if (q.needParts && !q.needParts.every(p => sol.replace(/\s+/g, ' ').includes(p))) { bad++; console.log('  PROBLEM ' + name + ': solution misses a needed part'); return; }
  let r; try { r = run(s, sol); } catch (e) { bad++; console.log('  PROBLEM ' + name + ': solution errors: ' + e.message); return; }
  if (q.count !== undefined) { if (r.length !== q.count) { bad++; console.log('  PROBLEM ' + name + ': solution gives ' + r.length + ' rows, want ' + q.count); } return; }
  const flat = r.flatMap(e => Object.values(e).map(String));
  if (!flat.includes(String(q.answer)) || r.length > (q.within || 1)) { bad++; console.log('  PROBLEM ' + name + ': solution gives ' + r.length + ' rows, answer ' + (flat.includes(String(q.answer)) ? 'present' : 'MISSING')); }
})));
console.log(bad ? bad + ' PROBLEMS' : 'ALL OK: ' + n + ' SIEM questions');
process.exitCode = bad ? 1 : 0;
