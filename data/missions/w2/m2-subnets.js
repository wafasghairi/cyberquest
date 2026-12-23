/* World 2, Mission 2: Subnets (easy lab) */
(() => {
  /* What must be true at the end. Used by "Check my work". */
  const wall = net => {
    const h = net.hosts, can = (a, b, port) => !!net.reach(h[a], net.ipOf(h[b]), port);
    if (can('tab', 'db', 5432) || can('tab', 'db', 22) || can('tab', 'fs', 445)) return 'The warehouse tablet can still open a connection to the servers. Is there a DROP rule from the warehouse network to the server network, and does no ACCEPT rule match before it?';
    if (!can('scan', 'db', 22) || !can('scan', 'fs', 445)) return 'You blocked too much: the office can no longer reach the servers. Block only traffic that comes FROM the warehouse network.';
    if (!can('scan', 'prn', 9100)) return 'You blocked too much: the office can no longer print in the warehouse.';
    if (!can('fs', 'prn', 9100)) return 'Almost: the file server can no longer print labels in the warehouse. The printer\'s answers go from the warehouse to the servers, so your DROP rule throws them away. Accept answers to open connections BEFORE the DROP rule.';
    return '';
  };

  CQ.addMission({
    id: 'w2-m2',
    world: 2,
    code: 'M2',
    level: 'Easy lab',
    title: 'Subnets',
    xp: 220,
    minutes: 40,
    briefing: {
      from: 'Ops Lead Sam',
      lines: [
        'The hidden box could listen to everything because the whole company shared one flat network. That ends this week.',
        'The network is now cut into zones, called [[subnet|subnets]]: servers, office and warehouse, with a [[router]] between them.',
        'Two problems are left. A printer has stopped answering, and I am not convinced that the zones protect anything yet.',
        'You are the administrator today. In this [[simulation]] your changes are real for the machines: a wrong command can cut you off, exactly like at work.'
      ]
    },
    steps: [
      {
        type: 'sort',
        title: 'Read the borders',
        prompt: 'The old network 10.20.0.0/24 is cut into blocks of 64 addresses, each a /26. A block starts at 0, 64, 128 or 192. The first address of a block names the [[subnet]] and the last one is the [[broadcast-address|broadcast address]]: no device may use these two. Sort the addresses.',
        bins: [
          { id: 'srv', label: 'Servers: 10.20.0.0/26' },
          { id: 'ofc', label: 'Office: 10.20.0.64/26' },
          { id: 'whs', label: 'Warehouse: 10.20.0.128/26' },
          { id: 'no', label: 'No device may use it' }
        ],
        items: [
          { text: '10.20.0.20', bin: 'srv', why: '20 is between 1 and 62.' },
          { text: '10.20.0.62', bin: 'srv', why: '62 is the last usable address of the first block. 63 is its broadcast address.' },
          { text: '10.20.0.65', bin: 'ofc', why: '65 is the first usable address of the second block.' },
          { text: '10.20.0.100', bin: 'ofc', why: '100 is between 65 and 126.' },
          { text: '10.20.0.140', bin: 'whs', why: '140 is between 129 and 190.' },
          { text: '10.20.0.190', bin: 'whs', why: '190 is the last usable address of the third block.' },
          { text: '10.20.0.63', bin: 'no', why: '63 is the last address of the first block: its broadcast address.' },
          { text: '10.20.0.128', bin: 'no', why: '128 is the first address of the third block: it names the network itself.' }
        ],
        hints: [
          'Write the blocks down: 0-63, 64-127, 128-191, 192-255. Usable addresses are everything between the first and the last.',
          'The two forbidden ones are the last address of the first block (63) and the first address of the third block (128).'
        ]
      },
      {
        type: 'lab',
        title: 'Zones that really separate',
        intro: 'You start on hf-scan-01 in the office. Your account logs in to the other machines with an [[ssh-key|SSH key]], so no password is needed: `ssh 10.20.0.65`. Made a mess? Press Reset machines.',
        lab: {
          scope: ['10.20.0.0/24'],
          start: { host: 'scan', user: 'analyst' },
          hosts: {
            scan: {
              hostname: 'hf-scan-01', dns: 'hf-scan-01.halcyon-freight.example', mac: '52:54:00:1c:20:10', gateway: '10.20.0.65',
              ifaces: [{ name: 'eth0', ip: '10.20.0.70/26', lan: 'office' }],
              users: { analyst: { uid: 1000 } },
              files: [
                { path: '/home/analyst/plan.txt', owner: 'analyst', date: 'Mar 18 09:00', text:
                  'NEW NETWORK PLAN\n\nzone        network           router address\nservers     10.20.0.0/26      10.20.0.1\noffice      10.20.0.64/26     10.20.0.65\nwarehouse   10.20.0.128/26    10.20.0.129\n(free)      10.20.0.192/26\n\nmachines\n10.20.0.20    hf-fs-01     file server\n10.20.0.30    hf-db-01     customer database\n10.20.0.70    hf-scan-01   you\n10.20.0.140   hf-prn-01    label printer  (TICKET 118: no longer answers the office!)\n10.20.0.150   hf-tab-01    warehouse tablet\n\nrules we want\n1. warehouse must NOT open connections to the servers\n2. office may reach everything\n3. servers may reach the warehouse (the file server prints labels)\n4. rules must survive a restart of the router\n' }
              ]
            },
            gw: {
              hostname: 'hf-gw-01', dns: 'hf-gw-01.halcyon-freight.example', mac: '52:54:00:1c:20:01', forward: true,
              ifaces: [
                { name: 'eth0', ip: '10.20.0.1/26', lan: 'servers', mac: '52:54:00:1c:20:01' },
                { name: 'eth1', ip: '10.20.0.65/26', lan: 'office', mac: '52:54:00:1c:20:02' },
                { name: 'eth2', ip: '10.20.0.129/26', lan: 'warehouse', mac: '52:54:00:1c:20:03' }
              ],
              users: { analyst: { uid: 1000, key: true, sudo: true } },
              motd: 'hf-gw-01, router between the zones. You are an administrator here (sudo).',
              services: [{ port: 22, name: 'ssh', version: 'OpenSSH 9.2p1 Debian', banner: 'SSH-2.0-OpenSSH_9.2p1 Debian', ssh: true }],
              files: [{ path: '/etc/iptables', dir: true }, { path: '/etc/iptables/README', text: 'Rules in rules.v4 are loaded when the router starts.\nEverything typed by hand is gone after a restart.\n' }]
            },
            fs: { hostname: 'hf-fs-01', dns: 'hf-fs-01.halcyon-freight.example', mac: '52:54:00:1c:20:20', gateway: '10.20.0.1', ifaces: [{ name: 'eth0', ip: '10.20.0.20/26', lan: 'servers' }],
              users: { analyst: { uid: 1000, key: true } },
              services: [{ port: 22, name: 'ssh', version: 'OpenSSH 9.2p1 Debian', banner: 'SSH-2.0-OpenSSH_9.2p1 Debian', ssh: true }, { port: 445, name: 'netbios-ssn', version: 'Samba smbd 4' }] },
            db: { hostname: 'hf-db-01', dns: 'hf-db-01.halcyon-freight.example', mac: '52:54:00:1c:20:30', gateway: '10.20.0.1', ifaces: [{ name: 'eth0', ip: '10.20.0.30/26', lan: 'servers' }],
              users: { analyst: { uid: 1000, key: true } },
              services: [{ port: 22, name: 'ssh', version: 'OpenSSH 9.2p1 Debian', banner: 'SSH-2.0-OpenSSH_9.2p1 Debian', ssh: true }, { port: 5432, name: 'postgresql', version: 'PostgreSQL DB 15' }] },
            prn: { hostname: 'hf-prn-01', dns: 'hf-prn-01.halcyon-freight.example', mac: '52:54:00:1c:20:40', gateway: '10.20.0.129', ifaces: [{ name: 'eth0', ip: '10.20.0.140/24', lan: 'warehouse' }],
              users: { analyst: { uid: 1000, key: true, sudo: true } }, motd: 'hf-prn-01 label printer (Linux based). Labels left: 388',
              services: [{ port: 22, name: 'ssh', version: 'Dropbear sshd', banner: 'SSH-2.0-dropbear', ssh: true }, { port: 9100, name: 'jetdirect' }] },
            tab: { hostname: 'hf-tab-01', dns: 'hf-tab-01.halcyon-freight.example', mac: '52:54:00:1c:20:50', gateway: '10.20.0.129', ifaces: [{ name: 'eth0', ip: '10.20.0.150/26', lan: 'warehouse' }],
              users: { analyst: { uid: 1000, key: true } }, motd: 'hf-tab-01 warehouse tablet. Test account for the security team.',
              services: [{ port: 22, name: 'ssh', version: 'OpenSSH 9.2p1 Debian', banner: 'SSH-2.0-OpenSSH_9.2p1 Debian', ssh: true }] }
          },
          objectives: [
            {
              title: 'Count the seats',
              text: 'Read plan.txt. How many devices can one zone (a /26) hold at most?',
              learn: 'A /26 leaves 32 - 26 = 6 bits for devices, so 2 × 2 × 2 × 2 × 2 × 2 = 64 addresses. Two of them are never for devices. `ipcalc NETWORK` does the sum for you.',
              answers: ['62'],
              why: '64 addresses minus the network address and the broadcast address = 62. The router needs one too, so 61 are left for your own devices.',
              hints: ['Try `ipcalc 10.20.0.0/26` and read the last line.', '`ipcalc 10.20.0.0/26`: the last line says how many hosts fit.']
            },
            {
              title: 'Reproduce the problem',
              text: 'Ticket 118 says the printer 10.20.0.140 does not answer the office. Ping it, then follow the path. What is the last address that still answers on the way?',
              learn: 'Before you fix something, see it fail yourself. `ping -c 2 ADDRESS` tests the whole way there and back. `traceroute ADDRESS` shows the routers on the way.',
              answers: ['10.20.0.65'],
              why: '10.20.0.65, the router. So your side works, and the fault is on the far side of the router: in the warehouse zone or in the printer itself.',
              hints: ['Run `traceroute 10.20.0.140` and look at the last line with a real address.', '`ping -c 2 10.20.0.140` then `traceroute 10.20.0.140`']
            },
            {
              title: 'Find the cause',
              text: 'The router stands in the warehouse zone too. Log in to the router, and from there to the printer. Compare the printer\'s address line with the plan. Which prefix (the number after the /) is set on the printer?',
              learn: '`ssh ADDRESS` can be used again from inside another machine: a jump. The prefix tells a device which addresses are its direct neighbours. All others go to its [[default-gateway|default gateway]].',
              answers: ['/24', '24', '10.20.0.140/24'],
              why: '/24, but the plan says /26. The printer hears your ping! It just believes that 10.20.0.70 is a direct neighbour, calls for it in the warehouse, and never gives the answer to the router. Half-broken connections often have this cause.',
              hints: ['`ssh 10.20.0.65`, then from the router `ssh 10.20.0.140`, then look at your addresses with `ip a`.', '`ssh 10.20.0.65` then `ssh 10.20.0.140` then `ip a`: read the inet line.']
            },
            {
              title: 'Fix the printer',
              text: 'Give the printer the right prefix, /26. Careful: you are connected through the very address you are changing. When the office can reach the printer again, check your work.',
              learn: '`sudo ip addr add NET dev eth0` adds an address and `sudo ip addr del NET dev eth0` removes one. Think about the order: what happens to your session if the only address disappears first?',
              check: net => (net.hosts.prn.ifaces.some(i => i.ip === '10.20.0.140/24') && net.hosts.prn.ifaces.some(i => i.ip === '10.20.0.140/26')
                ? 'Good start: the new address is there. The old /24 one is still set as well and still confuses the printer. Remove it.'
                : !net.reach(net.hosts.scan, '10.20.0.140', 9100) ? 'hf-scan-01 still cannot reach the printer on port 9100. Check the address with ip a on the printer. If you lost the connection, press Reset machines.' : ''),
              solve: [['prn', 'ip addr add 10.20.0.140/26 dev eth0'], ['prn', 'ip addr del 10.20.0.140/24 dev eth0']],
              why: 'The printer now knows that the office is outside its zone and sends answers to the router. Add first, remove second: administrators who do it the other way round get to walk to the machine.',
              hints: ['First add 10.20.0.140/26, then delete 10.20.0.140/24. Both on the printer, both with sudo.', '`sudo ip addr add 10.20.0.140/26 dev eth0` then `sudo ip addr del 10.20.0.140/24 dev eth0`']
            },
            {
              title: 'Think like the attacker',
              text: 'Now test the zones. Imagine someone took over the warehouse tablet 10.20.0.150. Log in there and scan the customer database 10.20.0.30. Which database port is open to the tablet?',
              learn: '`exit` leaves a machine. Always test a separation from the side of the attacker, never only from your own desk.',
              answers: ['5432', '5432/tcp'],
              why: '5432, PostgreSQL. The warehouse can still reach the customer database! Subnets only decide who is a neighbour. A router connects zones: that is its job. Without a rule it passes everything.',
              hints: ['Go to the tablet with `ssh 10.20.0.150`, then use nmap on the database.', '`exit` then `exit` then `ssh 10.20.0.150` then `nmap 10.20.0.30`']
            },
            {
              title: 'Build the wall',
              text: 'On the router, block connections from the warehouse to the servers. The other rules in plan.txt must keep working: the file server still prints labels. Then check your work.',
              learn: '`sudo iptables -S` lists the rules. `man iptables` explains the parts. Rules are read from top to bottom and the first match decides. Remember that a conversation has two directions: a [[stateful-firewall|stateful]] rule can recognise answers.',
              check: wall,
              solve: [['gw', 'iptables -F'], ['gw', 'iptables -A FORWARD -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT'], ['gw', 'iptables -A FORWARD -s 10.20.0.128/26 -d 10.20.0.0/26 -j DROP']],
              flag: true,
              award: 'CQ{a_router_is_not_a_wall}',
              why: 'Now the zones are real: the tablet gets no answer from the servers, while office work and label printing go on. This is [[segmentation|segmentation]].',
              hints: ['You need two rules on the router, in this order: accept answers to open connections, then drop traffic from 10.20.0.128/26 to 10.20.0.0/26.', '`exit` then `ssh 10.20.0.65` then `sudo iptables -A FORWARD -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT` then `sudo iptables -A FORWARD -s 10.20.0.128/26 -d 10.20.0.0/26 -j DROP`']
            },
            {
              title: 'Make it last',
              text: 'Rules typed by hand are gone after a restart. Read /etc/iptables/README on the router and save your rules in the right file.',
              learn: '`sudo iptables-save` prints the rules. The obvious way, `sudo iptables-save > FILE`, fails here. Read the error, then `man sudo`: it explains why and shows the way around.',
              check: net => {
                const f = net.hosts.gw.fs['/etc/iptables/rules.v4'];
                if (!f) return 'There is no file /etc/iptables/rules.v4 on the router yet.';
                const saved = f.text.split('\n').filter(l => l.startsWith('-A FORWARD'));
                if (!/^\*filter/.test(f.text) || !/COMMIT/.test(f.text)) return 'The file does not look like the output of iptables-save.';
                return saved.some(l => /-j DROP/.test(l)) && saved.length === net.hosts.gw.rules.length ? wall(net) : 'The file exists, but it does not contain your current rules. Save them again.';
              },
              solve: [['gw', 'iptables-save > /etc/iptables/rules.v4']],
              flag: true,
              award: 'CQ{saved_before_the_reboot}',
              why: 'In `sudo A > file` only A runs as root. The file is still opened by your own user, who may not write there. `| sudo tee` lets root do the writing. Every administrator meets this trap once.',
              hints: ['Send the output through a pipe to a tool that writes as root: `sudo tee`.', '`sudo iptables-save | sudo tee /etc/iptables/rules.v4`']
            }
          ]
        }
      },
      {
        type: 'choice',
        title: 'Defend your design',
        intro: 'Sam checks your work before it goes live.',
        questions: [
          {
            q: '"All zones still share the same switches. Could an attacker just give their laptop an office address?"',
            options: [
              { text: 'No, an address from another subnet can never work on that cable.', why: 'No. If the zones share one switch without further separation, a self-chosen address works fine.' },
              { text: 'Yes, unless each zone is its own VLAN on the switches.', correct: true, why: 'Correct. A [[vlan|VLAN]] keeps zones apart on the switch itself, whatever address a device picks. Subnets, VLANs and firewall rules belong together.' },
              { text: 'No, because the router checks the hardware of every device.', why: 'No. A router does not do that. Network access control does, if you set it up.' }
            ]
          },
          {
            q: '"The office grows to 100 devices. What do you change?"',
            options: [
              { text: 'Give the office a /25, which has room for 126 devices.', correct: true, why: 'Correct. One bit less for the network doubles the room. You would need to plan where the /25 fits: it can only start at 0 or 128.' },
              { text: 'Give the office a /27, because a larger number means more room.', why: 'The other way round. A /27 has only 30 usable addresses: the bigger the number, the smaller the network.' },
              { text: 'Nothing. A /26 has 64 addresses, and two devices can share one.', why: 'No. Two devices with the same address disturb each other, and 64 is still less than 100.' }
            ]
          },
          {
            q: '"Your DROP rule blocks one path. What would be the stronger design?"',
            options: [
              { text: 'Add one DROP rule for every attack that we read about.', why: 'No. You will always be one attack behind.' },
              { text: 'Hide the servers on unusual ports, so the rule matters less.', why: 'No. You found such a port yourself in Recon.' },
              { text: 'Block everything between zones and allow only what is needed.', correct: true, why: 'Correct: default deny. Forgotten paths are then closed instead of open. You will build exactly that in the mission Gatekeeper.' }
            ]
          },
          {
            q: '"How do we know next month that the wall still stands?"',
            options: [
              { text: 'We look at the network plan: it shows that the zones are separate.', why: 'No. The plan shows what someone wanted, not what is true today.' },
              { text: 'We repeat the scan from the warehouse regularly and compare results.', correct: true, why: 'Correct. Test from the attacker\'s side, on a schedule, and after each change. Rules get loosened "just for a moment" and forgotten.' },
              { text: 'We ask the warehouse staff if they noticed anything unusual.', why: 'No. An open path is invisible to the people working there.' }
            ]
          }
        ],
        hints: [
          'Ask what a switch does with a self-chosen address, and which is bigger: a /25 or a /26.',
          'Default deny beats a list of bad things. A test beats a drawing.'
        ]
      }
    ],
    real: {
      guide: 'wsl',
      text: 'On your own Linux, run `ip a` and `ip r`. Find your prefix and your default gateway, then put your network into `ipcalc` (install it with `sudo apt install ipcalc`). Only look: do not change settings or scan networks that are not yours.'
    },
    debrief: {
      defended: [
        'You separated the customer database from the warehouse, where the hidden box was planted.',
        'You repaired the printer without losing the connection, and your rules survive a restart.'
      ],
      learned: [
        'A bigger prefix number means a smaller network: /24 has 254 usable addresses, /26 has 62.',
        'A wrong prefix gives strange, one-sided faults: the request arrives, the answer gets lost.',
        'Subnets alone do not protect. [[segmentation|Segmentation]] = subnets + VLANs + firewall rules + a test from the attacker\'s side.',
        'Firewall rules: first match wins, answers need a rule too, and unsaved rules vanish.'
      ]
    }
  });
})();
