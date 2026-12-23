/* World 3, Mission 2: Locks and Keys (easy lab) */
(() => {
  const H = CQ.halcyon, f = H.file, CONF = '/srv/shop/conf/database.env', RUN = '/opt/deploy/restart-shop.sh', TEAM = '/srv/reports';
  const can = (h, u, p, b) => CQ.labfs.can(h, u, p, b), special = n => CQ.labfs.special(n);
  CQ.addMission({
    id: 'w3-m2', world: 3, code: 'M2', level: 'Easy lab', title: 'Locks and Keys', xp: 240, minutes: 40,
    briefing: { from: 'Ops Lead Sam', lines: [
      'You found traces of www-data on hf-app-01. So the attacker works with the rights of the web server.',
      'What can this account read and change? On Linux the answer is written on every single file: its [[permissions]].',
      'Learn to read them, find the wrong ones, and repair them without breaking the shop.',
      'You have `sudo` on this machine. It is a [[simulation]], so you may learn from mistakes.'
    ] },
    steps: [
      { type: 'sort', title: 'Read the letters', prompt: 'Three groups of three: owner, group, others. r = read (4), w = write (2), x = run (1). Add the numbers inside each group: rwxr-x--- is 7, 5, 0. What can OTHERS (everybody else) do?', bins: [{ id: 'none', label: 'Others: nothing' }, { id: 'read', label: 'Others: read' }, { id: 'write', label: 'Others: change it!' }],
        items: [
          { text: 'rw-r----- (640)', bin: 'none', why: 'The last three are ---: others get nothing.' }, { text: 'rwx------ (700)', bin: 'none', why: 'Only the owner. Typical for private folders.' }, { text: 'rw------- (600)', bin: 'none', why: 'Only the owner reads and writes. Right for private keys.' },
          { text: 'rw-r--r-- (644)', bin: 'read', why: 'The last three are r--: everybody may read.' }, { text: 'rwxr-xr-x (755)', bin: 'read', why: 'Read and run, but not change. Normal for programs.' },
          { text: 'rwxrwxrwx (777)', bin: 'write', why: '777 means: everybody may do everything. Almost always a mistake.' }, { text: 'rw-rw-rw- (666)', bin: 'write', why: 'Everybody may change this file.' }
        ], hints: ['Look only at the last three characters.', 'A w in the last group means everybody may change the file.'] },
      { type: 'lab', title: 'Repair the rights', intro: 'You are on hf-app-01 as analyst with sudo. The shop itself runs as the user www-data.',
        lab: { scope: ['10.20.0.0/24'], start: { host: 'app', user: 'analyst' },
          hosts: { app: H.server('hf-app-01', '10.20.0.35', {
            users: { analyst: H.analyst({ sudo: true, groups: ['security'] }), 'www-data': { uid: 33, home: '/var/www' }, tom: { uid: 1002, groups: ['deploy'] }, 'l.meyer': { uid: 1010, groups: ['accounts'] }, 'k.ito': { uid: 1011, groups: ['accounts'] } },
            files: [
              f(CONF, 'DB_HOST=10.20.0.30\nDB_USER=shop\nDB_PASSWORD=Harbor!Glass-19\n# FLAG 1: CQ{world_readable_means_world}\n', 'root', '644', 'www-data'), f('/srv/shop/index.html', '<h1>Halcyon shop</h1>\n', 'root', '644'), f('/srv/shop/conf/theme.conf', 'colour = green\n', 'root', '644'),
              f('/srv/payroll/march.csv', 'name;amount\n', 'l.meyer', '640', 'accounts'), { path: '/srv/payroll', dir: true, owner: 'l.meyer', group: 'accounts', mode: '750' },
              f(RUN, '#!/bin/sh\n# started by root every night\nsystemctl restart shop\n', 'root', '777', 'deploy'), f('/opt/deploy/version.txt', '4.2.1\n', 'root', '644'),
              { path: TEAM, dir: true, owner: 'root', group: 'root', mode: '777' }, f(TEAM + '/q1.txt', 'first quarter\n', 'l.meyer', '644', 'l.meyer')
            ] }) },
          objectives: [
            { title: 'Whose file is it?', text: 'Look at the folder /srv/payroll itself. Which GROUP may look inside?', learn: '`ls -ld FOLDER` shows the folder instead of its content. After the rights come the owner and then the group. `id USER` shows the groups of a person.',
              answers: ['accounts'], why: 'Group accounts may read and enter, others get nothing. You are not in that group, so even `ls` is refused. That is how it should be.', hints: ['ls with -l and -d together.', '`ls -ld /srv/payroll`'] },
            { title: 'Open secrets', text: 'Which file with a password below /srv/shop can be read by everybody on this machine? Read it and submit the flag.', learn: '`find FOLDER -perm -0004 -type f` lists files that others may read: 4 is the read bit in the last place. Combine it with what you know about grep.', flag: true, answers: ['CQ{world_readable_means_world}'],
              why: 'Every account on the machine, even a hijacked printer or test account, could read the database password.', hints: ['Search for DB_PASSWORD, or list the readable files and look at the names.', '`find /srv/shop -perm -0004 -type f` then `cat ' + CONF + '`'] },
            { title: 'Close the secret', text: 'Repair ' + CONF + ': the shop (www-data) must still read it through its group, nobody else may. Nobody except root may change it.', learn: '`chmod 640 FILE`: owner read+write (4+2), group read (4), others nothing (0). Check the result with `ls -l`.',
              check: (net) => { const h = net.hosts.app, n = h.fs[CONF]; return !n ? 'The file is gone. Press Reset machines.' : can(h, 'tom', CONF, 4) ? 'Other users can still read the file.' : !can(h, 'www-data', CONF, 4) ? 'Too strict: the shop (www-data) can no longer read its password and stops working.' : can(h, 'www-data', CONF, 2) ? 'The shop can change its own settings now. A hijacked website could do that too. Take the write right away from the group.' : ''; },
              solve: [['app', 'chmod 640 ' + CONF]], why: 'This is [[least-privilege|least privilege]] in one number: 640. The password itself must be changed too, because it was readable for months.', hints: ['Owner 6, group 4, others 0. You need sudo, because the file belongs to root.', '`sudo chmod 640 ' + CONF + '`'] },
            { title: 'A dangerous helper', text: 'Find a file below /opt or /srv that EVERYBODY may change. Which one is it?', learn: 'The write bit of others is 2, so search for `-perm -0002`. Look at files only.', answers: [RUN],
              why: 'root starts this script every night. Whoever may change it decides what root does. One line added by www-data, and the attacker owns the machine tomorrow.', hints: ['find with two folders, -perm -0002 and -type f.', '`find /opt /srv -perm -0002 -type f 2>/dev/null`'] },
            { title: 'Disarm it', text: 'Repair the script: only its owner may change it, it must still be runnable, and the group deploy may read and run it. Others get nothing.', learn: 'Work out the three numbers: owner read+write+run, group read+run, others nothing.',
              check: (net) => { const n = net.hosts.app.fs[RUN], m = n && n.mode.slice(-3); return !n ? 'The script is gone. Press Reset machines.' : m[2] !== '0' ? 'Others still have rights on the script.' : m[1] & 2 ? 'The group can still change the script.' : !(m[0] & 1) || !(m[1] & 1) ? 'Now it can no longer be started. It needs the x right for owner and group.' : m === '750' ? '' : 'Not quite: owner 7, group 5, others 0.'; },
              solve: [['app', 'chmod 750 ' + RUN]], why: '750. Remember the pattern: a file that a powerful account runs must only be writable by that account.', hints: ['4+2+1, 4+1, 0', '`sudo chmod 750 ' + RUN + '`'] },
            { title: 'A room for a team', text: 'The folder ' + TEAM + ' is open to everybody (777). Only the group accounts should use it, with full rights, and new files should automatically belong to the group accounts.', learn: 'Two steps: `chown :GROUP FOLDER` changes the group. Then the mode: a 2 in front (as in 2770) is the SGID bit: new files take over the group of the folder.',
              check: (net) => { const n = net.hosts.app.fs[TEAM]; return !n ? 'The folder is gone.' : n.group !== 'accounts' ? 'The folder does not belong to the group accounts yet.' : n.mode.slice(-1) !== '0' ? 'Others can still use the folder.' : n.mode.slice(-2, -1) !== '7' ? 'The group needs full rights: read, write and enter.' : !(special(n) & 2) ? 'Good, but new files would not belong to the group. Put the SGID bit (2) in front.' : ''; },
              solve: [['app', 'chown :accounts ' + TEAM], ['app', 'chmod 2770 ' + TEAM]], why: 'A shared room with one key for one team. l.meyer and k.ito work together, everybody else stays outside.', hints: ['First the group, then mode 2770. Both with sudo.', '`sudo chown :accounts ' + TEAM + '` then `sudo chmod 2770 ' + TEAM + '`'] }
          ] } },
      { type: 'choice', title: 'Think in rights', intro: 'Two cases from daily work.', questions: [
        { q: 'A program does not work. A forum says: "just run chmod -R 777 on the folder". What do you do?', options: [
          { text: 'Find out which account needs which right, and give only that.', correct: true, why: 'Correct. 777 hides the question instead of answering it, and leaves the door open for good.' },
          { text: 'Do it, because it can be undone later with chmod -R 000.', why: 'No. The old rights of every single file are lost, and 000 locks everybody out.' },
          { text: 'Do it only at night, when nobody is working on the server.', why: 'No. Attackers and automatic jobs work at night too.' }] },
        { q: 'www-data can no longer read the password file of the payroll. The website was hacked. What did the rights achieve?', options: [
          { text: 'Nothing, because a hacked website always controls the whole server.', why: 'No. It has only the rights of its account, unless it finds another mistake.' },
          { text: 'They removed the attacker from the server.', why: 'No. The attacker is still there, but with small hands.' },
          { text: 'They kept the damage to what the website itself may do.', correct: true, why: 'Correct. The next step of the attacker is therefore to become somebody more powerful: [[privilege-escalation|privilege escalation]]. That is what the coming missions are about.' }] }
      ], hints: ['777 answers no question.', 'An attacker has exactly the rights of the account they took over.'] }
    ],
    real: { guide: 'wsl', text: 'In your own Linux: `touch test.txt`, then try `chmod 600`, `644` and `755` and read the result with `ls -l`. Then find files in your home folder that others may change: `find ~ -perm -0002 -type f`.' },
    debrief: { defended: ['The database password, the nightly root script and the team folder are locked properly.'], learned: ['Rights = owner, group, others; r=4, w=2, x=1.', '`find -perm -0004` finds open secrets, `-perm -0002` finds files anybody can change.', 'Never let a weak account change what a strong account runs.', '777 is not a repair.'] }
  });
})();
