/* World 3, Mission 1: Lost in the Files (guided lab) */
(() => {
  const H = CQ.halcyon, f = H.file, ATT = '203.0.113.88';
  /* A web server log: normal visitors plus one attacker looking for forgotten files. Always the same. */
  const pages = ['/', '/prices', '/track?id=4471', '/contact', '/img/truck.jpg', '/css/site.css'], people = ['198.51.100.14', '198.51.100.77', '198.51.100.23', '203.0.113.9', '198.51.100.140'];
  const tries = ['/admin', '/backup.zip', '/old/', '/wp-login.php', '/.env', '/db.sql', '/config.php', '/test', '/phpmyadmin', '/backup/2023/', '/backup/2024/', '/shop'];
  const log = [];
  for (let i = 0; i < 260; i++) {
    const time = '[20/Mar/2026:0' + (6 + Math.floor(i / 90)) + ':' + String(Math.floor(i / 1.5) % 60).padStart(2, '0') + ':' + String((i * 37) % 60).padStart(2, '0') + ']';
    if (i % 4 === 3) { const n = Math.floor(i / 4), hit = n === 51; log.push(ATT + ' - - ' + time + ' "GET ' + (hit ? '/backup/2025/CQ{names_you_can_guess}.zip' : tries[n % 12] + (n > 11 ? '?v=' + n : '')) + '" ' + (hit ? '200 48211' : '404 162')); }
    else log.push(people[(i * 7) % 5] + ' - - ' + time + ' "GET ' + pages[(i * 5) % 6] + '" ' + (i % 41 === 0 ? '404 162' : '200 ' + (900 + (i * 131) % 7000)));
  }

  CQ.addMission({
    id: 'w3-m1', world: 3, code: 'M1', level: 'Guided lab', title: 'Lost in the Files', xp: 220, minutes: 40,
    briefing: { from: 'Ops Lead Sam', lines: [
      'The box behind the shelf had a list of names on it: our four Linux servers. Someone plans to visit them. We visit first.',
      'Most servers of the world run Linux, most of them without any window or mouse. If you can read a Linux machine, you can defend it.',
      'Start with hf-app-01, the web shop. Learn to search: files, contents, and logs.',
      'This server is a [[simulation]]. The commands and the way of thinking are real.'
    ] },
    steps: [
      { type: 'lab', title: 'Search a server', intro: 'You are logged in on hf-app-01 as analyst. In World 3 the "How to" boxes explain new ideas; `man` has the details.',
        lab: { scope: ['10.20.0.0/24'], start: { host: 'app', user: 'analyst' },
          hosts: { app: H.server('hf-app-01', '10.20.0.35', { files: [
            f('/home/analyst/readme.txt', 'Web shop server. Web log: /var/log/nginx/access.log\nApplication: /srv/shop\n', 'analyst'), f('/home/analyst/.last-visit', 'tom was here, 2026-02-11. I hid my notes from the boss: /srv/shop/docs\n', 'analyst'),
            f('/srv/shop/index.html', '<h1>Halcyon shop</h1>\n'), f('/srv/shop/docs/notes.txt', 'remember: the shop reads its settings from conf/\n'), f('/srv/shop/conf/shop.conf', 'title = Halcyon shop\nlanguage = en\n'), f('/srv/shop/conf/mail.conf', 'server = mail.halcyon-freight.example\nuser = shop\npassword = Parcel-Rain-30\n'), f('/srv/shop/conf/theme.conf', 'colour = green\n'),
            f('/var/log/nginx/access.log', log.join('\n') + '\n'), { path: '/var/tmp/.cache/customers.dump', binary: true, size: 48211776, owner: 'www-data', date: 'Mar 20 08:19' }, { path: '/usr/lib/locale/archive', binary: true, size: 3055616 }, f('/etc/shadow', 'secret\n', 'root', '640'), { path: '/var/lib/private', dir: true, mode: '700' }
          ] }) },
          objectives: [
            { title: 'See the invisible', text: 'Files whose names start with a dot are hidden. Which hidden file is in your home folder?', learn: '`ls` hides them, `ls -a` shows them. `ls -la` adds the details. The dot is a habit, not a protection.',
              answers: ['.last-visit'], why: '.last-visit. Settings, histories and sometimes secrets live in hidden files, so always look with -a.', hints: ['Use ls with -a.', '`ls -la`'] },
            { title: 'Search inside files', text: 'Somewhere below /srv/shop a file contains a password. What is the full path of that file?', learn: '`grep -r TEXT FOLDER` searches through a whole folder. Add `-l` and it prints only the names of the files.',
              answers: ['/srv/shop/conf/mail.conf'], why: 'Passwords in settings files are normal and dangerous. An attacker who gets onto a machine types exactly this command first.', hints: ['Search for the word password with grep -r in /srv/shop.', '`grep -rl password /srv/shop`'] },
            { title: 'Search by size', text: 'An attacker who steals data must pack it first. Find a file bigger than 10 MB on the whole machine. What is its full path?', learn: '`find / -size +10M` starts at the top of the machine. You will meet many "Permission denied" lines. They go to a second channel, the error output. `2>/dev/null` throws only those away.',
              answers: ['/var/tmp/.cache/customers.dump'], why: 'A hidden folder, a telling name, made this morning by www-data, the account of the web server. Somebody works through the website.', hints: ['find / with -size, and hide the errors.', '`find / -size +10M 2>/dev/null`'] },
            { title: 'Who is so busy?', text: 'Now the web log: /var/log/nginx/access.log. Which address made the most requests?', learn: 'A famous chain: take column 1, sort, count equal lines, sort by number. `cut -d " " -f 1 FILE | sort | uniq -c | sort -n`. Build it piece by piece and watch what changes.',
              answers: [ATT], why: ATT + ' made 65 requests, more than any customer. You will use this chain in hundreds of investigations.', hints: ['The busiest address is the last line of the chain. `tail -n 1` shows only that.', '`cut -d " " -f 1 /var/log/nginx/access.log | sort | uniq -c | sort -n | tail -n 1`'] },
            { title: 'What was it looking for?', text: 'How many requests of this address ended with code 404, "not found"?', learn: 'Join two filters: first the address, then the code. Put spaces around the code, `" 404 "`, so that you do not count a size like 4042.',
              answers: ['64'], why: '64 misses. A normal visitor follows links and hardly ever gets a 404. Dozens in a row mean: someone is guessing names. This is called [[content-discovery|content discovery]].', hints: ['grep for the address, then grep -c for the code.', '`grep ' + ATT + ' /var/log/nginx/access.log | grep -c " 404 "`'] },
            { title: 'The one hit', text: 'Only one guess of this address was right (code 200). Look at that line. The name of the file contains the flag.', learn: 'Look for what is different. `grep -v` shows lines that do NOT match.', flag: true, answers: ['CQ{names_you_can_guess}'],
              why: 'A backup with a predictable name in a public folder. The web server gave it away without any "hacking". Backups never belong into a folder that a website shows.', hints: ['Remove the 404 lines with grep -v.', '`grep ' + ATT + ' /var/log/nginx/access.log | grep -v " 404 "`'] }
          ] } },
      { type: 'choice', title: 'What the traces say', intro: 'Sam asks what you make of it.', questions: [
        { q: 'What is the best summary of the attack so far?', options: [
          { text: 'A customer had a slow connection and loaded the page many times.', why: 'No. A customer does not ask for /db.sql and /.env.' },
          { text: 'Someone guessed names, found a backup, and data was packed on the server.', correct: true, why: 'Correct. Each part comes from a trace you found yourself: the log, the hit, the big hidden file.' },
          { text: 'The server was destroyed and must be switched off at once.', why: 'No. Nothing was destroyed, and switching off loses traces in memory.' }] },
        { q: 'Why does the log show the address, but not the person?', options: [
          { text: 'An address can belong to a hacked computer or a rented server.', correct: true, why: 'Correct. Attackers rarely come from home. Say "this address did it", never "this person did it".' },
          { text: 'Linux deletes the name of the person after some minutes.', why: 'No. The name was never there.' },
          { text: 'The name is in the log, but only root can see it.', why: 'No. A web server does not know the names of its visitors.' }] },
        { q: 'You want to keep the log as evidence. What do you do first?', options: [
          { text: 'Delete the lines of normal visitors, so that it is easier to read.', why: 'No. Changed evidence is worthless.' },
          { text: 'Open it in an editor and mark the important lines.', why: 'No. Saving would change the file.' },
          { text: 'Copy it to a safe place and write down its SHA-256 sum.', correct: true, why: 'Correct. The sum proves later that nobody changed a single letter. You then work on the copy.' }] }
      ], hints: ['Put the three findings in order of time.', 'Evidence must stay exactly as it was found.'] }
    ],
    real: { guide: 'bandit', text: 'Bandit levels 1 to 12 train exactly this: hidden files, `find` with size and owner, `grep`, `sort` and `uniq`. Now is the perfect moment to start.' },
    debrief: { defended: ['You found the leaked backup, the packed customer data and the address behind it.'], learned: ['`find` searches by properties, `grep` searches by content.', '`cut | sort | uniq -c | sort -n` answers "who, or what, most often?".', 'Errors have their own channel: `2>/dev/null` hides them.', 'Predictable names in public folders are an open door.'] }
  });
})();
