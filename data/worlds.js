/*
  CyberQuest: the 8 worlds.
  To add a mission: create its file in data/missions/wN/ and add one line to that world's "missions" list.
  The order in the list is the order players unlock them. Put the boss mission last.
*/
CQ.data.worlds = [
  {
    n: 1,
    name: 'Digital Foundations',
    tagline: 'What is inside a computer, and how data is stored, encoded and protected.',
    missions: [
      { id: 'w1-m1', file: 'w1/m1-badge-in.js' },
      { id: 'w1-m2', file: 'w1/m2-bits-bytes.js' },
      { id: 'w1-m3', file: 'w1/m3-encoding.js' },
      { id: 'w1-m4', file: 'w1/m4-passwords.js' },
      { id: 'w1-m5', file: 'w1/m5-inbox.js' },
      { id: 'w1-m6', file: 'w1/m6-first-logs.js' },
      { id: 'w1-boss', file: 'w1/boss-monday.js' }
    ],
    practice: [
      { name: 'picoCTF', url: 'https://picoctf.org', what: 'picoGym practice challenges. Start with the "General Skills" category.' },
      { name: 'TryHackMe', url: 'https://tryhackme.com', what: 'Free beginner rooms about computer and security basics.' }
    ]
  },
  { n: 2, name: 'Networking', tagline: 'Map, attack and defend a company network from the terminal.',
    missions: [
      { id: 'w2-m1', file: 'w2/m1-recon.js' },
      { id: 'w2-m2', file: 'w2/m2-subnets.js' },
      { id: 'w2-m3', file: 'w2/m3-open-doors.js' },
      { id: 'w2-m4', file: 'w2/m4-on-the-wire.js' },
      { id: 'w2-m5', file: 'w2/m5-poisoned.js' },
      { id: 'w2-m6', file: 'w2/m6-gatekeeper.js' },
      { id: 'w2-boss', file: 'w2/boss-printer.js' }
    ],
    practice: [
      { name: 'TryHackMe', url: 'https://tryhackme.com', what: 'Free beginner rooms about networks and nmap, on real training machines.' },
      { name: 'picoCTF', url: 'https://picoctf.org', what: 'The practice category "Forensics" has recordings of network traffic to investigate.' }
    ] },
  { n: 3, name: 'Linux and Command Line', tagline: 'Search, script, break and harden Linux servers: from normal user to root and back.',
    missions: [
      { id: 'w3-m1', file: 'w3/m1-lost-files.js' },
      { id: 'w3-m2', file: 'w3/m2-locks-keys.js' },
      { id: 'w3-m3', file: 'w3/m3-write-it-once.js' },
      { id: 'w3-m4', file: 'w3/m4-borrowed-crown.js' },
      { id: 'w3-m5', file: 'w3/m5-strange-bit.js' },
      { id: 'w3-m6', file: 'w3/m6-clockwork.js' },
      { id: 'w3-m7', file: 'w3/m7-last-gate.js' },
      { id: 'w3-boss', file: 'w3/boss-zero-to-root.js' }
    ],
    practice: [
      { name: 'OverTheWire Bandit', url: 'https://overthewire.org/wargames/bandit/', what: 'Real Linux levels, from files and permissions to SUID and cron. The Real Lab guide 1 shows how to connect.' },
      { name: 'TryHackMe', url: 'https://tryhackme.com', what: 'Free beginner rooms about Linux and privilege escalation.' }
    ] },
  { n: 4, name: 'Python and SQL', tagline: 'Write real code: scanners, log tools, queries, and repairs for unsafe programs.',
    missions: [
      { id: 'w4-m1', file: 'w4/m1-first-code.js' },
      { id: 'w4-m2', file: 'w4/m2-log-eater.js' },
      { id: 'w4-m3', file: 'w4/m3-cracks-scans.js' },
      { id: 'w4-m4', file: 'w4/m4-ask-database.js' },
      { id: 'w4-m5', file: 'w4/m5-never-trust.js' },
      { id: 'w4-boss', file: 'w4/boss-analyst.js' }
    ],
    practice: [
      { name: 'picoCTF', url: 'https://picoctf.org', what: 'The categories "General Skills" and "Cryptography" have many tasks that you solve with a few lines of Python.' },
      { name: 'OverTheWire Bandit', url: 'https://overthewire.org/wargames/bandit/', what: 'Try to solve levels with your own scripts.' }
    ] },
  { n: 5, name: 'Security Fundamentals', tagline: 'Break weak cryptography, check identities, model threats, defend a Windows domain.',
    missions: [
      { id: 'w5-m1', file: 'w5/m1-broken-ciphers.js' },
      { id: 'w5-m2', file: 'w5/m2-blocks-nonces.js' },
      { id: 'w5-m3', file: 'w5/m3-keys-strangers.js' },
      { id: 'w5-m4', file: 'w5/m4-paper-identity.js' },
      { id: 'w5-m5', file: 'w5/m5-both-sides.js' },
      { id: 'w5-m6', file: 'w5/m6-the-domain.js' },
      { id: 'w5-boss', file: 'w5/boss-weakest-link.js' }
    ],
    practice: [
      { name: 'picoCTF', url: 'https://picoctf.org', what: 'The category "Cryptography", from easy to hard.' },
      { name: 'Cryptopals', url: 'https://cryptopals.com', what: 'Free programming exercises that break real mistakes in cryptography.' },
      { name: 'TryHackMe', url: 'https://tryhackme.com', what: 'Rooms about Active Directory basics.' }
    ] },
  { n: 6, name: 'Web Security', tagline: 'Review, repair and build websites that treat strangers as strangers.',
    missions: [
      { id: 'w6-m1', file: 'w6/m1-web-talks.js' },
      { id: 'w6-m2', file: 'w6/m2-safe-output.js' },
      { id: 'w6-m3', file: 'w6/m3-who-may-see.js' },
      { id: 'w6-m4', file: 'w6/m4-secrets-files.js' },
      { id: 'w6-boss', file: 'w6/boss-review.js' }
    ],
    practice: [
      { name: 'PortSwigger Web Security Academy', url: 'https://portswigger.net/web-security', what: 'Lessons and legal labs for web security, made by experts.' },
      { name: 'OWASP Cheat Sheets', url: 'https://cheatsheetseries.owasp.org', what: 'Short guides for building every part of a website safely.' }
    ] },
  { n: 7, name: 'Blue Team and SOC', tagline: 'Search a SIEM, write detection rules, investigate and respond.',
    missions: [
      { id: 'w7-m1', file: 'w7/m1-first-shift.js' },
      { id: 'w7-m2', file: 'w7/m2-detection-rules.js' },
      { id: 'w7-m3', file: 'w7/m3-forensics.js' },
      { id: 'w7-m4', file: 'w7/m4-triage-malware.js' },
      { id: 'w7-boss', file: 'w7/boss-breach.js' }
    ],
    practice: [
      { name: 'TryHackMe', url: 'https://tryhackme.com', what: 'SOC and blue team rooms with real SIEM tools in the browser.' },
      { name: 'CyberDefenders', url: 'https://cyberdefenders.org', what: 'Blue team investigation challenges with real data.' },
      { name: 'MITRE ATT&CK', url: 'https://attack.mitre.org', what: 'The free list of attacker techniques with detection ideas.' }
    ] },
  { n: 8, name: 'Specializations and Career', tagline: 'Choose a path, secure the cloud, build a portfolio, lead.',
    missions: [
      { id: 'w8-m1', file: 'w8/m1-paths.js' },
      { id: 'w8-m2', file: 'w8/m2-cloud.js' },
      { id: 'w8-m3', file: 'w8/m3-portfolio.js' },
      { id: 'w8-boss', file: 'w8/boss-capstone.js' }
    ],
    practice: [
      { name: 'Hack The Box', url: 'https://www.hackthebox.com', what: 'Real training machines and career paths. Some content is free.' },
      { name: 'TryHackMe', url: 'https://tryhackme.com', what: 'Guided learning paths for many security jobs.' },
      { name: 'GitHub', url: 'https://github.com', what: 'Publish your clean write-ups and tools as a portfolio.' }
    ] }
];
