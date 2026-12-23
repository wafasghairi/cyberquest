/* World 2, Mission 5: Poisoned (medium lab) */
(() => {
  const H = CQ.halcyon, EVIL = '02:42:ac:1f:09:63', REAL = '52:54:00:1c:20:02', ZONE = '/etc/bind/db.halcyon';
  const arp = [{ t: '10:40:00.112040', arp: 'Request who-has 10.20.0.65 tell 10.20.0.70' }, { t: '10:40:00.112391', arp: 'Reply 10.20.0.65 is-at ' + REAL }];
  for (let i = 0; i < 17; i++) {
    arp.push({ t: '10:4' + (1 + Math.floor(i * 2 / 60)) + ':' + String((i * 2) % 60).padStart(2, '0') + '.500113', arp: 'Reply 10.20.0.65 is-at ' + EVIL });
    if (i % 6 === 2) arp.push({ t: '10:41:' + String(i * 2).padStart(2, '0') + '.830020', arp: 'Request who-has 10.20.0.80 tell 10.20.0.70' }, { t: '10:41:' + String(i * 2).padStart(2, '0') + '.830455', arp: 'Reply 10.20.0.80 is-at 52:54:00:1c:21:50' });
  }
  const ZTEXT = ip => '$ORIGIN halcyon-freight.example.\n; servers\nhf-fs-01    300 IN A 10.20.0.20\nhf-web-01   300 IN A 10.20.0.25\nintranet    300 IN A ' + ip + '\npayroll     300 IN A 10.20.0.28\n';

  CQ.addMission({
    id: 'w2-m5', world: 2, code: 'M5', level: 'Medium lab', title: 'Poisoned', xp: 280, minutes: 45,
    briefing: {
      from: 'Ops Lead Sam',
      lines: [
        'Three people say the intranet "looks a bit different today" and asks for their password twice.',
        'Someone may be standing between our staff and our servers: a [[mitm|man in the middle]].',
        'Networks run on trust: devices believe whoever answers first. Find out who is lying, repair it, and find the account that was used.',
        'As always, a [[simulation]]. On a real network, tricks like these are a crime without permission.'
      ]
    },
    steps: [
      {
        type: 'lab', title: 'Who is lying?',
        intro: 'You are on hf-scan-01 in the office zone, and this machine is affected too. arp.pcap is a recording from this morning.',
        lab: {
          scope: ['10.20.0.0/24'], start: { host: 'scan', user: 'analyst' }, dns: 'dns',
          hosts: {
            scan: H.desk({}, { users: { analyst: H.analyst({ sudo: true }) }, resolver: '10.20.0.53', arp: { '10.20.0.65': EVIL },
              files: [{ path: '/home/analyst/arp.pcap', owner: 'analyst', packets: arp }, { path: '/home/analyst/note.txt', owner: 'analyst', text: 'router, office side   10.20.0.65\nDNS server            10.20.0.53\nintranet (hf-web-01)  10.20.0.25\n' }] }),
            gw: H.router(),
            pc: H.host('hf-ws-031', '10.20.0.80', 'office', { services: [], users: {} }),
            evil: { hostname: 'laptop', mac: EVIL, gateway: '10.20.0.65', ifaces: [{ name: 'eth0', ip: '10.20.0.99/26', lan: 'office' }], services: [{ port: 80, name: 'http', version: 'nginx', http: { server: 'nginx', handler: req => (req.path === '/collect' ? { code: 200, body: 'ok\n' } : { code: 200, body: '<h1>Halcyon Freight intranet</h1>\n<p>Your session has expired. Please log in again.</p>\n<form action="/collect" method="post">\n  <input name="user"> <input name="password" type="password">\n</form>\n<!-- copy of the real page. passwords go to /collect\n     FLAG 1: CQ{trust_is_not_a_protocol} -->\n' }) } }] },
            web: H.host('hf-web-01', '10.20.0.25', 'servers', { services: [H.ssh(), { port: 443, name: 'https', unit: 'nginx', tls: true, version: 'nginx 1.22', http: { server: 'nginx', pages: { '/': '<h1>Halcyon Freight intranet</h1>\n' } } }] }),
            dns: H.host('hf-dns-01', '10.20.0.53', 'servers', {
              zone: ZONE, users: { analyst: H.analyst({ sudo: true }) },
              services: [H.ssh(), { port: 53, name: 'domain', unit: 'bind9', desc: 'BIND domain name server', version: 'ISC BIND 9.18', conf: ZONE }],
              files: [{ path: ZONE, date: 'Mar 19 09:58', text: ZTEXT('10.20.0.99') }, { path: '/var/log/dns-changes.log', text:
                '2026-02-02 14:11:09 user=analyst from=10.20.0.10 add payroll A 10.20.0.28\n2026-03-18 08:20:44 user=analyst from=10.20.0.70 set hf-web-01 A 10.20.0.25\n2026-03-18 08:21:02 user=analyst from=10.20.0.70 set intranet A 10.20.0.25\n2026-03-19 09:58:37 user=svc-print from=10.20.0.140 set intranet A 10.20.0.99\n' }]
            })
          },
          objectives: [
            { title: 'Two addresses, one card', text: 'Each network card has its own MAC address. Look at all your office neighbours. Which IP address claims the SAME MAC address as the router 10.20.0.65?',
              learn: 'Machines find each other with [[arp|ARP]]: "who has 10.20.0.65?" - "I do, my MAC is ...". Nobody checks the answer. Talk to all neighbours first (a scan does that), then list them with `ip neigh`.',
              answers: ['10.20.0.99'], why: '10.20.0.99 and the router show the same MAC. Your machine sends everything meant for the router to 10.20.0.99. That machine reads it and passes it on, so nobody notices.',
              hints: ['Scan 10.20.0.64/26 with -sn, then look for a MAC that appears twice in `ip neigh`.', '`nmap -sn 10.20.0.64/26` then `ip neigh`'] },
            { title: 'Count the lies', text: 'Look at arp.pcap. How many replies give the wrong MAC address for the router?',
              learn: 'The first answer in the recording is the true one. Attackers repeat their lie again and again, because the memory of a device fades.',
              answers: ['17'], why: '17 answers that nobody asked for, one every two seconds. This pattern is called [[arp-spoofing|ARP spoofing]].',
              hints: ['Filter for the wrong MAC address and count the lines.', '`tcpdump -n -r arp.pcap arp | grep -c 02:42:ac:1f:09:63`'] },
            { title: 'Ask the router itself', text: 'Before you repair anything you need the truth from a source you trust. Log in to the router. What is the real MAC address of its office side, 10.20.0.65?',
              learn: 'SSH protects you even here: it checks the key of the machine, and a man in the middle does not have it. That is why "host key has changed" is a warning you should never ignore.',
              answers: [REAL], why: 'It matches the first, honest answer in the recording. Two sources agree: now you can act.',
              hints: ['`ssh 10.20.0.65`, then find the card that has 10.20.0.65.', '`ssh 10.20.0.65` then `ip a`'] },
            { title: 'Pin the truth', text: 'On hf-scan-01, set the right MAC address for 10.20.0.65 permanently, so that no reply can change it.',
              learn: '`man ip` shows the form at the end. The word permanent matters: without it, the next false reply wins again.',
              check: net => { const h = net.hosts.scan; return h.arp['10.20.0.65'] !== REAL ? 'hf-scan-01 still has the wrong MAC address for 10.20.0.65.' : !h.fixed.has('10.20.0.65') ? 'The address is right, but not permanent. The next false reply will overwrite it.' : ''; },
              solve: [['scan', 'ip neigh replace 10.20.0.65 lladdr ' + REAL + ' nud permanent dev eth0']],
              why: 'Your machine is safe. For a whole company you do not do this by hand: switches can check ARP answers themselves (dynamic ARP inspection).',
              hints: ['Go back to hf-scan-01. Use sudo ip neigh replace with the real MAC and nud permanent.', '`exit` then `sudo ip neigh replace 10.20.0.65 lladdr ' + REAL + ' nud permanent dev eth0`'] },
            { title: 'The wrong phone number', text: 'The office is not the only problem. Ask the company DNS server for intranet.halcyon-freight.example. Which address does it give?',
              learn: '`dig NAME +short` asks the DNS server. Compare with note.txt.',
              answers: ['10.20.0.99'], why: 'The same machine again, but a second trick: the official phone book itself is wrong. This hits all zones, also people who never talked to the attacker directly.',
              hints: ['Use dig with the full name.', '`dig intranet.halcyon-freight.example +short`'] },
            { title: 'Look at the fake', text: 'Fetch the page behind the wrong address and read its source. Find FLAG 1.',
              learn: '`curl` shows the source of a page, including comments that a browser hides.',
              flag: true, answers: ['CQ{trust_is_not_a_protocol}'], why: 'A perfect copy that sends each password to the attacker. Note what is missing: it runs on http. The attacker has no valid certificate for our name, so https would show a warning.',
              hints: ['curl the intranet name with http.', '`curl http://intranet.halcyon-freight.example/`'] },
            { title: 'Repair the phone book', text: 'Correct the record on the DNS server 10.20.0.53. The intranet lives at 10.20.0.25. Make sure the server really uses your correction.',
              learn: 'The records are in `/etc/bind/db.halcyon`, the service is bind9. Remember nginx: a changed file alone changes nothing. On a real server you also raise the serial number in this file.',
              check: net => (net.zone(net.hosts.dns)['intranet.halcyon-freight.example'] === '10.20.0.25' ? '' : /intranet\s+300 IN A 10\.20\.0\.25/.test(net.hosts.dns.fs[ZONE].text) ? 'The file is right, but the server still answers from its memory. Reload bind9.' : 'dig still gives the wrong address for the intranet.'),
              solve: [['dns', "sed -i '/^intranet/s/10.20.0.99/10.20.0.25/' " + ZONE], ['dns', 'systemctl reload bind9']],
              why: 'All zones reach the real intranet again. Devices remember old answers for a while (here 300 seconds), so give it five minutes.',
              hints: ['Log in to 10.20.0.53, change the intranet line with sudo nano or sed, then reload bind9.', "`ssh 10.20.0.53` then `sudo sed -i 's/10.20.0.99/10.20.0.25/' /etc/bind/db.halcyon` then `sudo systemctl reload bind9`"] },
            { title: 'Whose hand was it?', text: 'The DNS server writes a log of changes in /var/log. Which account made the false change?',
              learn: 'Logs answer who, from where and when. Look at the last entry, and at the address behind from=.',
              answers: ['svc-print'], why: 'svc-print, coming from 10.20.0.140: the label printer again. A printer account with the right to change DNS! It was given far too many rights, and someone controls it.',
              hints: ['List /var/log and read the newest line of the DNS log.', '`tail -n 1 /var/log/dns-changes.log`'] }
          ]
        }
      },
      {
        type: 'choice', title: 'Trust, but verify', intro: 'Turn what you found into lasting protection.',
        questions: [
          { q: 'Which measure stops ARP lies for a whole office at once?', options: [
            { text: 'A stronger Wi-Fi password.', why: 'No. The attacker was already inside the network.' },
            { text: 'Switches that compare ARP answers with the DHCP records.', correct: true, why: 'Correct. With DHCP snooping and dynamic ARP inspection, the switch drops answers that do not match.' },
            { text: 'Asking everybody to restart their computer in the morning.', why: 'No. The false replies continue every two seconds.' }] },
          { q: 'The fake page looked perfect. What would have warned the staff?', options: [
            { text: 'The browser: no valid certificate for that name over HTTPS.', correct: true, why: 'Correct. A [[certificate]] proves who a server is. Train people to stop at certificate warnings, and serve the intranet only over HTTPS, as you set up in On the Wire.' },
            { text: 'The colours: a copied page always looks slightly different.', why: 'No. Copies can be identical.' },
            { text: 'The speed: fake pages always load noticeably slower.', why: 'No. You cannot rely on that.' }] },
          { q: 'What was the deeper mistake behind the DNS change?', options: [
            { text: 'The DNS server did not use a complicated enough port number.', why: 'No. Port numbers do not protect.' },
            { text: 'The DNS server kept a log that the attacker could have read.', why: 'No. The log is how you solved the case.' },
            { text: 'A printer account was allowed to change DNS records.', correct: true, why: 'Correct. [[least-privilege|Least privilege]]: each account gets only the rights it needs for its work. A printer prints.' }] }
        ],
        hints: ['Which device sees all ARP answers in the office? What proves the identity of a website?', 'Compare what the printer account could do with what a printer needs.']
      }
    ],
    real: { guide: 'wsl', text: 'On your own computer, compare: in Windows PowerShell `arp -a` lists your neighbours, and `nslookup example.com` asks DNS. Find the MAC address of your own router. In a healthy network, no other device shares it.' },
    debrief: {
      defended: ['You exposed a man in the middle and a poisoned DNS record, and sent staff back to the real intranet.', 'You traced both to one hijacked account on the label printer.'],
      learned: ['ARP and plain DNS believe any answer. Check against a second source before you act.', 'The same MAC address on two IPs is a strong sign of ARP spoofing.', 'SSH keys and HTTPS certificates still protect you when the network lies.', 'Least privilege limits what a stolen account can do.']
    }
  });
})();
