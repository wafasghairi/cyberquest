/* World 2, Mission 3: Open Doors (easy lab) */
(() => {
  const H = CQ.halcyon;
  const on = (net, id, port) => net.hosts[id].services.some(s => s.port === port && s.on);

  CQ.addMission({
    id: 'w2-m3', world: 2, code: 'M3', level: 'Easy lab', title: 'Open Doors', xp: 240, minutes: 45,
    briefing: {
      from: 'Ops Lead Sam',
      lines: [
        'The zones stand. Now look inside the server zone: every open [[port]] is a door, and every door needs a reason.',
        'Nobody has checked the servers for years. I expect surprises.',
        'Find the risky services, show me with two [[flag|flags]] what an attacker could do with them, then close what we do not need.',
        'Your written permission covers the server zone, 10.20.0.0/26. This is a [[simulation]], the method is real.'
      ]
    },
    steps: [
      {
        type: 'lab', title: 'Audit the server zone',
        intro: 'You start on hf-scan-01. Work like an auditor: write results to files, so you can compare before and after.',
        lab: {
          scope: ['10.20.0.0/24'], start: { host: 'scan', user: 'analyst' },
          hosts: {
            scan: H.desk({ 'allowed-services.txt': 'SERVER ZONE: SERVICES WITH A REASON\n\nhf-gw-01    ssh\nhf-fs-01    ssh, file sharing (139, 445)\nhf-web-01   ssh, http (80), https (443)\nhf-db-01    ssh, postgresql (5432)\nhf-old-01   ssh   (old shipping program, will be replaced in May)\n\nEverything else has no reason and must go.\n' }),
            gw: H.router(),
            fs: H.host('hf-fs-01', '10.20.0.20', 'servers', {
              users: { analyst: H.analyst({ sudo: true }) },
              services: [H.ssh(),
                { port: 21, name: 'ftp', unit: 'vsftpd', desc: 'vsftpd FTP server', version: 'vsftpd 3.0.3', banner: '220 (vsFTPd 3.0.3) anonymous login allowed', ftp: {
                  '/pub/labels/label-a4.txt': 'HALCYON FREIGHT\n[address]\n[barcode]\n',
                  '/pub/old/shipping-old.conf': '# connection of the old shipping program\nhost = 10.20.0.45\nuser = ops\n# not readable for humans, so it is safe\npass_b64 = Y3JhdGUtbW9vbi00NA==\n\n# FLAG 1: CQ{anonymous_means_everyone}\n' } },
                { port: 139, name: 'netbios-ssn', unit: 'smbd', desc: 'Samba file sharing', version: 'Samba smbd 4' }, { port: 445, name: 'netbios-ssn', unit: 'smbd', desc: 'Samba file sharing', version: 'Samba smbd 4' }]
            }),
            web: H.host('hf-web-01', '10.20.0.25', 'servers', { services: [H.ssh(), { port: 80, name: 'http', unit: 'nginx', version: 'nginx 1.22', http: { server: 'nginx', pages: { '/': '<h1>Halcyon Freight intranet</h1>\n' } } }, { port: 443, name: 'https', unit: 'nginx', version: 'nginx 1.22', tls: true, http: { server: 'nginx', pages: { '/': '<h1>Halcyon Freight intranet</h1>\n' } } }] }),
            db: H.host('hf-db-01', '10.20.0.30', 'servers', { services: [H.ssh(), { port: 5432, name: 'postgresql', unit: 'postgresql', version: 'PostgreSQL DB 15' }] }),
            old: H.host('hf-old-01', '10.20.0.45', 'servers', {
              users: { ops: { uid: 1001, password: 'crate-moon-44', sudo: true } }, motd: 'hf-old-01 - old shipping program. Do not touch without asking Tom.',
              services: [H.ssh({ version: 'OpenSSH 7.4' }), { port: 23, name: 'telnet', unit: 'telnetd', desc: 'Telnet remote login (not encrypted)', version: 'Linux telnetd', banner: 'hf-old-01 login:' }],
              files: [{ path: '/home/ops/flag.txt', owner: 'ops', mode: '600', text: 'FLAG 2: CQ{one_old_file_one_new_way_in}\n' }, { path: '/home/ops/shipping/todo.txt', owner: 'ops', date: 'Jun 02 2023', text: 'switch off telnet when the new program is ready\n' }]
            })
          },
          objectives: [
            { title: 'Take a picture of today', text: 'Scan the server zone with version detection and keep the result in a file called before.txt. How many ports are open in the whole zone?',
              learn: '`COMMAND > FILE` writes the output into a file. `grep -c TEXT FILE` counts the lines with TEXT. In nmap results, each open door is one line with the word open.',
              answers: ['12'], why: '12 open doors on five machines. Keep the file: without a "before", nobody can prove later that anything got better.',
              hints: ['Use nmap with `-sV` on 10.20.0.0/26, send it to before.txt with `>`, then count the lines that contain "open".', '`nmap -sV 10.20.0.0/26 > before.txt` then `grep -c open before.txt`'] },
            { title: 'Spot the dinosaur', text: 'One machine still offers a remote login from the 1970s that sends everything, passwords too, as readable text. Which address is it?',
              learn: '`cat before.txt` shows your result. Compare it with allowed-services.txt. Look up port names you do not know: 21, 22, 23...',
              answers: ['10.20.0.45', 'hf-old-01'], why: '10.20.0.45 offers [[telnet]] on port 23. Anyone who can listen on the way reads the password. SSH replaced it decades ago.',
              hints: ['Search for port 23 in your file and see which machine the line belongs to.', '`cat before.txt`: find the line with telnet and read the address above it.'] },
            { title: 'First flag: the open cupboard', text: 'The file server offers [[ftp|FTP]], and nc shows a friendly greeting. Look around without a password and find FLAG 1.',
              learn: '`nc -v ADDRESS 21` shows the greeting. `curl ftp://ADDRESS/` lists an FTP server. Folders in the address must end with /.',
              flag: true, answers: ['CQ{anonymous_means_everyone}'], why: 'Anonymous FTP means: everybody may read. Old config files are the favourite food of attackers.',
              hints: ['Start at `curl ftp://10.20.0.20/` and go down folder by folder: pub, then old.', '`curl ftp://10.20.0.20/pub/old/` then `curl ftp://10.20.0.20/pub/old/shipping-old.conf`'] },
            { title: 'Second flag: follow the trail', text: 'The config file holds a login for another machine. The password was "hidden". Get in and read FLAG 2.',
              learn: 'You know this trick from World 1. `echo TEXT | base64 -d` decodes. Then use SSH with the user from the file.',
              flag: true, answers: ['CQ{one_old_file_one_new_way_in}'], reply: ['crate-moon-44'], why: 'One forgotten file on one server opened another server. Attackers call this step [[lateral-movement|lateral movement]].',
              hints: ['Decode the value after pass_b64, then `ssh ops@10.20.0.45`.', '`echo Y3JhdGUtbW9vbi00NA== | base64 -d` then `ssh ops@10.20.0.45` then `cat flag.txt`'] },
            { title: 'Close telnet for good', text: 'You are on hf-old-01 and may use sudo. Switch telnet off now, and make sure it stays off after a restart. SSH must keep working.',
              learn: '`systemctl list-units` lists the services. `stop` ends a service until the next restart, `disable` removes it from the start list, `disable --now` does both.',
              check: net => (on(net, 'old', 23) ? 'Telnet still answers on port 23.' : net.hosts.old.services.find(s => s.port === 23).enabled ? 'Telnet is stopped, but it comes back after the next restart. Disable it too.' : !on(net, 'old', 22) ? 'SSH is off as well: now nobody can manage this machine. Press Reset machines.' : ''),
              solve: [['old', 'systemctl disable --now telnetd']], why: 'Off now and off tomorrow. "Stopped but still enabled" is a classic audit finding: the hole returns with the next power cut.',
              hints: ['The unit is called telnetd. Use disable together with --now.', '`sudo systemctl disable --now telnetd`'] },
            { title: 'Close anonymous FTP', text: 'Now remove the FTP service from hf-fs-01. File sharing (139 and 445) must keep working.',
              learn: 'Your own account has a key for hf-fs-01. `sudo ss -tlnp` shows which program stands behind which port.',
              check: net => { const f = net.hosts.fs.services.find(s => s.port === 21); return f.on ? 'FTP still answers on hf-fs-01.' : f.enabled ? 'FTP is stopped, but it will start again after a restart.' : !on(net, 'fs', 445) ? 'File sharing is off too. The warehouse cannot work like this. Press Reset machines.' : ''; },
              solve: [['fs', 'systemctl disable --now vsftpd']], why: 'The smallest number of doors is the best defense: this is called reducing the [[attack-surface|attack surface]].',
              hints: ['Leave hf-old-01 with exit, log in to 10.20.0.20 and look for the FTP unit.', '`exit` then `ssh 10.20.0.20` then `sudo systemctl disable --now vsftpd`'] },
            { title: 'Prove it', text: 'Go back to hf-scan-01, scan again into after.txt and compare both files. How many ports are open now?',
              learn: '`diff before.txt after.txt` shows only the changes: `<` was there before, `>` is new.',
              answers: ['10'], why: '10, exactly the services with a reason. The diff is your proof for the report: two lines gone, nothing else changed.',
              hints: ['Repeat your first scan with another file name, then use diff and grep -c.', '`exit` then `nmap -sV 10.20.0.0/26 > after.txt` then `diff before.txt after.txt` then `grep -c open after.txt`'] }
          ]
        }
      },
      {
        type: 'choice', title: 'Audit report', intro: 'Three questions from the server team.',
        questions: [
          { q: '"nmap shows OpenSSH 7.4 on the old server. Is it hacked?"', options: [
            { text: 'No, but it is old: look up known weaknesses for that version and plan the update.', correct: true, why: 'Correct. A version is a lead, not a proof. You check public lists of known weaknesses, called [[cve|CVEs]], and also remember that some systems get fixes without a new version number.' },
            { text: 'Yes. Any service that shows its version number has already been broken into.', why: 'No. Showing a version is normal behaviour and says nothing about a break-in.' },
            { text: 'No, and old versions are safer because attackers have lost interest in them.', why: 'No. Old versions have the most publicly known weaknesses.' }] },
          { q: '"The database port 5432 has a reason. So is it fine as it is?"', options: [
            { text: 'Yes. A service with a reason may be reachable from every zone.', why: 'No. Having a reason for one client is not a reason for everyone.' },
            { text: 'No, it should run on another port number to be safe.', why: 'No. You found the port 50022 in a minute. Moving is not protecting.' },
            { text: 'Only the web server needs it, so only the web server should reach it.', correct: true, why: 'Correct. Ask two questions for each door: does it need to exist, and who needs to reach it?' }] },
          { q: '"The FTP password was encoded. Why was that worse than no password at all?"', options: [
            { text: 'Because Base64 makes passwords shorter and easier to guess.', why: 'No. Base64 makes text longer, and nobody had to guess.' },
            { text: 'Because it looked protected, so nobody noticed the leak for years.', correct: true, why: 'Correct. A false feeling of safety is dangerous: people stop looking.' },
            { text: 'Because encoded passwords are always sent to the attacker.', why: 'No. The file simply lay in a public folder.' }] }
        ],
        hints: ['A version number is a clue. A reason for one is not a reason for all.', 'Think of the comment in the config file: "so it is safe".']
      }
    ],
    real: { guide: 'wsl', text: 'On your own Linux, run `sudo ss -tlnp` and `systemctl list-units --type=service`. For each open port, ask: what is it, and do I need it? Look up names before you switch anything off.' },
    debrief: {
      defended: ['You closed two services that nobody needed and that led straight into another server.', 'You can prove the improvement with a before and an after.'],
      learned: ['An audit in four steps: scan, compare with the list of needs, close, scan again.', '`systemctl disable --now` stops a service today and after the next restart.', 'Anonymous access, old protocols and forgotten files are easy wins for attackers.', 'Fewer doors, and each door only for those who need it.']
    }
  });
})();
