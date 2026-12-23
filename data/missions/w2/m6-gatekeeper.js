/* World 2, Mission 6: Gatekeeper (medium lab) */
(() => {
  const H = CQ.halcyon, S = '10.20.0.0/26', O = '10.20.0.64/26', W = '10.20.0.128/26';
  const smb = { port: 445, name: 'netbios-ssn', unit: 'smbd', version: 'Samba smbd 4' }, print = { port: 9100, name: 'jetdirect', unit: 'cups' };
  /* [from, to, port, allowed, sentence] */
  const FLOWS = [
    ['scan', 'fs', 445, 1, 'the office must reach file sharing (445) on the servers'], ['scan', 'web', 443, 1, 'the office must reach the intranet (443)'], ['scan', 'db', 22, 1, 'administrators in the office must reach the servers with SSH (22)'],
    ['scan', 'prn', 9100, 1, 'the office must be able to print in the warehouse (9100)'], ['fs', 'prn', 9100, 1, 'the file server must be able to print labels (9100)'], ['tab', 'fs', 445, 1, 'warehouse tablets must save files on hf-fs-01 (445)'],
    ['tab', 'db', 5432, 0, 'the warehouse can still reach the customer database (5432)'], ['tab', 'db', 22, 0, 'the warehouse can still use SSH to the servers (22)'], ['tab', 'web', 445, 0, 'the warehouse may use 445 only on hf-fs-01, not on other servers'], ['tab', 'scan', 22, 0, 'the warehouse can still reach the office'],
    ['scan', 'db', 5432, 0, 'the office can still reach the database directly (5432). Only the web server needs it, and it is in the same zone'], ['fs', 'scan', 22, 0, 'the servers can still open connections to the office'], ['scan', 'prn', 80, 0, 'the office can still reach the printer website (80), which is not in the plan']
  ];
  const flows = net => {
    if (net.hosts.gw.policy !== 'DROP') return 'The default is still ACCEPT: everything you forget stays open. Set the policy to DROP.';
    const bad = FLOWS.find(f => !!net.reach(net.hosts[f[0]], net.ipOf(net.hosts[f[1]]), f[2]) !== !!f[3]);
    return bad ? (bad[3] ? 'Blocked, but needed: ' : 'Open, but forbidden: ') + bad[4] + '.' : '';
  };
  const extra = { port: 80, name: 'http', version: 'label printer admin page', http: { server: 'printer', pages: { '/': '<h1>hf-prn-01</h1>\n' } } };
  const RULES = ['iptables -F', 'iptables -A FORWARD -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT', 'iptables -A FORWARD -s ' + O + ' -d ' + S + ' -p tcp --dport 22 -j ACCEPT', 'iptables -A FORWARD -s ' + O + ' -d ' + S + ' -p tcp --dport 443 -j ACCEPT', 'iptables -A FORWARD -s ' + O + ' -d ' + S + ' -p tcp --dport 445 -j ACCEPT',
    'iptables -A FORWARD -s ' + O + ' -d ' + W + ' -p tcp --dport 9100 -j ACCEPT', 'iptables -A FORWARD -s 10.20.0.20 -d ' + W + ' -p tcp --dport 9100 -j ACCEPT', 'iptables -A FORWARD -s ' + W + ' -d 10.20.0.20 -p tcp --dport 445 -j ACCEPT', 'iptables -P FORWARD DROP'];

  CQ.addMission({
    id: 'w2-m6', world: 2, code: 'M6', level: 'Medium lab', title: 'Gatekeeper', xp: 300, minutes: 50,
    briefing: {
      from: 'Ops Lead Sam',
      lines: [
        'While you hunted the liar, other people "quickly fixed" the [[firewall]] on the router. Now nobody understands it.',
        'Read the rules like code: top to bottom, first match wins.',
        'Then throw them away and build it properly: block everything, allow only what is in the plan. This is called [[default-deny|default deny]].',
        'Afterwards I will attack it from the warehouse. In the [[simulation]], of course.'
      ]
    },
    steps: [
      {
        type: 'lab', title: 'Rebuild the firewall',
        intro: 'traffic-plan.txt says who may talk to whom. The rules live on the router, 10.20.0.65.',
        lab: {
          scope: ['10.20.0.0/24'], start: { host: 'scan', user: 'analyst' },
          hosts: {
            scan: H.desk({ 'traffic-plan.txt':
              'TRAFFIC PLAN (everything not listed is forbidden)\n\nzones:  servers 10.20.0.0/26   office 10.20.0.64/26   warehouse 10.20.0.128/26\n\nfrom        to              port   why\noffice      servers         22     administration\noffice      servers         443    intranet\noffice      servers         445    file sharing\noffice      warehouse       9100   printing\nhf-fs-01    warehouse       9100   automatic labels   (10.20.0.20)\nwarehouse   hf-fs-01 only   445    delivery notes     (10.20.0.20)\n\nAnswers to allowed connections must pass.\nThe web server and the database are in the same zone: their traffic does not cross the router.\n' }, { services: [H.ssh()] }),
            gw: H.router({ files: [{ path: '/etc/iptables', dir: true }, { path: '/etc/iptables/notes.txt', text: 'rule 1  tom    office needs servers\nrule 2  tom    delivery notes\nrule 3  ?      TEMPORARY, scanner test, remove on friday\nrule 4  sam    block warehouse to servers\nrule 5  tom    printing\n' }],
              rules: [{ s: O, d: S }, { s: W, d: S, p: 'tcp', port: 445 }, { s: W, d: S }, { s: W, d: S, j: 'DROP' }, { d: W }] }),
            fs: H.host('hf-fs-01', '10.20.0.20', 'servers', { services: [H.ssh(), smb] }),
            web: H.host('hf-web-01', '10.20.0.25', 'servers', { services: [H.ssh(), { port: 443, name: 'https', unit: 'nginx', version: 'nginx 1.22', tls: true, http: { server: 'nginx', pages: { '/': '<h1>Halcyon Freight intranet</h1>\n' } } }, smb] }),
            db: H.host('hf-db-01', '10.20.0.30', 'servers', { services: [H.ssh(), { port: 5432, name: 'postgresql', unit: 'postgresql', version: 'PostgreSQL DB 15' }] }),
            prn: H.host('hf-prn-01', '10.20.0.140', 'warehouse', { services: [extra, print] }),
            tab: H.host('hf-tab-01', '10.20.0.150', 'warehouse', { users: { analyst: H.analyst({ password: 'tablet-test-9' }) }, motd: 'hf-tab-01 warehouse tablet. Test account for the security team.' })
          },
          objectives: [
            { title: 'Find the dead rule', text: 'List the rules on the router with numbers. One rule can never match anything, because an earlier rule catches all its traffic first. Which number?',
              learn: '`sudo iptables -L --line-numbers` prints a table. Take one imagined packet, for example tablet to database, and walk down the list until something matches.',
              answers: ['4', 'rule 4'], why: 'Rule 4 should protect the servers, but rule 3 already lets the same traffic through. The protection exists on paper only.',
              hints: ['Two rules have exactly the same source and destination. The lower one never gets a turn.', '`ssh 10.20.0.65` then `sudo iptables -L --line-numbers`: the lower one of the two equal rules, rule 4.'], calc: true },
            { title: 'Find the culprit', text: 'Read the notes in /etc/iptables. Since when nobody knows, but which rule was only meant to be temporary?',
              learn: '"Temporary" rules are among the most common firewall problems. A good rule has an owner, a reason and an end date.',
              answers: ['3', 'rule 3'], why: 'Rule 3: no name, no date, and it opens the whole server zone. Because of it, the wall you built in Subnets had a hole.',
              hints: ['Read notes.txt in /etc/iptables.', '`cat /etc/iptables/notes.txt`'] },
            { title: 'Default deny', text: 'Build the firewall from the traffic plan: delete all old rules, allow what is listed, drop everything else. Check as often as you like after the first try; each message tells you one thing that is wrong.',
              learn: 'Six lines in the plan plus one rule for answers. `-F` deletes all rules and `-P FORWARD DROP` sets the default. One port: `-p tcp --dport 443`. One machine: just its address. Set the default LAST: with only DROP and no rules, you would cut off everyone at once.',
              check: flows, solve: RULES.map(r => ['gw', r]), flag: true, award: 'CQ{nothing_passes_without_a_reason}',
              why: 'Seven rules that a human can read, and a safe default. Everything nobody thought of is now closed instead of open.',
              hints: ['Begin with -F and the ESTABLISHED,RELATED rule. Then one ACCEPT per line of the plan with -s, -d, -p tcp and --dport. Then the policy.', RULES.map(r => '`sudo ' + r + '`').join(' then ')] },
            { title: 'Keep it', text: 'Save the rules so that they survive a restart.', learn: 'You solved this in Subnets: /etc/iptables/rules.v4, and the trap with > and sudo.',
              check: net => { const f = net.hosts.gw.fs['/etc/iptables/rules.v4']; return !f ? 'There is no /etc/iptables/rules.v4 yet.' : f.text.split('\n').filter(l => l.startsWith('-A')).length !== net.hosts.gw.rules.length || !/:FORWARD DROP/.test(f.text) ? 'The file does not contain your current rules.' : flows(net); },
              solve: [['gw', 'iptables-save > /etc/iptables/rules.v4']], why: 'Saved. A good habit: keep each version with a date, so you can go back.',
              hints: ['Pipe iptables-save into sudo tee.', '`sudo iptables-save | sudo tee /etc/iptables/rules.v4`'] },
            { title: 'Attack it', text: 'Now play the attacker on the warehouse tablet. The office can no longer log in there, so use the test terminal: `ssh` from hf-scan-01 will time out, which is correct! For this test, scan as the tablet with the prepared command `as-tablet COMMAND`. How many ports in the whole server zone are open to the tablet?',
              learn: 'A strict firewall also drops the "are you there?" question, so nmap thinks all machines are off. `-Pn` tells nmap: skip that question, just try the ports.',
              answers: ['1', 'one'], why: 'One: file sharing on hf-fs-01, exactly as planned. "Host seems down" does not mean "nothing there": without -Pn you would have reported the wrong result.',
              hints: ['Go back to hf-scan-01. Try the scan of 10.20.0.0/26 with and without -Pn and count "open".', '`exit` then `as-tablet nmap -Pn 10.20.0.0/26 | grep -c open`'] }
          ]
        }
      },
      {
        type: 'choice', title: 'Rules for rules', intro: 'Sam wants the firewall to stay clean this time.',
        questions: [
          { q: 'A colleague needs a port opened "just for a test until Friday". What do you do?', options: [
            { text: 'Open it with a name, a reason and an end date, and check on Friday.', correct: true, why: 'Correct. Rule 3 had none of these. Many teams review all rules every few months.' },
            { text: 'Refuse. A good firewall never changes after it has been built.', why: 'No. Work changes, and people then look for ways around the security team.' },
            { text: 'Open the whole zone, so that the colleague does not have to ask again.', why: 'No. That is how the mess started.' }] },
          { q: 'The printer was hijacked. What does your firewall change for the attacker now?', options: [
            { text: 'Nothing. The attacker still controls the printer.', why: 'Not quite. The printer is still hijacked, but it can reach far less.' },
            { text: 'The attacker is locked out of the printer for good.', why: 'No. Whoever controls the printer still controls it. You need to clean it.' },
            { text: 'From the printer, only one port on one server is still reachable.', correct: true, why: 'Correct. That is the value of segmentation: it buys time and limits the damage. Cleaning the printer comes next.' }] },
          { q: 'Can a port firewall like this one stop DNS tunnelling?', options: [
            { text: 'Yes, because the secret names contain forbidden letters.', why: 'No. This firewall looks at addresses and ports, not at the names inside.' },
            { text: 'Not by itself: the questions travel through an allowed door.', correct: true, why: 'Correct. You need to look into the content too: DNS filtering, monitoring, and alerts for strange names.' },
            { text: 'Yes, because the default is DROP and DNS is therefore blocked.', why: 'Only where no DNS is needed. As soon as DNS is allowed, the tunnel can use it.' }] }
        ],
        hints: ['Owner, reason, end date.', 'The firewall sees addresses and ports. What does it not see?']
      }
    ],
    real: { guide: 'wsl', text: 'Your own Windows has a firewall too. Open "Windows Defender Firewall with Advanced Security" and only look: which programs may accept connections? Do not delete rules you do not understand.' },
    debrief: {
      defended: ['You replaced a firewall that nobody understood with seven rules that follow a plan.', 'The hijacked printer can now reach one port instead of the whole server zone.'],
      learned: ['First match wins, so order is everything and dead rules hide in plain sight.', 'Default deny: what you forget is closed, not open.', 'Test from the attacker\'s side, and use -Pn when the firewall swallows pings.', 'Each rule needs an owner, a reason and an end date.']
    }
  });
})();
