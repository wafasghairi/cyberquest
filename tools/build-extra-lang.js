/* Translations for texts outside the missions: glossary terms, Real Lab guides, badges, alerts and
   practice notes.
     node tools/build-extra-lang.js                    prints the English texts, numbered
     node tools/build-extra-lang.js fr translations    builds data/lang/extra-fr.js
   The translation file has lines "<number>|<translation>" and "t:<key>|<term>|<definition>". */
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
require(path.join(root, 'tests/load.js'));

const list = [];
const add = s => { if (s && /[A-Za-z]/.test(s) && !list.includes(s)) list.push(s); };
CQ.data.guides.forEach(g => {
  ['title', 'time', 'install', 'when', 'goal', 'note', 'undo'].forEach(k => add(g[k]));
  g.steps.forEach(s => { ['title', 'where', 'text', 'expect', 'fail'].forEach(k => add(s[k])); (s.links || []).forEach(l => add(l.name)); });
});
CQ.data.badges.forEach(b => { add(b.name); add(b.desc); });
CQ.data.alerts.forEach(a => add(a.text));
CQ.data.worlds.forEach(w => (w.practice || []).forEach(p => add(p.what)));

const [lang, file] = process.argv.slice(2);
if (!lang) { list.forEach((s, i) => console.log((i + 1) + '|' + s)); process.exit(0); }
const dict = {}, bad = [];
fs.readFileSync(file, 'utf8').split(/\r?\n/).forEach(line => {
  if (!line.trim()) return;
  let m = /^t:([a-z0-9-]+)\|([^|]+)\|(.+)$/.exec(line);
  if (m) { if (!CQ.data.terms[m[1]]) bad.push('unknown term ' + m[1]); dict['term:' + m[1]] = m[2]; dict['def:' + m[1]] = m[3]; return; }
  m = /^(\d+)\|(.*)$/.exec(line);
  if (!m || !list[m[1] - 1]) { bad.push(line.slice(0, 60)); return; }
  dict[list[m[1] - 1]] = m[2];
});
list.forEach((s, i) => { if (dict[s] === undefined) bad.push('missing ' + (i + 1)); });
if (bad.length) { console.error('Problems:\n' + bad.join('\n')); process.exit(1); }
fs.writeFileSync(path.join(root, 'data/lang/extra-' + lang + '.js'),
  '/* Glossary, guide, badge, alert and practice texts: ' + lang + '. Built by tools/build-extra-lang.js. */\n' +
  'CQ.addMissionText && CQ.addMissionText(' + JSON.stringify(lang) + ', [], ' + JSON.stringify(dict, null, 1) + ');\n');
console.log('data/lang/extra-' + lang + '.js: ' + Object.keys(dict).length + ' entries');
