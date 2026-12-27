/* Lists the texts of a world's missions that can be translated (for data/lang/w<N>-<lang>.js).
   Usage: node tools/mission-texts.js 1            -> numbered English texts
          node tools/mission-texts.js 1 fr          -> the texts still missing in French
   Values the game checks or that must stay exact are never listed: see SKIP in js/mission-i18n.js. */
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
require(path.join(root, 'tests/load.js')); // all data and lab machines, as index.html loads them
CQ.lang = {};
require(path.join(root, 'js/mission-i18n.js'));
const n = Number(process.argv[2] || 1), lang = process.argv[3];
const w = CQ.data.worlds.find(x => x.n === n);
const f = path.join(root, 'data/lang/w' + n + '-' + lang + '.js');
if (lang && fs.existsSync(f)) require(f);
const list = CQ.missionI18n.texts(w.missions.map(m => CQ.missions[m.id]));
const have = lang ? ((CQ.missionText[lang] || {}).dict || {}) : {};
let i = 0;
list.forEach(s => { i++; if (!lang || have[s] === undefined) console.log(i + '|' + s); });
