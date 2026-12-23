/* World 2, Mission 4: On the Wire (medium lab) */
(() => {
  const H = CQ.halcyon;
  /* Build the recording: small helpers keep the packets readable. */
  const P = [];
  let sec = 8 * 3600 + 12 * 60;
  const t = add => { sec += add; const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60; return [h, m, Math.floor(s)].map(x => String(x).padStart(2, '0')).join(':') + '.' + String(Math.round((s % 1) * 1e6)).padStart(6, '0'); };
  const p = (a, b, f, text, note, len) => P.push({ t: t(0.004), a, b, f, text: text || '', note: note || '', len });
  const dns = (c, sp, name, ip) => { P.push({ t: t(0.9), a: c + '.' + sp, b: '10.20.0.53.53', udp: true, note: (sp % 9000 + 1000) + '+ A? ' + name + '. (' + (name.length + 18) + ')', text: name }); P.push({ t: t(0.002), a: '10.20.0.53.53', b: c + '.' + sp, udp: true, note: (sp % 9000 + 1000) + (ip ? ' 1/0/0 A ' + ip : ' NXDomain') + ' (' + (name.length + 34) + ')' }); };
  const open = (c, s) => { t(1.1); p(c, s, 'S'); p(s, c, 'S.'); p(c, s, '.'); };
  const web = '10.20.0.25', kito = '10.20.0.81', lm = '10.20.0.22', prn = '10.20.0.140';

  dns(kito, 41200, 'intranet.halcyon-freight.example', web);
  open(kito + '.51532', web + '.80');
  p(kito + '.51532', web + '.80', 'P.', 'GET / HTTP/1.1\nHost: intranet.halcyon-freight.example\nUser-Agent: Mozilla/5.0', 'HTTP: GET / HTTP/1.1');
  p(web + '.80', kito + '.51532', 'P.', 'HTTP/1.1 200 OK\nServer: nginx\n\n<h1>Halcyon Freight intranet</h1>\n<form action="/login" method="post">', 'HTTP: HTTP/1.1 200 OK');
  t(9);
  p(kito + '.51532', web + '.80', 'P.', 'POST /login HTTP/1.1\nHost: intranet.halcyon-freight.example\nContent-Type: application/x-www-form-urlencoded\n\nuser=k.ito&password=lantern-Quay-58', 'HTTP: POST /login HTTP/1.1');
  p(web + '.80', kito + '.51532', 'P.', 'HTTP/1.1 302 Found\nLocation: /home\nSet-Cookie: session=7f3a9c21', 'HTTP: HTTP/1.1 302 Found');
  p(kito + '.51532', web + '.80', 'F.'); p(web + '.80', kito + '.51532', 'F.');
  dns(lm, 38811, 'payroll.halcyon-freight.example', '10.20.0.28');
  open(lm + '.49810', '10.20.0.28.443');
  p(lm + '.49810', '10.20.0.28.443', 'P.', '....ClientHello.... server_name=payroll.halcyon-freight.example ....', 'TLS ClientHello', 517);
  p('10.20.0.28.443', lm + '.49810', 'P.', '....ServerHello.... ....', 'TLS ServerHello', 1390);
  p(lm + '.49810', '10.20.0.28.443', 'P.', '..x.}.K.9.&..rQ...w..).0.Z..e.~..', 'TLS application data', 412);
  p('10.20.0.28.443', lm + '.49810', 'P.', '.4..n.^U..#.s..:.8.G...L.=..v.b..', 'TLS application data', 2048);
  const secret = 'FLAG 2: CQ{dns_can_carry_secrets}', hex = secret.split('').map(c => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
  hex.match(/.{1,22}/g).forEach((x, i) => { dns(prn, 52010 + i, x + '.cargo-sync.example', ''); if (i === 0) dns(kito, 41300, 'intranet.halcyon-freight.example', web); });
  open(prn + '.40022', '10.20.0.20.445'); p(prn + '.40022', '10.20.0.20.445', 'R');

  const CONF = '/etc/nginx/sites-enabled/intranet';
  const START = 'server {\n    listen 80;\n    server_name intranet.halcyon-freight.example;\n    # return 301 https://intranet.halcyon-freight.example$request_uri;\n    root /var/www/intranet;\n}\nserver {\n    listen 443 ssl;\n    server_name intranet.halcyon-freight.example;\n    root /var/www/intranet;\n}\n';
  const site = (req, h) => (!req.tls && /^\s*return 301 https:/m.test(h.live[CONF] || '') ? { code: 301, headers: { Location: 'https://intranet.halcyon-freight.example' + req.path }, body: '' }
    : { code: 200, body: '<h1>Halcyon Freight intranet</h1>\n<form action="/login" method="post">\n  <input name="user"> <input name="password" type="password">\n</form>\n' });

  CQ.addMission({
    id: 'w2-m4', world: 2, code: 'M4', level: 'Medium lab', title: 'On the Wire', xp: 260, minutes: 50,
    briefing: {
      from: 'Ops Lead Sam',
      lines: [
        'We copied a recording from the hidden box you found: traffic from Monday morning, before we cut it off.',
        'I want to know what the attacker could read. Go through the [[packet|packets]] like an investigator.',
        'And something is odd: the label printer asks for very strange names. Find out why.',
        'From this mission on, the help gets shorter. The recording and the people in it are part of the [[simulation]].'
      ]
    },
    steps: [
      {
        type: 'lab', title: 'Read what the attacker read',
        intro: 'The recording is monday.pcap in your folder. `man tcpdump` explains the flags and filters.',
        lab: {
          scope: ['10.20.0.0/24'], start: { host: 'scan', user: 'analyst' }, dns: 'dns',
          hosts: {
            scan: H.desk({ 'note.txt': 'monday.pcap = copy from the hidden box, 16 March, from 08:12\noffice 10.20.0.64/26, servers 10.20.0.0/26, warehouse 10.20.0.128/26\n' }, { files: [
              { path: '/home/analyst/note.txt', owner: 'analyst', text: 'monday.pcap = copy from the hidden box, 16 March, from 08:12\n10.20.0.25   intranet website\n10.20.0.53   DNS server\n10.20.0.140  label printer\n' },
              { path: '/home/analyst/monday.pcap', owner: 'analyst', date: 'Mar 19 08:30', packets: P }] }),
            gw: H.router(),
            web: H.host('hf-web-01', '10.20.0.25', 'servers', {
              users: { analyst: H.analyst({ sudo: true }) },
              services: [H.ssh(), { port: 80, name: 'http', unit: 'nginx', version: 'nginx 1.22', conf: CONF, http: { server: 'nginx', handler: site } }, { port: 443, name: 'https', unit: 'nginx', version: 'nginx 1.22', tls: true, conf: CONF, http: { server: 'nginx', handler: site } }],
              files: [{ path: CONF, text: START }]
            }),
            dns: H.host('hf-dns-01', '10.20.0.53', 'servers', { zone: '/etc/bind/db.halcyon', services: [H.ssh(), { port: 53, name: 'domain', unit: 'bind9', version: 'ISC BIND 9.18', conf: '/etc/bind/db.halcyon' }], files: [{ path: '/etc/bind/db.halcyon', text: '$ORIGIN halcyon-freight.example.\nintranet    300 IN A 10.20.0.25\npayroll     300 IN A 10.20.0.28\n' }] })
          },
          objectives: [
            { title: 'Get an overview', text: 'How many packets are in the recording?', learn: 'tcpdump prints one line per packet. You know a tool that counts lines.',
              answers: [String(P.length)], why: 'Always start with the size and the time range. A real recording of one busy minute can hold a million packets, so filters are everything.',
              hints: ['Send the output of `tcpdump -n -r monday.pcap` to `wc -l`.', '`tcpdump -n -r monday.pcap | wc -l`'] },
            { title: 'The handshake', text: 'Each TCP connection starts with three packets: the [[tcp-handshake|handshake]]. How many connections were STARTED in this recording? Count only the very first packet of each.',
              learn: 'Flags in brackets show the kind of packet: [S] means "hello", [S.] means "hello back", [.] means "confirmed". For grep, a \\ before [ or . takes away its special meaning.',
              answers: ['3'], why: 'Three hellos: to the intranet, to payroll and to the file server. Many [S] without an answer would be the footprint of a port scan.',
              hints: ['Filter with grep for the exact text [S] and count.', '`tcpdump -n -r monday.pcap | grep -c "\\[S\\]"`'] },
            { title: 'Reading over the shoulder', text: 'k.ito logged in to the intranet over plain HTTP, port 80. Which password could the attacker read?',
              learn: '`-A` prints the content of the packets. A filter such as `port 80` at the end keeps the output short.',
              answers: ['lantern-Quay-58'], why: 'Name and password in plain text. HTTP sends a page and a password as readable as a postcard. k.ito must change it today.',
              hints: ['Show the content of port 80 and look for POST /login.', '`tcpdump -n -A -r monday.pcap port 80 | grep password=`'] },
            { title: 'The same with TLS', text: 'l.meyer opened the payroll page at the same time over HTTPS, port 443. Try to read it. Which server NAME is still visible?',
              learn: 'The part of the connection after the greeting is encrypted. But the first greeting, the ClientHello, usually names the server.',
              answers: ['payroll.halcyon-freight.example'], why: '[[tls|TLS]] hides pages, names and passwords. The attacker still learns who talks to which server, when and how much. That is called metadata, and it can tell a lot.',
              hints: ['Same command with port 443, and look at the ClientHello.', '`tcpdump -n -A -r monday.pcap port 443 | grep server_name`'] },
            { title: 'The strange printer', text: 'List the DNS questions of the label printer 10.20.0.140. To which domain do all these strange names belong?',
              learn: 'Combine filters with and: `src ADDRESS and port 53`. In a name, the owner is at the right end, as you learned in The Inbox.',
              answers: ['cargo-sync.example'], why: 'Everything under cargo-sync.example is answered by the owner of that domain. So each question reaches the attacker, even through a strict firewall: the company DNS server passes it on.',
              hints: ['Filter for packets FROM the printer to port 53.', '`tcpdump -n -r monday.pcap src 10.20.0.140 and port 53`'] },
            { title: 'What did it say?', text: 'The left part of each strange name carries a piece of a message, written in hex. Put the pieces together and decode them. Submit the flag.',
              learn: 'Build a chain step by step and look at the result after each step: take the right lines, cut out one column, cut at the first dot, remove line breaks, decode. Tools: `grep`, `cut -d " " -f N`, `cut -d . -f 1`, `tr -d "\\n"`, `xxd -r -p`.',
              flag: true, answers: ['CQ{dns_can_carry_secrets}'], why: 'This is [[dns-tunnel|DNS tunnelling]]: secrets hidden inside ordinary looking questions. The printer has been hijacked. Remember it: you will meet it again.',
              hints: ['The name is column 8 when you cut at spaces. Then cut at the dot and keep part 1.', '`tcpdump -n -r monday.pcap src 10.20.0.140 and port 53 | cut -d " " -f 8 | cut -d . -f 1 | tr -d "\\n" | xxd -r -p`'] },
            { title: 'No more postcards', text: 'Fix the intranet: every visitor on port 80 must be sent to HTTPS. The line is already prepared in the settings of hf-web-01, but switched off. Activate it and check your work.',
              learn: 'The file is `/etc/nginx/sites-enabled/intranet`. A # at the start switches a line off. Edit with `sudo nano FILE`. A service reads its settings only when it starts or reloads. Test with `curl -I http://10.20.0.25/`.',
              check: net => { const h = net.hosts.web, s = h.services.find(x => x.port === 80), go = p => CQ.labweb(h, s, { path: p, tls: false }); return !s.on ? 'nginx does not run any more. Start it again.' : go('/').code === 301 ? '' : /^\s*return 301 https:/m.test(h.fs[CONF].text) ? 'The file is right, but nginx still uses the old settings. Reload it.' : 'http://10.20.0.25/ still shows the login page without encryption.'; },
              solve: [['web', "sed -i 's/# return/return/' " + CONF], ['web', 'systemctl reload nginx']],
              why: 'Port 80 now answers only "come back over HTTPS" (code 301). Real sites add a header called HSTS, so browsers skip port 80 completely next time.',
              hints: ['Log in to 10.20.0.25, remove the # before "return 301", save, then reload nginx with systemctl.', "`ssh 10.20.0.25` then `sudo sed -i 's/# return/return/' /etc/nginx/sites-enabled/intranet` then `sudo systemctl reload nginx`"] }
          ]
        }
      },
      {
        type: 'choice', title: 'What it means', intro: 'The director reads your report and has questions.',
        questions: [
          { q: '"How can we notice DNS tunnelling earlier?"', options: [
            { text: 'Watch for long random names, and for one device asking one domain very often.', correct: true, why: 'Correct. Normal devices ask for short, readable names. Length, randomness and quantity give a tunnel away.' },
            { text: 'Block port 53 for all devices, so that nobody can use DNS any more.', why: 'No. Then no website and hardly any program would work.' },
            { text: 'Look for connections to unknown addresses in the firewall log.', why: 'Not enough. The printer talked only to our own DNS server.' }] },
          { q: '"The payroll page uses HTTPS. So l.meyer was safe?"', options: [
            { text: 'Yes. HTTPS protects against every kind of attack on that page.', why: 'No. HTTPS protects the way, not the two ends.' },
            { text: 'Against listening, yes. Not against a stolen password or a fake page.', correct: true, why: 'Correct. l.meyer\'s password was later stolen by malware on the PC itself. Each defense covers one part.' },
            { text: 'No. The attacker could read it, only a little more slowly.', why: 'No. Without the key, the encrypted content stays unreadable.' }] },
          { q: '"May our own team record traffic like this?"', options: [
            { text: 'Yes, always. The network belongs to the company.', why: 'No. Recordings contain private data of people, and laws protect it.' },
            { text: 'No, never. Recording traffic is illegal in all cases.', why: 'No. It is a normal tool for finding faults and attacks, within limits.' },
            { text: 'With a clear reason, permission and limits, and deleted when no longer needed.', correct: true, why: 'Correct. You saw how much one recording reveals. Handle it like the secrets inside it.' }] }
        ],
        hints: ['What looked different about the printer\'s questions?', 'HTTPS protects data on the way. Think about the ends, and about the people in the recording.']
      }
    ],
    real: { guide: 'wsl', text: 'Record only your own machine: `sudo apt install tcpdump`, then `sudo tcpdump -n -c 20 -i any port 53` while you open a website. You will see your own DNS questions. The free program Wireshark shows the same with colours.' },
    debrief: {
      defended: ['You found out exactly what leaked, so the right person can change the right password.', 'You uncovered a hidden channel out of the company, and closed plain HTTP on the intranet.'],
      learned: ['A TCP connection starts with SYN, SYN-ACK, ACK: [S], [S.], [.].', 'HTTP is a postcard, HTTPS a sealed letter. The address on the outside stays visible.', 'Chains of small tools (`grep`, `cut`, `tr`, `xxd`) answer questions no single tool can.', 'Data can leave through allowed doors: DNS needs watching too.']
    }
  });
})();
