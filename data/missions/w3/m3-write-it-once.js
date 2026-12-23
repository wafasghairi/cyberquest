/* World 3, Mission 3: Write It Once (easy lab): Bash scripts */
(() => {
  const H = CQ.halcyon, f = H.file, HOME = '/home/analyst/';
  const line = (i, t, ip, user) => 'Mar ' + (18 + i % 2) + ' 0' + (1 + i % 8) + ':' + String((i * 13) % 60).padStart(2, '0') + ':' + String((i * 29) % 60).padStart(2, '0') + ' hf-app-01 sshd[' + (900 + i * 7) + ']: ' + t + ' for ' + user + ' from ' + ip + ' port ' + (40000 + i * 37) + ' ssh2';
  const make = plan => { const l = []; let i = 0; plan.forEach(([ip, n, user]) => { for (let k = 0; k < n; k++) l.push(line(i++, 'Failed password', ip, user)); }); l.push(line(i++, 'Accepted publickey', '10.20.0.70', 'analyst'), line(i++, 'Accepted publickey', '10.20.0.71', 'tom')); return l.sort((a, b) => (a.slice(7, 15) < b.slice(7, 15) ? -1 : 1)).join('\n') + '\n'; };
  const LOG = make([['203.0.113.88', 41, 'root'], ['203.0.113.12', 17, 'admin'], ['198.51.100.60', 2, 'tom'], ['203.0.113.140', 9, 'root']]);
  const SECRET = make([['198.51.100.200', 23, 'root'], ['203.0.113.7', 6, 'admin'], ['203.0.113.8', 5, 'root'], ['198.51.100.60', 1, 'tom']]); // a second log, so that answers cannot be typed into the script
  /* Runs the player's script on a log it has never seen. */
  const trial = (net, sh, name, args) => {
    const h = net.hosts.app;
    if (!h.fs[HOME + name]) return { miss: 'There is no file ' + name + ' in your home folder yet.' };
    if (!CQ.labfs.can(h, 'analyst', HOME + name, 1)) return { miss: name + ' exists, but you may not run it yet. Give it the x right.' };
    h.fs['/tmp/.trial.log'] = { text: SECRET, owner: 'root', group: 'root', mode: '644', date: 'Mar 20 10:30' };
    const r = sh.exec('app', 'cd ' + HOME + '; ./' + name + ' ' + args, 'analyst');
    delete h.fs['/tmp/.trial.log'];
    return { out: r.out.trim(), err: r.err.trim() };
  };
  const compare = (r, want, what) => r.miss || (r.out === want ? '' : 'I ran your script on another log. ' + what + ' It printed: "' + (r.out || r.err || 'nothing').slice(0, 160) + '".');
  const COUNT = '#!/bin/bash\\ngrep -c "Failed password" "$1"\\n';
  const TOP = '#!/bin/bash\\ngrep "Failed password" "$1" | grep -o "from [0-9.]*" | cut -d " " -f 2 | sort | uniq -c | sort -n | tail -n 1 | tr -s " " | cut -d " " -f 3\\n';
  const ALERT = '#!/bin/bash\\ngrep "Failed password" "$1" | grep -o "from [0-9.]*" | cut -d " " -f 2 | sort | uniq -c | while read -r n ip; do\\n  if [ "$n" -gt "$2" ]; then\\n    echo "ALERT $ip $n"\\n  fi\\ndone\\n';
  const put = (name, code) => "printf '" + code + "' > " + name;

  CQ.addMission({
    id: 'w3-m3', world: 3, code: 'M3', level: 'Easy lab', title: 'Write It Once', xp: 280, minutes: 60,
    briefing: { from: 'Ops Lead Sam', lines: [
      'You typed the same chain of commands again and again. A professional types it once, into a [[script]].',
      'Build a small tool that watches the login log of a server and raises an alert when somebody guesses passwords.',
      'I will test your scripts on a log you have never seen. So no fixed answers inside!',
      'Your scripts really run in this [[simulation]], and they would run on real Linux as well.'
    ] },
    steps: [
      { type: 'lab', title: 'Build a guard', intro: 'You are on hf-app-01. Write with `nano NAME.sh`. The log of all logins is /var/log/auth.log. Test each script yourself before you press Check.',
        lab: { scope: ['10.20.0.0/24'], start: { host: 'app', user: 'analyst' },
          hosts: { app: H.server('hf-app-01', '10.20.0.35', { users: { analyst: H.analyst({ sudo: true }) }, files: [
            f('/var/log/auth.log', LOG), f('/etc/crontab', '# minute hour day month weekday user command\n17 * * * * root /usr/local/bin/rotate-logs\n'), f('/usr/local/bin/rotate-logs', '#!/bin/sh\ntrue\n', 'root', '755'),
            f(HOME + 'hello.sh', '#!/bin/bash\n# $1 is the first word after the name of the script\nname="$1"\nif [ -z "$name" ]; then\n  echo "Usage: ./hello.sh NAME"\n  exit 1\nfi\nfor i in 1 2 3; do\n  echo "$i. Hello $name"\ndone\ntotal=$(grep -c "" /var/log/auth.log)\necho "The login log has $total lines"\n', 'analyst', '644')
          ] }) },
          objectives: [
            { title: 'Start a script', text: 'Read hello.sh, make it runnable and start it with your name. How many lines does the login log have?', learn: 'A script is a text file with commands. `chmod u+x FILE` makes it runnable, and `./FILE` starts it. The ./ means "in this folder": Linux does not look there by itself. `$1` is the first word you add, `$(...)` puts the output of a command into the text.',
              answers: ['71'], why: '71 lines. The first line, #!/bin/bash, says which program reads the script.', hints: ['First chmod, then ./hello.sh and any name.', '`cat hello.sh` then `chmod u+x hello.sh` then `./hello.sh Sam`'] },
            { title: 'Your first tool', text: 'Write count.sh. It gets the name of a log as first word and prints only one number: how many lines contain "Failed password". Example: `./count.sh /var/log/auth.log`', learn: 'Line 1: `#!/bin/bash`. Line 2: the grep command you know, but with `"$1"` instead of a file name. Always put variables in quotes, or names with spaces break your script.',
              check: (net, sh) => compare(trial(net, sh, 'count.sh', '/tmp/.trial.log'), '35', 'It should print 35.'), solve: [['app', 'cd ' + HOME + '; ' + put('count.sh', COUNT) + '; chmod 755 count.sh; chown analyst:analyst count.sh']],
              why: 'It works with every log, today and next year. That is the difference between a command and a tool.', hints: ['Two lines: #!/bin/bash and grep -c "Failed password" "$1". Then chmod u+x.', '`' + put('count.sh', COUNT) + '` then `chmod u+x count.sh` then `./count.sh /var/log/auth.log`'] },
            { title: 'Name the worst', text: 'Write top.sh. It prints only the IP address with the most failed passwords in the log given as first word. No number, no other text.', learn: 'Go step by step on the command line first. `grep -o "from [0-9.]*"` prints only the matching part of a line. Then your chain from Mission 1. `uniq -c` puts spaces in front: `tr -s " "` squeezes them into one, so that `cut` can count columns.',
              check: (net, sh) => compare(trial(net, sh, 'top.sh', '/tmp/.trial.log'), '198.51.100.200', 'It should print only 198.51.100.200.'), solve: [['app', 'cd ' + HOME + '; ' + put('top.sh', TOP) + '; chmod 755 top.sh; chown analyst:analyst top.sh']],
              why: 'A question you will ask daily now takes one word.', hints: ['Chain: grep failed lines, grep -o the address, cut the word "from" away, sort, uniq -c, sort -n, tail -n 1. Remove the number at the end.', '`' + put('top.sh', TOP) + '` then `chmod u+x top.sh` then `./top.sh /var/log/auth.log`'] },
            { title: 'Raise the alarm', text: 'Write alert.sh LOG LIMIT. For each address with MORE than LIMIT failed passwords, print one line: ALERT, the address, the number. Example: ALERT 203.0.113.88 41', learn: 'A loop reads the counted list line by line: `... | uniq -c | while read -r n ip; do ... done`. Inside, compare numbers: `if [ "$n" -gt "$2" ]; then ... fi`. The spaces around [ and ] are needed.',
              check: (net, sh) => { const a = trial(net, sh, 'alert.sh', '/tmp/.trial.log 5'); if (a.miss) return a.miss; const got = a.out.split('\n').map(x => x.trim()).sort().join('\n'); if (got !== 'ALERT 198.51.100.200 23\nALERT 203.0.113.7 6') return compare(a, '-', 'With the limit 5 it should print "ALERT 198.51.100.200 23" and "ALERT 203.0.113.7 6", but not the address with exactly 5.'); return compare(trial(net, sh, 'alert.sh', '/tmp/.trial.log 20'), 'ALERT 198.51.100.200 23', 'With the limit 20 only one line should appear.'); },
              solve: [['app', 'cd ' + HOME + '; ' + put('alert.sh', ALERT) + '; chmod 755 alert.sh; chown analyst:analyst alert.sh']], flag: true, award: 'CQ{let_the_machine_watch}',
              why: 'You just wrote a tiny detection rule. The big tools of security teams do the same: count, compare with a limit, alert.', hints: ['Your chain up to uniq -c, then a while loop with an if inside. -gt means "greater than".', '`' + put('alert.sh', ALERT) + '` then `chmod u+x alert.sh` then `./alert.sh /var/log/auth.log 10`'] },
            { title: 'It never sleeps', text: 'Let the machine start your guard itself: every minute, as user analyst, with the limit 10. The result must land in /home/analyst/alerts.txt. Then wait a minute and look.', learn: '[[cron|Cron]] starts jobs by the clock. A line in /etc/crontab has: minute hour day month weekday USER COMMAND. Five stars mean every minute. Use full paths, because cron does not start in your folder. Add a line with `echo "..." | sudo tee -a /etc/crontab`. `sleep 60` lets a minute pass.',
              check: (net) => { const h = net.hosts.app, o = h.fs[HOME + 'alerts.txt'], c = h.fs['/etc/crontab'].text; return !/^\*(\/1)?\s+\*\s+\*\s+\*\s+\*\s+analyst\s+.*alert\.sh/m.test(c) ? 'There is no line in /etc/crontab that starts alert.sh every minute as analyst.' : !/rotate-logs/.test(c) ? 'The old job (rotate-logs) is gone. Use tee -a to ADD a line. Press Reset machines.' : !o ? 'The line looks good, but alerts.txt does not exist yet. Did a minute pass (sleep 60)? Did you use full paths?' : /ALERT 203\.0\.113\.88 41/.test(o.text) && /ALERT 203\.0\.113\.12 17/.test(o.text) && !/198\.51\.100\.60/.test(o.text) ? '' : 'alerts.txt exists, but it does not contain the right alerts for the limit 10.'; },
              solve: [['app', 'echo "* * * * * analyst /home/analyst/alert.sh /var/log/auth.log 10 > /home/analyst/alerts.txt" >> /etc/crontab'], ['app', 'sleep 60']],
              why: 'Your guard works day and night. Remember this file: next time you see it, an attacker will use it.', hints: ['The line: five stars, analyst, /home/analyst/alert.sh /var/log/auth.log 10 > /home/analyst/alerts.txt', '`echo "* * * * * analyst /home/analyst/alert.sh /var/log/auth.log 10 > /home/analyst/alerts.txt" | sudo tee -a /etc/crontab` then `sleep 60` then `cat alerts.txt`'] }
          ] } },
      { type: 'choice', title: 'Good tools, bad tools', intro: 'Scripts have power. Use them with care.', questions: [
        { q: 'Your script gets a file name from somebody else. Why are the quotes in "$1" a security matter?', options: [
          { text: 'They encrypt the file name while the script is running.', why: 'No. Quotes have nothing to do with encryption.' },
          { text: 'Without them, spaces and * in a name change what the command does.', correct: true, why: 'Correct. A strange name could then touch other files than you meant. Never trust input: this idea will follow you into web hacking.' },
          { text: 'They make the script faster, so that attackers have less time.', why: 'No. Speed is not the point.' }] },
        { q: 'You find a useful script on the internet: `curl https://... | sudo bash`. What do you do?', options: [
          { text: 'Run it. The address starts with https, so the content is safe.', why: 'No. HTTPS protects the way. It says nothing about the content.' },
          { text: 'Run it without sudo first, and with sudo if nothing happens.', why: 'No. Even without sudo it can read and send your files.' },
          { text: 'Download it, read it, understand it, and only then decide.', correct: true, why: 'Correct. You can read scripts now. Piping unknown code into root gives a stranger your machine.' }] }
      ], hints: ['What happens if a file is called "my file.log"?', 'Who decides what the script does tomorrow?'] }
    ],
    real: { guide: 'wsl', text: 'Type alert.sh into your own Linux with `nano`. To test it, make your own small log file with a few lines that contain "Failed password for root from 10.0.0.1". Free help: the program `shellcheck` finds mistakes in scripts (`sudo apt install shellcheck`).' },
    debrief: { defended: ['hf-app-01 now watches itself and writes down who guesses passwords.'], learned: ['Script = commands in a file + `#!/bin/bash` + the x right.', '`$1`, `"$name"`, `$(command)`, `if [ ... ]`, `while read`, `for`.', 'Test tools with data they have never seen.', 'Cron starts jobs by the clock: a gift for administrators, and for attackers.'] }
  });
})();
