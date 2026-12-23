/* Checks the Bash interpreter, rights, SUID, sudo, cron and keys. Run: node tests/bash.js */
require('./load.js');
let bad = 0;
const lab = { scope: ['10.0.0.0/24'], start: { host: 'a', user: 'amy' }, hosts: {
  a: { hostname: 'box', mac: '02:00:00:00:00:01', ifaces: [{ name: 'eth0', ip: '10.0.0.1/24' }], users: { amy: { uid: 1000, password: 'pw', groups: ['web'] }, bob: { uid: 1001, password: 'bobpw' } },
    files: [
      { path: '/home/amy/n.txt', owner: 'amy', text: '3\n1\n2\n' }, { path: '/home/amy/a b.txt', owner: 'amy', text: 'space\n' },
      { path: '/home/amy/s.sh', owner: 'amy', mode: '755', text: '#!/bin/bash\n# count\nsum=0\nwhile read -r n; do\n  sum=$((sum + n))\ndone < n.txt\necho "sum=$sum first=$1 all=$#"\nif [ "$sum" -gt 5 ]; then echo big; else echo small; fi\nexit 3\n' },
      { path: '/root/secret', mode: '600', text: 'TOP\n' }, { path: '/srv/web/page', group: 'web', mode: '640', text: 'web\n' }, { path: '/home/bob/p', owner: 'bob', mode: '600', text: 'bob\n' },
      { path: '/usr/bin/find', bin: 'find', mode: '4755' }, { path: '/usr/bin/tool', program: 'backup-now', strings: 'backup-now\n', mode: '4755' }, { path: '/opt/job.sh', mode: '777', text: '#!/bin/sh\necho hi\n' },
      { path: '/etc/crontab', text: '* * * * * root /opt/job.sh\n' }, { path: '/etc/sudoers.d/amy', mode: '440', text: 'amy ALL=(root) NOPASSWD: /usr/bin/less /srv/web/*\namy ALL=(bob) /usr/bin/cat /home/bob/p\n' }
    ] },
  b: { hostname: 'far', mac: '02:00:00:00:00:02', ifaces: [{ name: 'eth0', ip: '10.0.0.2/24' }], users: { root: { password: 'toor' }, amy: { password: 'far', sudo: true } }, services: [{ port: 22, name: 'ssh', ssh: true, unit: 'ssh', conf: '/etc/ssh/sshd_config' }], files: [{ path: '/etc/ssh/sshd_config', text: '#PasswordAuthentication yes\nPermitRootLogin yes\n' }] }
}, objectives: [] };
let sh;
const T = (l, want, code) => { const r = sh.ask ? sh.answer(l) : sh.run(l), got = r.out + r.err + (sh.ask ? sh.ask.text : ''); const ok = want === undefined || (want instanceof RegExp ? want.test(got) : got === want); if (!ok || (code !== undefined && r.code !== code)) { bad++; console.log('FAIL ' + l + '\n  wanted ' + want + '\n  got    ' + JSON.stringify(got)); } };
const fresh = () => { sh = CQ.labshell.create(lab); };
fresh();
T('x=5; echo "$x $((x * 2 + 1)) ${x}a \'$x\'"', "5 11 5a '5'\n"); T("echo '$x' \\$x", '$x $x\n'); T('for f in *.txt; do echo "[$f]"; done', '[a b.txt]\n[n.txt]\n'); T('for i in 1 2 3; do if [ $i -eq 2 ]; then continue; fi; echo $i; done', '1\n3\n');
T('./s.sh one two', 'sum=6 first=one all=2\nbig\n', 3); T('sum=1; bash s.sh; echo $sum', /sum=6[\s\S]*\n1\n$/); T('cat n.txt | while read -r l; do echo "<$l>"; done', '<3>\n<1>\n<2>\n'); T('n=$(sort -n n.txt | head -n 1); echo $n', '1\n');
T('false || echo no; true && echo yes; grep -q 9 n.txt || echo none', 'no\nyes\nnone\n'); T('for i in 1 2 3; do echo $i; if [ $i = 2 ]; then break; fi; done', '1\n2\n'); T('i=0; while [ $i -lt 3 ]; do i=$((i+1)); done; echo $i', '3\n'); T('while true; do :; done', /endless/); T('if [ 1 -eq 1 ]; then echo a', /"fi" is missing/); T('echo "a', /quote/); T('ls | ', /missing/);
T('cat nope 2>/dev/null; echo $?', '1\n'); T('cat nope n.txt > o 2>&1; wc -l o', '4 o\n'); T('echo hi > a.x && cat < a.x', 'hi\n'); T('echo a b   c', 'a b c\n'); T('v="a   b"; echo $v; echo "$v"', 'a b\na   b\n'); T('echo {} \\; # comment', '{} ;\n'); T('cd /tmp && pwd; cd', '/tmp\n'); T('ls ~/n.txt', '/home/amy/n.txt\n');
T('cat /srv/web/page', 'web\n'); T('cat /home/bob/p', /denied/); T('chmod 777 /srv/web/page', /not permitted/); T('touch /tmp/z; ls -l /tmp/z', /-rw-r--r-- amy/); T('chmod u+x,o-r /tmp/z; stat /tmp/z', /0744|0740/);
T('cat /root/secret', /denied/); T('ls -l /usr/bin/find', /-rwsr-xr-x root/); T('find / -perm -4000 2>/dev/null', '/usr/bin/find\n/usr/bin/tool\n'); T('find /root/secret -exec cat {} \\;', 'TOP\n'); T('whoami', 'amy\n');
T('find . -maxdepth 0 -exec /bin/sh \\;'); T('whoami', 'amy\n'); T('exit'); T('find . -maxdepth 0 -exec /bin/sh -p \\;'); T('whoami; id', /^root\n/); T('cat /root/secret', 'TOP\n'); T('exit', 'exit\n'); T('whoami', 'amy\n');
T('/usr/bin/tool', /backup-now/); T("echo 'cat /root/secret' > /tmp/backup-now; chmod +x /tmp/backup-now; PATH=/tmp:$PATH /usr/bin/tool", 'TOP\n'); T('/usr/bin/tool', /not found/);
T('sudo -l', /less \/srv/); T('sudo cat /root/secret', /not allowed/); T('sudo less /srv/web/page', /quit/); T('!sh'); T('whoami', 'root\n'); T('exit'); T('sudo -u bob cat /home/bob/p', /password for amy/); T('pw', 'bob\n');
T('su bob', 'Password: '); T('bobpw'); T('whoami', 'bob\n'); T('exit'); T('echo "cp /root/secret /tmp/s; chmod 644 /tmp/s" >> /opt/job.sh; sleep 60; cat /tmp/s', 'TOP\n');
T('ssh root@10.0.0.2', /yes/); T('yes', /password/); T('toor', /Welcome/); T('exit'); T('ssh-keygen', /saved/); T('ssh-copy-id amy@10.0.0.2'); T('far', /added: 1/); T('ssh amy@10.0.0.2', /Welcome/);
T("sudo sed -i 's/^#PasswordAuthentication yes/PasswordAuthentication no/; ' /etc/ssh/sshd_config", /sed/); T("sudo sed -i 's/^#PasswordAuthentication yes/PasswordAuthentication no/' /etc/ssh/sshd_config", ''); T("sudo sed -i 's/^PermitRootLogin yes/PermitRootLogin no/' /etc/ssh/sshd_config"); T('exit'); T('ssh root@10.0.0.2', /password/); sh.ask = null; T('ssh amy@10.0.0.2'); T('sudo systemctl restart ssh', ''); T('exit'); T('ssh root@10.0.0.2', /denied \(publickey\)/); T('ssh amy@10.0.0.2', /Welcome/); T('exit');
T('cp .ssh/id_ed25519 k; chmod 644 k; ssh -i k amy@10.0.0.2', /UNPROTECTED/); T('mkdir -p a/b/c; mv n.txt a/b; ls a/b', 'c/  n.txt\n'); T('rm a', /Is a directory/); T('rm -r a; ls a', /No such/); T('rm -rf /', /dangerous/); T('echo x | grep -c y', '0\n', 1); T('grep -o "[0-9]" s.sh | sort -u | head -2', /^\d\n\d\n$/);
console.log(bad ? bad + ' FAILED' : 'ALL OK');
process.exitCode = bad ? 1 : 0;
