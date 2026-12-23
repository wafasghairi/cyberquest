/* World 3, Mission 5: The Strange Bit (medium lab): SUID and PATH */
(() => {
  const H = CQ.halcyon, f = H.file, TOOL = '/usr/local/bin/backup-now', HIDDEN = '/usr/lib/.cups-helper';
  const base = ['/usr/bin/chsh', '/usr/bin/mount', '/usr/bin/newgrp', '/usr/bin/passwd', '/usr/bin/su', '/usr/bin/sudo', '/usr/bin/umount'];
  const suid = h => Object.keys(h.fs).filter(p => !h.fs[p].dir && CQ.labfs.special(h.fs[p]) & 4).sort();
  CQ.addMission({
    id: 'w3-m5', world: 3, code: 'M5', level: 'Medium lab', title: 'The Strange Bit', xp: 320, minutes: 50,
    briefing: { from: 'Ops Lead Sam', lines: [
      'How can a normal user change their own password, when only root may write the password file?',
      'Because the program `passwd` carries a special mark, the [[suid|SUID]] bit: it runs with the rights of its owner, root, no matter who starts it.',
      'Useful and dangerous. hf-files-02 has more of these programs than it should.',
      'Find them, break in through one of them, and clean up. It is a [[simulation]], and you have written permission.'
    ] },
    steps: [
      { type: 'lab', title: 'Programs with a crown', intro: 'You are nils, a normal user on hf-files-02. suid-baseline.txt is a list of the SUID programs of a fresh, healthy installation.',
        lab: { scope: ['10.20.0.0/24'], start: { host: 'files', user: 'nils' },
          hosts: { files: H.server('hf-files-02', '10.20.0.41', { users: { nils: { uid: 1030, password: 'dock-seven-3' }, analyst: H.analyst({ sudo: true, password: 'quay-orange-81' }) },
            files: base.map(p => ({ path: p, bin: p.split('/').pop(), mode: '4755' })).concat([
              f('/home/nils/suid-baseline.txt', base.join('\n') + '\n', 'nils'), { path: TOOL, mode: '4755', program: 'tar -czf /backup/home.tgz /home\necho "backup finished"\n', strings: '/lib64/ld-linux-x86-64.so.2\nlibc.so.6\nsetuid\nsystem\ntar -czf /backup/home.tgz /home\nbackup finished\nGCC: (Debian 12.2.0)\n', date: 'Oct 02 2025' },
              { path: HIDDEN, bin: 'bash', mode: '4755', date: 'Mar 20 00:12' }, { path: '/backup', dir: true, mode: '700' }, f('/root/flag.txt', 'FLAG: CQ{who_do_you_call_tar}\n', 'root', '600'), { path: '/root', dir: true, mode: '700' }
            ]) }) },
          objectives: [
            { title: 'Collect the crowns', text: 'How many SUID programs are on this machine?', learn: '`find / -perm -4000 2>/dev/null` finds them all: 4000 is the SUID bit. In `ls -l` you see an s where the x of the owner would be: -rwsr-xr-x.', answers: [String(base.length + 2)],
              why: 'Nine. Seven of them are normal. An attacker makes this list too, in the first minute.', hints: ['Count the lines with wc -l.', '`find / -perm -4000 2>/dev/null | wc -l`'] },
            { title: 'Compare with a healthy machine', text: 'Compare your list with suid-baseline.txt. One of the extra programs is hidden, its name starts with a dot. What is its full path?', learn: 'You know how: write your list into a file (`| sort > now.txt`) and use `diff`. A list of the healthy state is called a [[baseline]].', answers: [HIDDEN],
              why: 'A hidden SUID program that nobody installed, made at 00:12 last night. This is a back door: we will come back to it. The other one was built by our own people.', hints: ['Sort both the same way. Lines with > are only in your list.', '`find / -perm -4000 2>/dev/null | sort > now.txt` then `diff suid-baseline.txt now.txt`'] },
            { title: 'Look inside', text: 'Now the program our own people made: ' + TOOL + '. Which tool does it call WITHOUT saying where that tool is (no full path)?', learn: '`strings FILE` prints the readable text inside a program. A command without a path, like tar instead of /usr/bin/tar, is searched in the folders of the variable `$PATH`. And who sets this variable?', answers: ['tar'],
              why: 'It calls just "tar". Linux looks through the folders in your $PATH and takes the first tar it finds. You control $PATH, and the program runs as root...', hints: ['Use strings and look for a line that is a command.', '`strings ' + TOOL + '`'] },
            { title: 'Be the tar', text: 'Make your own "tar" that reads /root/flag.txt, and let the root program run it.', learn: 'Four steps: write a file called tar with a command inside, make it runnable, put its folder at the FRONT of the path (`export PATH=/tmp:$PATH`), start the program. This attack is called [[path-hijack|PATH hijacking]].', flag: true, answers: ['CQ{who_do_you_call_tar}'],
              why: 'The program trusted a name instead of a place. One missing "/usr/bin/" turned a backup button into a root button.', hints: ['`echo "cat /root/flag.txt" > /tmp/tar` is the first step.', '`echo "cat /root/flag.txt" > /tmp/tar` then `chmod +x /tmp/tar` then `export PATH=/tmp:$PATH` then `' + TOOL + '`'] },
            { title: 'Try the back door', text: 'The hidden program from last night is a copy of a well known one. Start it with the option -p, and ask who you are. Which user name do you get?', learn: 'Shells give SUID rights back by themselves. The option `-p` tells them to keep the rights. `whoami` prints the user.', answers: ['root'],
              why: 'A copy of bash with the SUID bit: root for everybody who knows its name, without a password and without any trace in the sudo log. Changing all passwords would not have helped.', hints: ['Start it with its full path and -p, then whoami.', '`' + HIDDEN + ' -p` then `whoami`'] },
            { title: 'Clean up', text: 'Leave the root shell and change to your analyst account. Delete the back door, and take the SUID bit from ' + TOOL + '. The seven normal programs must stay as they are.', learn: '`su analyst`, password quay-orange-81. `chmod u-s FILE` removes the bit. Compare with the baseline again when you are done.', reply: ['quay-orange-81'],
              check: net => { const h = net.hosts.files, now = suid(h); if (h.fs[HIDDEN]) return CQ.labfs.special(h.fs[HIDDEN]) & 4 ? 'The hidden back door still works.' : 'The back door lost its bit, but the file is still there. Delete it.'; if (now.includes(TOOL)) return 'backup-now still runs as root for everybody.'; if (!h.fs[TOOL]) return 'You deleted backup-now. Our people still need it, without the special bit. Press Reset machines.'; const miss = base.filter(p => !now.includes(p)); return miss.length ? 'A normal program lost its SUID bit: ' + miss[0] + '. Users can no longer use it. Press Reset machines.' : ''; },
              solve: [['files', 'rm ' + HIDDEN], ['files', 'chmod u-s ' + TOOL]], why: 'Back to the baseline. The backup now runs as a timed job of root instead: nobody needs to press a root button.', hints: ['rm for the hidden file, chmod u-s for the tool, both with sudo.', '`exit` then `export PATH=/usr/bin:/bin` then `su analyst` then `sudo rm ' + HIDDEN + '` then `sudo chmod u-s ' + TOOL + '`'] }
          ] } },
      { type: 'choice', title: 'Lessons for builders', intro: 'The colleague who wrote backup-now wants to do better.', questions: [
        { q: 'What is the best way to let users start a backup?', options: [
          { text: 'A job that root starts by the clock. Users do not start anything as root.', correct: true, why: 'Correct. The safest SUID program is the one that does not exist.' }, { text: 'The same program, but with a hidden name that users do not know.', why: 'No. You found a hidden one in a minute.' }, { text: 'The same program, but it asks "Are you sure?" first.', why: 'No. Attackers are sure.' }] },
        { q: 'You found one back door. What does that mean for the machine?', options: [
          { text: 'After deleting it, the machine is clean again.', why: 'You cannot know. Who hides one door usually hides more.' }, { text: 'Changing all passwords is enough, because the attacker needs one.', why: 'No. This door did not need a password.' }, { text: 'Look for more, and plan to install the machine again from scratch.', correct: true, why: 'Correct. Once somebody was root, you cannot trust anything on the machine, not even the tools you search with.' }] }
      ], hints: ['Do users need the power, or only the result?', 'What could root have changed?'] }
    ],
    real: { guide: 'wsl', text: 'On your own Linux: `find / -perm -4000 2>/dev/null` lists your SUID programs. Save the list as your own baseline today. Look up each name you do not know.' },
    debrief: { defended: ['A hidden root shell is gone, and a home made tool lost its dangerous bit.'], learned: ['SUID: the program runs with the rights of its owner.', '`find / -perm -4000` + a baseline shows what does not belong.', 'Programs with power must use full paths. $PATH belongs to the user.', 'After a root break-in, reinstall. Cleaning is only the first aid.'] }
  });
})();
