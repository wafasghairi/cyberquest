/* Loads the game data and the lab engine in Node, in the same order as index.html. */
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
globalThis.CQ = { data: {}, missions: {}, games: {}, addMission(m) { CQ.missions[m.id] = m; globalThis.M = m; } };
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
[...html.matchAll(/<script src="([^"]+)"/g)].map(x => x[1]).filter(f => /^(data\/|js\/lab\/|js\/sha256)/.test(f)).forEach(f => require(path.join(root, f)));
CQ.data.worlds.forEach(w => w.missions.forEach(m => require(path.join(root, 'data/missions', m.file))));
