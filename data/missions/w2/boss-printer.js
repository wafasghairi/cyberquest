/* World 2, Boss: The Printer That Talked Too Much (medium lab) */
(() => {
  const H = CQ.halcyon, S = '10.20.0.0/26', O = '10.20.0.64/26', W = '10.20.0.128/26';
  const COOKIE = 'b41c7e90';
  const admin = (req) => {
    const inside = req.cookies.session === COOKIE;
    if (req.path === '/') return { body: '<h1>LabelMaster 4 - hf-prn-01</h1>\n<p>Status: ready. Labels left: 351</p>\n<a href="/login">login</a>\n' };
    if (req.path === '/login' && req.method === 'POST') return req.form.user === 'admin' && req.form.password === 'label4' ? { code: 302, headers: { Location: '/menu', 'Set-Cookie': 'session=' + COOKIE }, body: '' } : { code: 401, body: '<p>Wrong user or password.</p>\n' };
    if (req.path === '/login') return { body: '<form action="/login" method="post">\n  <input name="user"> <input name="password" type="password">\n</form>\n' };
    if (!inside && ['/menu', '/network', '/backup'].includes(req.path)) return { code: 403, body: '<p>Please log in. Your browser must send the session cookie.</p>\n' };
    if (req.path === '/menu') return { body: '<h1>Menu</h1>\n<a href="/network">network</a>\n<a href="/backup">backup of all settings</a>\n' };
    if (req.path === '/network') return { body: '<p>Address 10.20.0.140/26, router 10.20.0.129</p>\n' };
    if (req.path === '/backup') return { body: '# LabelMaster settings backup\nmodel=LabelMaster 4\nservice_user=svc-print\nservice_password=Label!Roll-7712\nremote_shell=on\n# FLAG 1: CQ{the_manual_was_the_key}\n' };
    return { code: 404, body: '<h1>404 Not Found</h1>\n' };
  };
  const net2 = {
    contained(net) {
      const can = (a, b, port) => !!net.reach(net.hosts[a], net.ipOf(net.hosts[b]), port);
      if (can('prn', 'fs', 22) || can('prn', 'fs', 445)) return 'The printer can still open connections to the file server.';
      if (can('prn', 'dns', 53)) return 'The printer can still reach the DNS server, so its secret channel still works.';
      if (!can('scan', 'prn', 9100) || !can('fs', 'prn', 9100)) return 'Too strict: printing (9100) from the office and from the file server must keep working. Do the answers of the printer still get through?';
      if (!can('tab', 'fs', 445)) return 'Too strict: the warehouse tablet can no longer save delivery notes on hf-fs-01 (445).';
      return '';
    }
  };

  CQ.addMission({
    id: 'w2-boss', world: 2, code: 'BOSS', boss: true, level: 'Medium lab', title: 'The Printer That Talked Too Much', xp: 350, minutes: 75,
    briefing: {
      from: 'Ops Lead Sam',
      lines: [
        'The label printer hf-prn-01 sends secrets through DNS, changed our DNS server and helped the man in the middle.',
        'I want to know how the attacker got in and how far they could go. So do it again, step by step, with written permission. This is a [[pentest|penetration test]].',
        'Take both flags. Then throw the attacker out, close the path, and find the first moment of the break-in.',
        'You need 70%. No "How to" boxes this time. You know the tools, and `man` still helps. It is a [[simulation]], but treat it like the real job.'
      ]
    },
    steps: [
      {
        type: 'lab', title: 'Break in, move on, close the path',
        intro: 'Start on hf-scan-01. Read permission.txt first. Progress is saved after each objective, so you can stop and continue later.',
        lab: {
          scope: ['10.20.0.0/24'], start: { host: 'scan', user: 'analyst' }, dns: 'dns', probe: 'tab',
          hosts: {
            scan: H.desk({
              'permission.txt': 'WRITTEN PERMISSION - PENETRATION TEST\nTarget:  hf-prn-01 (10.20.0.140) and everything you can reach FROM it\nAllowed: logging in with found passwords, reading files\nNot allowed: deleting, stopping services during the attack part\nSigned:  Ops Lead Sam, 20 March 2026\n',
              'labelmaster-manual.txt': 'LABELMASTER 4 - QUICK START\n\n1. Connect the printer to the network.\n2. Open its address in a browser (port 80).\n3. Log in at /login with user "admin" and password "label4".\n   CHANGE THIS PASSWORD AFTER THE FIRST LOGIN.\n4. The menu offers: /network and /backup.\n\nTip: a login is remembered with a cookie called "session".\n'
            }),
            gw: H.router({ rules: [{ est: true }, { s: O, d: S, p: 'tcp', port: 445 }, { s: O, d: W, p: 'tcp', port: 9100 }, { s: O, d: W, p: 'tcp', port: 80 }, { s: O, d: W, p: 'tcp', port: 22 }, { s: O, d: W, p: 'icmp' }, { s: '10.20.0.20/32', d: W, p: 'tcp', port: 9100 }, { s: W, d: '10.20.0.20/32', p: 'tcp', port: 445 }, { s: W, d: '10.20.0.20/32', p: 'tcp', port: 22 }, { s: W, d: '10.20.0.20/32', p: 'icmp' }, { s: W, d: '10.20.0.53/32' }], policy: 'DROP',
              files: [{ path: '/etc/iptables', dir: true }, { path: '/etc/iptables/plan.txt', text: 'MUST WORK   office, hf-fs-01 -> warehouse 9100 (printing)\nMUST WORK   warehouse tablets -> hf-fs-01 445 (delivery notes)\nThe printer itself has no reason to open connections to anyone.\n' }] }),
            prn: H.host('hf-prn-01', '10.20.0.140', 'warehouse', {
              users: { analyst: H.analyst({ sudo: true }), 'svc-print': { uid: 998, password: 'Label!Roll-7712' } }, motd: 'LabelMaster 4 (Linux based)',
              services: [H.ssh({ version: 'Dropbear sshd' }), { port: 80, name: 'http', unit: 'labelweb', version: 'LabelMaster web 4.1', http: { server: 'LabelMaster', handler: admin } }, { port: 9100, name: 'jetdirect', unit: 'printd', desc: 'Raw printing' }, { port: 40404, name: 'unknown', unit: 'label-sync', desc: 'label synchronisation', local: true }],
              files: [
                { path: '/home/svc-print/scan-to-folder.conf', owner: 'svc-print', mode: '600', date: 'Nov 11 2024', text: '# where scanned delivery notes are stored\nserver   = 10.20.0.20\nprotocol = ssh\nuser     = scans\npassword = Pallet_Scan_2024\n' },
                { path: '/opt/label-sync/sync.sh', owner: 'svc-print', mode: '755', date: 'Mar 14 05:12', text: '#!/bin/sh\n# reads text from the queue and sends it out as DNS questions\nwhile read -r line; do\n  hex=$(printf "%s" "$line" | xxd -p)\n  dig +short "$hex.cargo-sync.example" > /dev/null\ndone < /opt/label-sync/queue\n' },
                { path: '/opt/label-sync/queue', owner: 'svc-print', date: 'Mar 20 08:55', text: '' },
                { path: '/var/log/auth.log', mode: '644', text: 'Mar 12 08:31:02 hf-prn-01 sshd: Accepted publickey for analyst from 10.20.0.10\nMar 13 16:40:19 hf-prn-01 labelweb: login ok user=admin from 10.20.0.80\nMar 14 04:31:55 hf-prn-01 labelweb: login failed user=admin from 10.20.0.66\nMar 14 04:32:08 hf-prn-01 labelweb: login ok user=admin from 10.20.0.66\nMar 14 04:33:40 hf-prn-01 labelweb: backup downloaded by admin from 10.20.0.66\nMar 14 04:36:12 hf-prn-01 sshd: Accepted password for svc-print from 10.20.0.66\nMar 14 05:12:47 hf-prn-01 systemd: Started label-sync.service\nMar 18 09:44:30 hf-prn-01 sshd: Accepted publickey for analyst from 10.20.0.129\n' }
              ]
            }),
            tab: H.host('hf-tab-01', '10.20.0.150', 'warehouse'),
            fs: H.host('hf-fs-01', '10.20.0.20', 'servers', {
              users: { analyst: H.analyst({ sudo: true }), scans: { uid: 1005, password: 'Pallet_Scan_2024' } }, motd: 'hf-fs-01 file server',
              services: [H.ssh(), { port: 139, name: 'netbios-ssn', unit: 'smbd', version: 'Samba smbd 4' }, { port: 445, name: 'netbios-ssn', unit: 'smbd', version: 'Samba smbd 4' }],
              files: [
                { path: '/home/scans/2026-03-19-note-118.txt', owner: 'scans', text: 'Delivery note 118: 40 boxes, dock 3\n' },
                { path: '/srv/share/warehouse/shift-plan.txt', text: 'early: 6-14, late: 14-22\n' },
                { path: '/srv/share/accounts/customers_2026.csv', mode: '644', date: 'Mar 02 11:20', text: 'id;name;city;email\n1001;Bright Bikes;Lyon;orders@bright-bikes.example\n1002;Marlow Tea;Leeds;hello@marlow-tea.example\n' },
                { path: '/srv/share/accounts/flag2.txt', mode: '644', text: 'FLAG 2: CQ{every_printer_is_a_computer}\n' },
                { path: '/srv/share/management/salaries.csv', mode: '600', text: 'secret\n' }
              ]
            }),
            dns: H.host('hf-dns-01', '10.20.0.53', 'servers', { zone: '/etc/bind/db.halcyon', services: [H.ssh(), { port: 53, name: 'domain', unit: 'bind9', version: 'ISC BIND 9.18' }], files: [{ path: '/etc/bind/db.halcyon', text: '$ORIGIN halcyon-freight.example.\nintranet 300 IN A 10.20.0.25\n' }] })
          },
          objectives: [
            { title: 'Look at the target', text: 'Scan the printer 10.20.0.140. Which product and version does its web page on port 80 report?',
              answers: ['LabelMaster web 4.1', 'labelmaster 4.1', 'labelmaster web 4.1', '4.1'], why: 'LabelMaster web 4.1. With the exact product you can look up the manual, and manuals often name the factory password.',
              hints: ['nmap with version detection.', '`nmap -sV 10.20.0.140`'] },
            { title: 'Through the front door', text: 'Log in to the printer\'s website from the terminal and get FLAG 1. You will need a form login and a cookie.',
              flag: true, answers: ['CQ{the_manual_was_the_key}'], why: 'A factory password that nobody changed. The backup then gave away a second password in plain text.',
              hints: ['Read the manual in your folder. Send the login with `curl -i -d "user=...&password=..."`, note the cookie in the answer, and send it back with `-b "session=..."` to /backup.', '`curl -i -d "user=admin&password=label4" http://10.20.0.140/login` then `curl -b "session=' + COOKIE + '" http://10.20.0.140/backup`'] },
            { title: 'Inside the printer', text: 'Use what the backup gave you to log in to the printer itself. Somewhere in the home folder is the login for another machine. What is the user name there?',
              answers: ['scans'], reply: ['Label!Roll-7712'], why: 'The printer stores scans on the file server, so it must know a password. Every device that logs in somewhere is also a place to steal a login.',
              hints: ['SSH with the service user from the backup, then list and read the files.', '`ssh svc-print@10.20.0.140` then `cat scan-to-folder.conf`'] },
            { title: 'The next room', text: 'Go on from the printer to the file server, and find FLAG 2. It is not in the home folder.',
              flag: true, answers: ['CQ{every_printer_is_a_computer}'], reply: ['Pallet_Scan_2024'], why: 'This is [[pivoting|pivoting]]: the office may not use SSH to the file server, but the printer may. The customer list lies next to the flag, readable for a scan account. This is how a printer becomes a data leak.',
              hints: ['SSH from the printer to 10.20.0.20 with the user from the config file. Then search the whole machine for names with flag.', '`ssh scans@10.20.0.20` then `find / -name "flag*" 2>/dev/null` then `cat /srv/share/accounts/flag2.txt`'] },
            { title: 'The first minute', text: 'Attack part done. Now the investigation. On the printer, find out when the attacker logged in to its website successfully for the first time. Give the time like 12:34:56.',
              answers: ['04:32:08'], why: '04:32:08 on 14 March, from 10.20.0.66: the hidden box from Recon. Now the chain is complete: open door, hidden box, printer, DNS, customer data.',
              hints: ['Leave the file server with exit. The logs are in /var/log. The box behind the shelf had 10.20.0.66.', '`exit` then `grep 10.20.0.66 /var/log/auth.log`'] },
            { title: 'Pull the parasite', text: 'A service on the printer sends the secrets out. Stop it, also for the next restart. Printing (port 9100) must keep working. Your own account may use sudo on the printer.',
              check: net => { const s = net.hosts.prn.services.find(x => x.port === 40404); return s.on ? 'The secret channel is still running on the printer.' : s.enabled ? 'It is stopped, but it will start again after a restart.' : net.hosts.prn.services.some(x => x.port === 9100 && x.on) ? '' : 'Printing is off too. Press Reset machines.'; },
              solve: [['prn', 'systemctl disable --now label-sync']], why: 'The channel is dead. The script stays as evidence. After a real case like this you would reinstall the printer, because you never know what else was changed.',
              hints: ['Go back to hf-scan-01 and log in to the printer as yourself. List the services and look for one that does not belong. In /opt you see what it does.', '`exit` then `ssh 10.20.0.140` then `sudo systemctl disable --now label-sync`'] },
            { title: 'Close the path', text: 'On the router, make sure the printer can never again open a connection to the servers. Read /etc/iptables/plan.txt first: some things must keep working.',
              check: net2.contained, flag: true, award: 'CQ{segment_or_suffer}',
              solve: [['gw', 'iptables -I FORWARD 2 -s 10.20.0.140 -j DROP']],
              why: 'One rule, right after the rule for answers: the printer may answer, but not ask. The position decides: at the end of the list it would do nothing.',
              hints: ['The rules that let the printer out are already there, so a new rule at the END never gets a turn. Insert a DROP for 10.20.0.140 right after the ESTABLISHED,RELATED rule.', '`exit` then `ssh 10.20.0.65` then `sudo iptables -I FORWARD 2 -s 10.20.0.140 -j DROP`'] }
          ]
        }
      },
      {
        type: 'choice', title: 'The final report', intro: 'The director wants to know what it means for the company.',
        questions: [
          { q: 'Which finding do you put first in the report?', options: [
            { text: 'The label printer has version 4.1 of its web page.', why: 'No. That is a detail for the appendix.' },
            { text: 'From a printer with a factory password, anyone could read the customer list.', correct: true, why: 'Correct. Start with the risk for the company in one plain sentence. The technical steps follow after it.' },
            { text: 'The command nmap -sV was used on 20 March to scan the printer.', why: 'No. How you worked belongs into the method section.' }] },
          { q: 'What fixes the cause, not only this one case?', options: [
            { text: 'A new rule: no device goes online before its factory password is changed.', correct: true, why: 'Correct. Add a check to the process for new devices, and scan regularly for factory passwords.' },
            { text: 'Replacing this printer with one from another company.', why: 'No. The next printer has a factory password too.' },
            { text: 'Blocking the address 10.20.0.66 on every firewall.', why: 'No. The next attacker has another address.' }] },
          { q: 'The account "scans" could read the customer list. What was wrong?', options: [
            { text: 'Its password was too short to be safe.', why: 'No. It was not guessed. It was read from a file.' },
            { text: 'The file server should not have an SSH service at all.', why: 'Partly useful, but the same account could read the list through file sharing too.' },
            { text: 'It could read far more than the folder for scans.', correct: true, why: 'Correct. Least privilege again: write to one folder, read nothing else. Then the stolen password would have been nearly worthless.' }] },
          { q: 'You found passwords and customer data during the test. What do you do with them?', options: [
            { text: 'Keep a private copy, as proof that you really were inside.', why: 'No. That would be a data leak of its own.' },
            { text: 'Show only what is needed as proof, protect it, and delete it afterwards.', correct: true, why: 'Correct. Black out personal data in the report and agree on when the rest is destroyed. Trust is the capital of a tester.' },
            { text: 'Send the complete files to all managers, so they understand the risk.', why: 'No. More copies mean more risk.' }] }
        ],
        hints: ['Risk first, details later. Cause before symptom.', 'Think about rights, and about your own responsibility for the data.']
      }
    ],
    real: { guide: 'safe', text: 'You are ready for real training machines. Read the safety rules first. Then try beginner rooms about networks and nmap on TryHackMe. At home, check one thing today: does your own router still have its factory password?' },
    debrief: {
      defended: ['You retraced the whole attack, from the open door to the customer list.', 'The secret channel is gone, and the printer can answer but no longer ask.', 'The report names the cause: factory passwords, stored logins and too many rights.'],
      learned: ['A penetration test: scope, scan, get in, move on, prove it, clean up, report.', 'Every device with a network plug is a computer: printers, cameras, door controllers.', 'Pivoting turns the weakest machine into a bridge. Segmentation takes the bridge away.', 'The best finding is worth nothing without a report that people understand.']
    }
  });
})();
