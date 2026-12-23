/* World 3, Mission 4: Borrowed Crown (medium lab): sudo mistakes */
(() => {
  const H = CQ.halcyon, f = H.file, RULES = '/etc/sudoers.d/helpdesk';
  CQ.addMission({
    id: 'w3-m4', world: 3, code: 'M4', level: 'Medium lab', title: 'Borrowed Crown', xp: 300, minutes: 45,
    briefing: { from: 'Ops Lead Sam', lines: [
      'On Linux one account may do everything: [[root]]. Normal users can borrow this power for single commands with [[sudo]].',
      'On hf-ops-01 the helpdesk got two such commands, "only for reading". I have a bad feeling.',
      'You get the account of a trainee, lea. Show me if she could become root. Then repair it so that she can still work.',
      'You have permission for this [[simulation|simulated]] machine. Becoming root on a real system without permission is a crime.'
    ] },
    steps: [
      { type: 'lab', title: 'From trainee to root', intro: 'You are logged in as lea on hf-ops-01. She has no secrets and no special groups. The password of lea is parcel-green-6.',
        lab: { scope: ['10.20.0.0/24'], start: { host: 'ops', user: 'lea' },
          hosts: { ops: H.server('hf-ops-01', '10.20.0.38', { users: { lea: { uid: 1020, password: 'parcel-green-6' }, analyst: H.analyst({ sudo: true, password: 'quay-orange-81' }), tom: { uid: 1002 } },
            files: [
              f(RULES, '# helpdesk may read the application log and search old backups\nlea ALL=(root) NOPASSWD: /usr/bin/less /var/log/shop/app.log\nlea ALL=(root) NOPASSWD: /usr/bin/find /backup *\n', 'root', '440'), f('/etc/sudoers.d/admins', 'tom ALL=(ALL) ALL\n', 'root', '440'),
              f('/var/log/shop/app.log', 'Mar 20 08:00:01 shop started\nMar 20 08:14:22 order 7781 failed: address missing\nMar 20 09:02:10 order 7790 ok\nMar 20 09:40:51 order 7794 failed: address missing\n', 'root', '640', 'adm'), { path: '/var/log/shop', dir: true, owner: 'root', group: 'adm', mode: '750' },
              f('/backup/2026-03-18.txt', 'orders 7600-7700\n', 'root', '600'), f('/backup/2026-03-19.txt', 'orders 7701-7780\n', 'root', '600'), { path: '/backup', dir: true, mode: '700' },
              f('/root/flag1.txt', 'FLAG 1: CQ{a_reader_can_open_a_shell}\n', 'root', '600'), f('/root/flag2.txt', 'FLAG 2: CQ{find_can_do_more_than_find}\n', 'root', '600'),
              f('/var/log/auth.log', 'Mar 17 09:12:40 hf-ops-01 sudo: lea : COMMAND=/usr/bin/less /var/log/shop/app.log\nMar 18 09:05:11 hf-ops-01 sudo: lea : COMMAND=/usr/bin/less /var/log/shop/app.log\nMar 19 23:48:02 hf-ops-01 sshd: Accepted password for lea from 203.0.113.88\nMar 19 23:49:30 hf-ops-01 sudo: lea : COMMAND=/usr/bin/find /backup -exec /bin/sh ;\nMar 20 08:58:17 hf-ops-01 sudo: lea : COMMAND=/usr/bin/less /var/log/shop/app.log\n', 'root', '640', 'adm')
            ] }) },
          objectives: [
            { title: 'What may I borrow?', text: 'Which command lets lea search below /backup as root? Give the full path of the program.', learn: '`sudo -l` lists what you may run. It is the first command of every attacker on a Linux machine, and of every auditor.',
              answers: ['/usr/bin/find'], why: 'find with a star behind it: lea may add any options she likes. Remember which options find has.', hints: ['sudo with a small L.', '`sudo -l`'] },
            { title: 'Escape from the reader', text: 'Start with the other command: open the log with less as root. From inside, get a root shell and read /root/flag1.txt.', learn: '`less` can start other programs: `!COMMAND` runs a command, and `!sh` opens a shell. If less runs as root, so does the shell. `whoami` tells you who you are.', flag: true, answers: ['CQ{a_reader_can_open_a_shell}'],
              why: 'The rule said "may read a file" and meant "may be root". Many harmless programs have such side doors. The free list GTFOBins collects them.', hints: ['Run exactly the command from sudo -l with sudo in front. When less waits, type !sh and press Enter.', '`sudo less /var/log/shop/app.log`, inside less type !sh and press Enter, then `cat /root/flag1.txt`'], reply: ['!sh'] },
            { title: 'A search with side effects', text: 'Leave the root shell. Now do it with the second command: let find read /root/flag2.txt for you.', learn: 'You used `-exec COMMAND \\;` in the manual of find: it runs a command for every result. Which user runs it when find was started with sudo?', flag: true, answers: ['CQ{find_can_do_more_than_find}'],
              why: 'You did not even need a shell: every command after -exec runs as root. A star in a sudo rule is almost always a mistake.', hints: ['The command must start with find /backup. Add -maxdepth 0 so that it runs once, then -exec cat ... \\;', '`exit` then `sudo find /backup -maxdepth 0 -exec cat /root/flag2.txt \\;`'] },
            { title: 'Was it only us?', text: 'Become the administrator tom? No: use your own analyst account for the investigation. Look into /var/log/auth.log. From which address did somebody else use this trick?', learn: '`su analyst` changes the user. For this lab the password of analyst is quay-orange-81. The log shows every sudo command.', answers: ['203.0.113.88'], reply: ['quay-orange-81'],
              why: '203.0.113.88, the address from the web log, at 23:49. The attacker had the password of lea and was root 88 seconds after the login. Now you know that this machine is lost: it must be rebuilt.', hints: ['Look for the command with -exec, and for the login just before it.', '`su analyst` then `sudo grep -B1 exec /var/log/auth.log`'] },
            { title: 'Take the crown back', text: 'Repair it: lea must have NO sudo rights any more, but she must still be able to read /var/log/shop/app.log for her work. tom keeps his rights.', learn: 'She does not need root to read a log. The log belongs to the group adm, so put her into that group: `sudo usermod -aG GROUP USER`. Then remove the rule file or its lines.',
              check: net => { const h = net.hosts.ops; return CQ.labsudo(h, 'lea').length ? 'lea still has sudo rules: ' + CQ.labsudo(h, 'lea').map(r => r.cmd).join(', ') : !CQ.labfs.can(h, 'lea', '/var/log/shop/app.log', 4) ? 'No sudo any more, but lea can no longer read the log and cannot work. Which group may read it?' : CQ.labfs.can(h, 'lea', '/var/log/shop/app.log', 2) ? 'lea can now even change the log. Reading is enough.' : !CQ.labsudo(h, 'tom').length ? 'tom lost his rights too. Press Reset machines.' : /[4567]$/.test(h.fs['/var/log/shop/app.log'].mode) ? 'Now everybody can read the log. Use the group instead.' : ''; },
              solve: [['ops', 'rm ' + RULES], ['ops', 'usermod -aG adm lea']], why: 'The right tool for "may read" is a group, not sudo. Real administrators change sudo rules with `visudo`, because a typing mistake in these files can lock everybody out.', hints: ['Two steps as analyst: add lea to the group adm, delete /etc/sudoers.d/helpdesk.', '`sudo usermod -aG adm lea` then `sudo rm ' + RULES + '`'] }
          ] } },
      { type: 'choice', title: 'Judge the rules', intro: 'Three sudo rules from other servers. Think like an attacker.', questions: [
        { q: 'backup ALL=(root) NOPASSWD: /usr/bin/vim /etc/backup.conf', options: [
          { text: 'Dangerous: vim can start a shell, which is then root.', correct: true, why: 'Correct. Editors have side doors too. Use `sudoedit` for such cases: it edits a copy without root rights.' }, { text: 'Fine: the rule names exactly one file.', why: 'No. The file is fixed, but not what you do inside vim.' }, { text: 'Fine: no star in it, so nothing can be added.', why: 'No. You need nothing on the command line. The door is inside the program.' }] },
        { q: 'web ALL=(root) NOPASSWD: /usr/bin/systemctl restart nginx', options: [
          { text: 'Dangerous: every systemctl command is now allowed.', why: 'No. Only this exact command is allowed.' }, { text: 'Acceptable: one fixed command without side doors or free text.', correct: true, why: 'Correct. This is what a good rule looks like. The settings of nginx must of course not be writable for web, or the restart becomes a tool.' }, { text: 'Dangerous: rules without a password never make sense.', why: 'Not in general. Automatic jobs need them. What counts is what the command can do.' }] },
        { q: 'dev ALL=(root) /opt/tools/deploy.sh      (deploy.sh is writable for the group dev)', options: [
          { text: 'Fine: dev must type a password first.', why: 'No. That is their own password, which they know.' }, { text: 'Fine: a script is safer than a program.', why: 'No. It is only text, and dev may change the text.' }, { text: 'Dangerous: dev decides what the script does as root.', correct: true, why: 'Correct. The pattern from Locks and Keys: never let a weak account change what a strong account runs.' }] }
      ], hints: ['Ask two questions: can the program start other programs? Who can change it?', 'A rule is good when nothing about it can be chosen by the user.'] }
    ],
    real: { guide: 'wsl', text: 'On your own Linux: `sudo -l` shows your rights, `sudo ls /etc/sudoers.d` the rule files. The website GTFOBins (gtfobins.github.io) lists side doors of normal programs. Use it to check your own rules.' },
    debrief: { defended: ['lea can work without any root rights, and two hidden ways to root are closed.', 'You proved that the attacker already used one of them.'], learned: ['`sudo -l` first, always.', 'Programs like less, vim and find can start other programs.', 'A star in a sudo rule gives away more than you think.', 'Use groups for reading, and sudo only for fixed, simple commands.'] }
  });
})();
