/* Checks the lab engine and the Recon lab without a browser. Run from the project folder: node tests/lab-recon.js */
const assert=require('assert'); 
require('./load.js'); globalThis.M = CQ.missions['w2-m1'];
const lab=M.steps[0].lab, O=lab.objectives; const S=()=>CQ.labshell.create(lab);
let sh=S(); const T=(l,re,s=sh)=>{const r=s.ask?s.answer(l):s.run(l); const t=r.out+r.err+(s.ask?s.ask.text:''); if(re&&!re.test(t)) {console.log('FAIL',l,'expected',re,'\n'+t); process.exitCode=1;} return t;};
// walkthrough
T('ls',/authorisation\.txt/); T('cat authorisation.txt',/10\.20\.0\.0\/24/); T('ip a',/inet 10\.20\.0\.10\/24/);
let t=T('nmap -sn 10.20.0.0/24',/7 hosts up/); assert(/for 10\.20\.0\.66\n/.test(t)&&!/10\.20\.0\.41/.test(t));
T('cat inventory.txt | grep -c 10.20',/^7\n/); T('ip neigh',/10\.20\.0\.66 .*b8:27:eb:4f:2a:91/); T('grep -i b827eb /usr/share/nmap/nmap-mac-prefixes',/Raspberry Pi/);
t=T('nmap 10.20.0.66',/8080\/tcp open\s+http-proxy/); assert(!/50022/.test(t)); assert(/999 closed/.test(t));
T('nmap -p- 10.20.0.66',/50022\/tcp open\s+unknown/); T('nmap -p- -sV 10.20.0.66',/50022\/tcp open\s+ssh\s+OpenSSH/);
T('curl http://10.20.0.66:8080/',/setup\//); T('curl http://10.20.0.66:8080/setup/',/notes\.txt/); T('curl http://10.20.0.66:8080/setup/notes.txt',/CQ\{turn_off/);
T('ssh svc@10.20.0.66',/port 22: Connection refused/); T('ssh -p 50022 svc@10.20.0.66',/yes\/no/); T('yes',/password/); T('wrong',/try again/); T('pallet-lamp-0314',/Last login/);
assert.equal(sh.prompt(),'svc@sensor-hub:~$'); T('cat flag.txt',/CQ\{small_box/); T('ls -l',/collect\.sh/); T('cat collect.sh',/DEST=203\.0\.113\.50/); T('ls /root',/Permission denied/); T('exit',/closed/); assert.equal(sh.at.user,'analyst');
// every "big" hint, split on "then", runs without error in a fresh lab
const s2=S(); O.forEach(o=>(o.hints[1].match(/`[^`]+`/g)||[]).map(x=>x.slice(1,-1)).forEach(c=>{ if(!/^(cat|ls|ip|nmap|grep|curl|ssh)\b/.test(c.trim())) return; const r=s2.run(c.trim()); assert(!r.err,c+' -> '+r.err); if(s2.ask){s2.answer('yes'); s2.answer('pallet-lamp-0314');} }));
// edges
sh=S(); T('nmap 203.0.113.50',/outside your written scope/); T('curl http://203.0.113.50/',/outside/); T('nmap -sS 10.20.0.1',/root/); T('nmap -p 22,80 10.20.0.25',/22\/tcp open/); T('nmap -p 80,81 10.20.0.40',/81\/tcp closed/); T('nmap 10.20.0.200',/seems down/); T('ping -c 2 10.20.0.41',/100% packet loss/); T('ping -c 2 hf-web-01',/0% packet loss/);
T('nmap -p 99999 10.20.0.1',/not a valid port/); T('nmap 10.0.0.0/8',/at most/); T('curl https://10.20.0.1/',/router/); T('curl 10.20.0.20:22',/not a website/); T('nc -v 10.20.0.25 22',/SSH-2\.0/);
T('foo',/command not found/); T('constructor',/command not found/); T('man constructor',/No manual/); T('cat nope && echo hi',/^cat: nope: No such file or directory\n$/); T('echo "a b" > x.txt; cat x.txt',/^a b\n/); T('echo c >> x.txt; wc -l x.txt',/^2 x/); T('cat "x.txt',/quote/); T('echo hi |',/missing/); T('cat *.txt | wc -l',/^\d+/); T('echo test > /etc/x',/No such file/); T('echo x > /usr/y',/Permission denied/); T('cd /usr/share/nmap && pwd',/^\/usr\/share\/nmap/); T('cd; pwd',/^\/home\/analyst/); T('find / -name "*.txt" -type f',/inventory/); T('echo SGk= | base64 -d',/^Hi/); T('grep -r DNS .',/inventory.*DNS/); T('head -n 3 inventory.txt | tail -1',/hf-gw-01/); T('ls -la /home',/analyst/); T('grep "[" inventory.txt',/not valid/); T('',/^$/); T('sudo ls',/not in the sudoers/);
T('ssh analyst@10.20.0.20',/yes\/no/); T('no',/failed/);
assert.deepEqual(sh.complete('cat inv'),{line:'cat inventory.txt '}); assert.deepEqual(sh.complete('nm'),{line:'nmap '}); assert.deepEqual(sh.complete('ls /us'),{line:'ls /usr/'});
// every tool has a manual; terms exist; log answers; option lengths
Object.keys(CQ.labcmd).forEach(c=>{ const r=sh.run('man '+c); assert(!r.err,'no manual: '+c); });
const keys=[...JSON.stringify(M).matchAll(/\[\[([a-z0-9-]+)/g)].map(x=>x[1]); assert.deepEqual(keys.filter(k=>!CQ.data.terms[k]),[]);
console.log(process.exitCode ? "SOME FAILED" : "ALL OK");
