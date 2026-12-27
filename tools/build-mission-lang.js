/* Builds data/lang/w<N>-<lang>.js from a numbered translation file.
   Usage: node tools/build-mission-lang.js 1 fr translations.txt
   The file has one line per text: "<number>|<translation>", numbers from `node tools/mission-texts.js 1`,
   plus glossary lines "t:<key>|<term>|<definition>". Lines left out stay in English. */
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
globalThis.CQ = { data: {}, missions: {}, games: {}, lang: {}, addMission(m) { CQ.missions[m.id] = m; } };
require(path.join(root, 'data/worlds.js'));
require(path.join(root, 'js/mission-i18n.js'));
const [n, lang, file] = [Number(process.argv[2]), process.argv[3], process.argv[4]];
const w = CQ.data.worlds.find(x => x.n === n);
w.missions.forEach(m => require(path.join(root, 'data/missions', m.file)));
const list = CQ.missionI18n.texts(w.missions.map(m => CQ.missions[m.id]));
const dict = {};
const bad = [];
fs.readFileSync(file, 'utf8').split(/\r?\n/).forEach(line => {
  if (!line.trim()) return;
  let m = /^t:([a-z0-9-]+)\|([^|]+)\|(.+)$/.exec(line);
  if (m) { dict['term:' + m[1]] = m[2]; dict['def:' + m[1]] = m[3]; return; }
  m = /^(\d+)\|(.*)$/.exec(line);
  if (!m || !list[m[1] - 1]) { bad.push(line.slice(0, 60)); return; }
  const en = list[m[1] - 1];
  // The glossary links must survive: same [[key]]s in the translation as in the English text.
  const keys = s => [...s.matchAll(/\[\[([a-z0-9-]+)/g)].map(x => x[1]).sort().join(',');
  if (keys(en) !== keys(m[2])) bad.push(m[1] + ' glossary links differ');
  dict[en] = m[2];
});
if (bad.length) { console.error('Problems:\n' + bad.join('\n')); process.exit(1); }
const ids = w.missions.map(m => m.id);
const out = '/* World ' + n + ' mission texts: ' + lang + '. Built by tools/build-mission-lang.js. */\n' +
  'CQ.addMissionText && CQ.addMissionText(' + JSON.stringify(lang) + ', ' + JSON.stringify(ids) + ', ' + JSON.stringify(dict, null, 1) + ');\n';
fs.writeFileSync(path.join(root, 'data/lang/w' + n + '-' + lang + '.js'), out);
console.log('data/lang/w' + n + '-' + lang + '.js: ' + Object.keys(dict).length + ' texts');
