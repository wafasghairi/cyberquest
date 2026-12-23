/* Checks routing, firewall and the Subnets lab without a browser. Run from the project folder: node tests/lab-subnets.js */
const assert = require('assert'); 
require('./load.js'); globalThis.M = CQ.missions['w2-m2'];
const step = M.steps.find(s => s.type === 'lab'), lab = step.lab, O = lab.objectives;
let sh;
const fresh = () => { sh = CQ.labshell.create(lab); };
const T = (l, re) => { const r = sh.ask ? sh.answer(l) : sh.run(l); const t = r.out + r.err + (sh.ask ? sh.ask.text : ''); if (re && !re.test(t)) { console.log('FAIL', l, 'expected', re, '\n' + t); process.exitCode = 1; } return t; };
const at = h => assert.equal(sh.at.host.hostname, h);
const fix = o => O[o].solve.forEach(c => { const r = sh.exec(c[0], c[1]); assert(!r.err, c[1] + ': ' + r.err); });

// The intended way
fresh();
T('ipcalc 10.20.0.0/26', /Hosts\/Net:\s+62/); T('ping -c 2 10.20.0.140', /100% packet loss/); T('ping -c 2 10.20.0.150', /0% packet loss/);
T('traceroute 10.20.0.140', /10\.20\.0\.65[\s\S]*\* \* \*/); T('ssh 10.20.0.140', /No route to host/);
assert(O[3].check(sh.net)); T('ssh 10.20.0.65', /yes\/no/); T('yes', /administrator/); at('hf-gw-01'); T('ip a', /eth2[\s\S]*10\.20\.0\.129\/26/);
T('ssh 10.20.0.140'); T('yes'); at('hf-prn-01'); T('ip a', /10\.20\.0\.140\/24/); T('ip addr add 10.20.0.140/26 dev eth0', /not permitted/);
T('sudo ip addr add 10.20.0.140/26 dev eth0', /^$/); assert(/still set/.test(O[3].check(sh.net))); T('sudo ip addr del 10.20.0.140/24 dev eth0', /^$/); at('hf-prn-01'); assert.equal(O[3].check(sh.net), '');
T('exit'); T('exit'); at('hf-scan-01'); T('ping -c 1 10.20.0.140', / 0% packet loss/); T('ssh 10.20.0.150'); T('yes'); at('hf-tab-01'); T('nmap 10.20.0.30', /5432\/tcp open/); T('exit');
T('ssh 10.20.0.65'); T('iptables -S', /must be root/); T('sudo iptables -S', /-P FORWARD ACCEPT/);
T('sudo iptables -A FORWARD -s 10.20.0.128/26 -d 10.20.0.0/26 -j DROP', /^$/); assert(/label/.test(O[5].check(sh.net)), O[5].check(sh.net));
T('sudo iptables -A FORWARD -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT'); assert(/label/.test(O[5].check(sh.net)), 'order must matter');
T('sudo iptables -L --line-numbers', /1\s+DROP[\s\S]*2\s+ACCEPT/); T('sudo iptables -D FORWARD 2'); T('sudo iptables -I FORWARD 1 -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT'); assert.equal(O[5].check(sh.net), '');
T('sudo iptables-save > /etc/iptables/rules.v4', /Permission denied/); assert(O[6].check(sh.net)); T('sudo iptables-save | sudo tee /etc/iptables/rules.v4', /COMMIT/); assert.equal(O[6].check(sh.net), '');
T('exit'); T('ssh 10.20.0.150'); T('nc -v 10.20.0.30 5432', /timed out/); T('nmap -p 5432 10.20.0.30', /seems down/); T('exit');

// Mistakes a player can make
fresh(); T('ssh 10.20.0.65'); T('yes'); T('ssh 10.20.0.140'); T('yes'); T('sudo ip addr del 10.20.0.140/24 dev eth0', /Broken pipe/); at('hf-gw-01'); assert(O[3].check(sh.net)); T('sudo iptables -P FORWARD DROP'); at('hf-gw-01'); assert(/too much/.test(O[5].check(sh.net)));
fresh(); T('sudo iptables -S', /not in the sudoers/); T('ssh 10.20.0.150'); T('yes'); sh.exec('gw', 'iptables -P FORWARD DROP'); T('pwd', /Broken pipe/); at('hf-scan-01');
fresh(); T('ssh 10.20.0.65'); T('yes'); T('sudo iptables -A FORWARD -s 10.20.0.140/26 -j DROP'); T('sudo iptables -S', /-s 10\.20\.0\.128\/26/); T('sudo iptables -A INPUT -j DROP', /only the FORWARD/); T('sudo iptables -A FORWARD --dport 22 -j DROP', /needs -p tcp/); T('sudo iptables -A FORWARD -s x -j DROP', /not a valid/); T('sudo iptables', /say what to do/); T('sudo', /give a command/); T('echo x | sudo tee /etc/y && cat /etc/y', /x/);
// One port only
fresh(); fix(3); sh.exec('gw', 'iptables -A FORWARD -s 10.20.0.128/26 -p tcp --dport 5432 -j DROP'); T('ssh 10.20.0.150'); T('yes'); T('nmap 10.20.0.30', /22\/tcp open/); T('nmap -p 22,5432 10.20.0.30', /5432\/tcp filtered/); T('ping -c 1 10.20.0.30', / 0% packet loss/);
// "Show answer" and Reset work, labs do not leak into each other
fresh(); assert(O[5].check(sh.net)); [3, 5, 6].forEach(fix); [3, 5, 6].forEach(i => assert.equal(O[i].check(sh.net), '')); fresh(); assert(O[3].check(sh.net));
const keys = [...JSON.stringify(M).matchAll(/\[\[([a-z0-9-]+)/g)].map(x => x[1]); assert.deepEqual(keys.filter(k => !CQ.data.terms[k]), []);
sh.run('exit'); Object.keys(CQ.labcmd).forEach(c => assert(!sh.run('man ' + c).err, c));
console.log(process.exitCode ? 'SOME FAILED' : 'ALL OK');
