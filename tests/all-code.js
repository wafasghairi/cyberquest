/* Runs every Python and SQL task with your local Python: the start code must fail, the solution must pass. node tests/all-code.js */
require('./load.js');
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
globalThis.CQ.harness = '';
require('../js/code/harness.js');
let bad = 0, n = 0;
const jobs = [];
Object.values(CQ.missions).forEach(m => m.steps.filter(s => s.type === 'code').forEach(s => s.tasks.forEach(t => {
  const base = s.lang === 'sql' ? { lang: 'sql', setup: t.setup || s.setup, hidden: t.hidden || s.hidden, solution: t.solution, ordered: t.ordered } : { lang: 'python', files: Object.assign({}, s.files, t.files), tests: t.tests };
  const name = m.id + ' ' + t.title;
  if (!t.solution || !t.hints || t.hints.length < 2 || (s.lang !== 'sql' && !t.tests)) { bad++; console.log('  PROBLEM ' + name + ': solution, tests or hints missing'); return; }
  jobs.push({ name, want: false, job: Object.assign({ code: t.start || (s.lang === 'sql' ? '' : 'pass') }, base) }, { name, want: true, job: Object.assign({ code: t.solution }, base) });
  n++;
})));
const file = path.join(require('os').tmpdir(), 'cq_harness_test.py');
fs.writeFileSync(file, CQ.harness + '\nimport sys\nfor j in json.loads(sys.stdin.buffer.read().decode("utf-8")):\n    print(json.dumps(json.loads(cq_run(json.dumps(j)))))\n');
const r = spawnSync('python', ['-I', '-X', 'utf8', file], { input: JSON.stringify(jobs.map(j => j.job)), encoding: 'utf8', maxBuffer: 1e8 });
fs.unlinkSync(file);
if (r.status !== 0) { console.log(r.stderr.slice(-800)); process.exit(1); }
r.stdout.trim().split('\n').forEach((l, i) => { const x = JSON.parse(l), j = jobs[i]; if (x.ok !== j.want) { bad++; console.log('  PROBLEM ' + j.name + (j.want ? ': the solution fails: ' + x.message + ' ' + x.err + '\n   printed: ' + x.out.slice(0, 200) : ': the start code already passes')); } });
console.log(bad ? bad + ' PROBLEMS' : 'ALL OK: ' + n + ' code tasks');
process.exitCode = bad ? 1 : 0;
