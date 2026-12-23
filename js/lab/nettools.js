/*
  CyberQuest lab engine 4/4: network tools (ip, ping, nmap, ssh, nc) and the manual.
  They act only on the machines of the current lab. Nothing leaves the browser.
*/
(function (root) {
  const CQ = root.CQ = root.CQ || {};
  const C = CQ.labcmd = CQ.labcmd || {};
  const N = () => CQ.labnet;

  /* Port names nmap prints when it has not checked what is really running. */
  const NAMES = { 21: 'ftp', 22: 'ssh', 23: 'telnet', 25: 'smtp', 53: 'domain', 80: 'http', 139: 'netbios-ssn', 143: 'imap', 443: 'https',
    445: 'microsoft-ds', 631: 'ipp', 3306: 'mysql', 3389: 'ms-wbt-server', 5432: 'postgresql', 8080: 'http-proxy', 9100: 'jetdirect' };
  const ms = ip => (0.2 + (N().toInt(ip) % 9) / 10).toFixed(1);

  const guard = CQ.labguard = ip => ({ err: 'BLOCKED BY LAB: ' + ip + ' is outside your written scope.\nScanning or attacking systems without permission is illegal in many countries. Check the scope and try again.' });

  /* ---- ip ---- */
  const NONE = '0.0.0.0/32'; // a card without an address

  /* ip addr add|del NET dev CARD   and   ip route add|del default via ADDRESS */
  function change(sh, h, w) {
    if (sh.at.user !== 'root') return { err: 'RTNETLINK answers: Operation not permitted (try sudo)' };
    const add = w[1] === 'add';
    if ('address'.startsWith(w[0]) && (add || w[1] === 'del') && w[3] === 'dev') {
      const c = N().cidr(w[2] || ''), same = h.ifaces.filter(i => i.name === w[4]);
      if (!c) return { err: 'ip: "' + w[2] + '" is not valid. Example: ip addr add 10.9.0.5/24 dev eth0' };
      if (!same.length) return { err: 'Cannot find device "' + w[4] + '"' };
      const at = h.ifaces.findIndex(i => i.name === w[4] && i.ip === w[2]);
      if (add) {
        if (at >= 0) return { err: 'RTNETLINK answers: File exists' };
        h.ifaces = h.ifaces.filter(i => !(i.name === w[4] && i.ip === NONE)).concat(Object.assign({}, same[0], { ip: w[2] }));
      } else {
        if (at < 0) return { err: 'RTNETLINK answers: Cannot assign requested address' };
        if (same.length === 1) h.ifaces[at].ip = NONE; else h.ifaces.splice(at, 1);
      }
      return '';
    }
    if (/^neigh/.test(w[0]) && (add || w[1] === 'replace') && N().isIp(w[2] || '') && w.includes('lladdr')) {
      const mac = String(w[w.indexOf('lladdr') + 1]).toLowerCase();
      if (!/^([0-9a-f]{2}:){5}[0-9a-f]{2}$/.test(mac)) return { err: 'ip: "' + mac + '" is not a MAC address' };
      if (!sh.net.card(h, w[2])) return { err: 'ip: ' + w[2] + ' is not a direct neighbour' };
      h.arp[w[2]] = mac;
      h.seen.add(w[2]);
      if (w.includes('permanent')) h.fixed.add(w[2]);
      return '';
    }
    if ('route'.startsWith(w[0]) && w[2] === 'default') {
      if (!add) { h.gateway = ''; return ''; }
      if (w[3] !== 'via' || !N().isIp(w[4] || '')) return { err: 'ip: try: ip route add default via 10.9.0.1' };
      if (h.gateway) return { err: 'RTNETLINK answers: File exists' };
      if (!sh.net.card(h, w[4])) return { err: 'Error: Nexthop has invalid gateway.' };
      h.gateway = w[4];
      return '';
    }
    return { err: 'ip: this lab supports: ip addr add NET dev CARD, ip addr del NET dev CARD, ip route add default via ADDRESS, ip route del default' };
  }

  C.ip = (sh, args) => {
    const h = sh.at.host, words = args.filter(a => a[0] !== '-'), what = words[0] || '';
    if (/^(add|del|flush|set|change|replace|append)$/.test(words[1] || '')) return change(sh, h, words);
    if (what && 'address'.startsWith(what)) {
      const names = Array.from(new Set(h.ifaces.map(i => i.name)));
      return '1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536\n    inet 127.0.0.1/8 scope host lo\n' + names.map((n, k) => {
        const list = h.ifaces.filter(i => i.name === n);
        return (k + 2) + ': ' + n + ': <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500' + (list[0].note ? '   # ' + list[0].note : '') + '\n    link/ether ' + list[0].mac + ' brd ff:ff:ff:ff:ff:ff' +
          list.filter(i => i.ip !== NONE).map(i => '\n    inet ' + i.ip + ' brd ' + N().toIp(N().cidr(i.ip).last) + ' scope global ' + n).join('');
      }).join('\n');
    }
    if (what && 'neighbour'.startsWith(what) || what === 'neighbor') {
      const list = Array.from(h.seen).filter(ip => sh.net.card(h, ip)).sort((a, b) => N().toInt(a) - N().toInt(b));
      return list.map(ip => ip + ' dev ' + sh.net.card(h, ip).name + ' lladdr ' + (h.arp[ip] || sh.net.byIp(ip).ifaces.find(i => i.ip.split('/')[0] === ip).mac) + (h.fixed.has(ip) ? ' PERMANENT' : ' REACHABLE')).join('\n');
    }
    if (what && 'route'.startsWith(what)) {
      return (h.gateway ? 'default via ' + h.gateway + ' dev ' + h.ifaces[0].name + '\n' : '') + h.ifaces.filter(i => i.ip !== NONE).map(i => {
        const c = N().cidr(i.ip); return N().toIp(c.first) + '/' + c.bits + ' dev ' + i.name + ' scope link src ' + i.ip.split('/')[0];
      }).join('\n');
    }
    return { err: 'ip: this lab supports: ip a (addresses), ip r (routes), ip neigh (known neighbours)' };
  };

  /* ---- ping ---- */
  C.ping = (sh, args) => {
    let n = 4;
    const a = args.slice(), k = a.indexOf('-c');
    if (k >= 0) { n = Math.min(10, Number(a[k + 1]) || 0); a.splice(k, 2); }
    if (a.length !== 1 || !n) return { err: 'ping: try: ping -c 2 10.20.0.1' };
    const ip = sh.net.resolve(a[0], sh.at.host);
    if (!ip) return { err: 'ping: ' + a[0] + ': Name or service not known' };
    if (!sh.net.inScope(ip)) return guard(ip);
    const up = sh.net.reach(sh.at.host, ip);
    let out = 'PING ' + a[0] + ' (' + ip + ') 56(84) bytes of data.\n';
    if (up) for (let i = 1; i <= n; i++) out += '64 bytes from ' + ip + ': icmp_seq=' + i + ' ttl=64 time=' + ms(ip) + ' ms\n';
    return out + '\n--- ' + a[0] + ' ping statistics ---\n' + n + ' packets transmitted, ' + (up ? n : 0) + ' received, ' + (up ? 0 : 100) + '% packet loss';
  };

  /* ---- nmap ---- */
  function targets(sh, text) {
    if (text.includes('/')) {
      const c = N().cidr(text);
      if (!c) return { err: 'nmap: "' + text + '" is not a valid network. Example: 10.20.0.0/24' };
      if (c.bits < 22) return { err: 'nmap: that is ' + c.size + ' addresses. This lab scans at most a /22 (1024 addresses).' };
      return { list: Array.from({ length: c.size }, (x, i) => N().toIp(c.first + i)) };
    }
    const r = /^(\d+\.\d+\.\d+\.)(\d+)-(\d+)$/.exec(text);
    if (r && N().isIp(r[1] + r[2]) && N().isIp(r[1] + r[3]) && Number(r[2]) <= Number(r[3])) {
      return { list: Array.from({ length: r[3] - r[2] + 1 }, (x, i) => r[1] + (Number(r[2]) + i)) };
    }
    const ip = sh.net.resolve(text, sh.at.host);
    return ip ? { list: [ip] } : { err: 'Failed to resolve "' + text + '".' };
  }

  function ports(spec) {
    if (spec === '-') return { test: () => true, count: 65535 };
    const parts = spec.split(',').map(p => /^(\d+)(?:-(\d+))?$/.exec(p));
    if (parts.some(p => !p)) return null;
    const sets = parts.map(p => [Number(p[1]), Number(p[2] || p[1])]);
    if (sets.some(s => s[0] < 1 || s[1] > 65535 || s[0] > s[1])) return null;
    const count = sets.reduce((n, s) => n + s[1] - s[0] + 1, 0);
    return { test: n => sets.some(s => n >= s[0] && n <= s[1]), count, list: count <= 25 ? [].concat(...sets.map(s => Array.from({ length: s[1] - s[0] + 1 }, (x, i) => s[0] + i))) : null };
  }

  C.nmap = (sh, args) => {
    let noPing = false, onlyHosts = false, version = false, spec = null;
    const want = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '-sn') onlyHosts = true;
      else if (a === '-sV') version = true;
      else if (a === '-sS' && sh.at.user === 'root') continue;
      else if (a === '-sS' || (a === '-O' && sh.at.user !== 'root')) return { err: 'You requested a scan type which requires root privileges.\nQUITTING!' };
      else if (a === '-p') spec = args[++i] || '';
      else if (/^-p./.test(a)) spec = a.slice(2);
      else if (a === '-Pn') noPing = true;
      else if (['-sT', '-n', '-v', '--open'].includes(a) || /^-T[0-5]$/.test(a)) continue;
      else if (a[0] === '-') return { err: 'nmap: option ' + a + ' is not available in this lab. Try: man nmap' };
      else want.push(a);
    }
    if (!want.length) return { err: 'nmap: no target given. Try: man nmap' };
    let pick = null;
    if (spec !== null && !(pick = ports(spec))) return { err: 'nmap: "' + spec + '" is not a valid port list. Examples: -p 22,80   -p 1-1000   -p- (all)' };

    let list = [];
    for (const t of want) { const r = targets(sh, t); if (r.err) return r; list = list.concat(r.list); }
    const bad = list.find(ip => !sh.net.inScope(ip));
    if (bad) return guard(bad);

    let out = 'Starting Nmap (CyberQuest simulation)\n', up = 0;
    list.forEach(ip => {
      let h = sh.net.reach(sh.at.host, ip);
      const silent = !h && noPing && sh.net.dropped(sh.at.host, ip, 0);
      if (silent) h = sh.net.byIp(ip);
      if (!h) return;
      up += 1;
      out += 'Nmap scan report for ' + (h.dns ? h.dns + ' (' + ip + ')' : ip) + '\nHost is up (' + (ms(ip) / 1000).toFixed(5) + 's latency).\n';
      if (onlyHosts) return;
      const open = sh.net.open(h, sh.at.host).filter(s => (pick ? pick.test(s.port) : s.top !== false) && sh.net.reach(sh.at.host, ip, s.port)).sort((a, b) => a.port - b.port);
      const count = pick ? pick.count : 1000;
      const rows = open.map(s => [s.port + '/tcp', 'open', version ? s.name : NAMES[s.port] || 'unknown', version ? s.version || '' : '']);
      if (pick && pick.list) pick.list.filter(n => !open.some(s => s.port === n)).forEach(n => rows.push([n + '/tcp', sh.net.dropped(sh.at.host, ip, n) ? 'filtered' : 'closed', NAMES[n] || 'unknown', '']));
      else {
        const rest = ' ' + (silent ? 'filtered tcp ports (no-response)' : 'closed tcp ports (conn-refused)') + '\n';
        if (!open.length) { out += 'All ' + count + ' scanned ports on ' + ip + ' are in ignored states.\nNot shown: ' + count + rest + '\n'; return; }
        out += 'Not shown: ' + (count - open.length) + rest;
      }
      rows.sort((a, b) => parseInt(a[0], 10) - parseInt(b[0], 10));
      const w = [0, 1, 2].map(c => Math.max(['PORT', 'STATE', 'SERVICE'][c].length, ...rows.map(r => r[c].length)));
      out += [['PORT', 'STATE', 'SERVICE', version ? 'VERSION' : '']].concat(rows).map(r => r.map((x, c) => (c < 3 ? x.padEnd(w[c]) : x)).join(' ').trimEnd()).join('\n') + '\n\n';
    });
    if (!up && list.length === 1) out += 'Note: Host seems down. If it is really up, but blocking our ping probes, try -Pn\n';
    return out + 'Nmap done: ' + list.length + ' IP address' + (list.length > 1 ? 'es' : '') + ' (' + up + ' host' + (up === 1 ? '' : 's') + ' up) scanned';
  };

  const WHY = { refused: ': Connection refused', down: ': No route to host', dropped: ': Connection timed out' };

  /* Find the service at name:port -> { ip, s } or { err }. */
  const dial = CQ.labdial = (sh, name, port) => {
    const r = connect(sh, name, port);
    if (WHY[r.err]) r.why = WHY[r.err];
    return r;
  };
  function connect(sh, name, port) {
    const ip = sh.net.resolve(name, sh.at.host);
    if (!ip) return { err: 'dns' };
    if (!sh.net.inScope(ip)) return { err: 'scope', ip };
    const h = sh.net.reach(sh.at.host, ip, port);
    if (!h) return { err: sh.net.dropped(sh.at.host, ip, port) ? 'dropped' : 'down', ip };
    const s = sh.net.open(h, sh.at.host).find(x => x.port === port);
    return s ? { ip, h, s } : { err: 'refused', ip };
  }

  /* ---- nc: connect and read the first line a service sends ---- */
  C.nc = (sh, args) => {
    const a = args.filter(x => !/^-[vzn]+$/.test(x));
    if (a.length !== 2 || !/^\d+$/.test(a[1])) return { err: 'nc: try: nc -v 10.20.0.30 22' };
    const d = dial(sh, a[0], Number(a[1]));
    if (d.err === 'scope') return guard(d.ip);
    if (d.err) return { err: 'nc: connect to ' + a[0] + ' port ' + a[1] + ' (tcp) failed: ' + (d.err === 'dns' ? 'Name not known' : WHY[d.err].slice(2)) };
    return 'Connection to ' + a[0] + ' ' + a[1] + ' port [tcp] succeeded!' + (d.s.banner && !args.some(x => /z/.test(x) && x[0] === '-') ? '\n' + d.s.banner : '');
  };

  /* ---- ssh ---- */
  C.ssh = (sh, args) => {
    let port = 22, to = null, keyFile = null;
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '-p') port = Number(args[++i]);
      else if (args[i] === '-i') keyFile = args[++i];
      else if (args[i][0] === '-') return { err: 'ssh: option ' + args[i] + ' is not available in this lab. Try: man ssh' };
      else to = args[i];
    }
    const m = /^(?:([^@]+)@)?([^@]+)$/.exec(to || '');
    if (!m || !port) return { err: 'ssh: try: ssh user@10.20.0.30   or, for another port: ssh -p 2222 user@10.20.0.30' };
    const user = m[1] || sh.at.user, d = dial(sh, m[2], port);
    if (d.err === 'dns') return { err: 'ssh: Could not resolve hostname ' + m[2] };
    if (d.err === 'scope') return guard(d.ip);
    if (d.err) return { err: 'ssh: connect to host ' + m[2] + ' port ' + port + WHY[d.err] };
    if (!d.s.ssh) return { err: 'kex_exchange_identification: the service on port ' + port + ' is not SSH' };

    let tries = 0;
    const enter = () => { sh.login(d.h, user); Object.assign(sh.at, { via: m[2], ip: d.ip, port }); return (d.h.motd || 'Welcome to ' + d.h.hostname) + '\n'; };
    let priv = '';
    if (keyFile) {
      const r = sh.read(keyFile), n = sh.at.host.fs[sh.path(keyFile)];
      if (r.err) return { err: 'Warning: Identity file ' + r.err };
      if (/[1-7]/.test(n.mode.slice(-2)) && n.owner === sh.at.user) return { err: 'WARNING: UNPROTECTED PRIVATE KEY FILE!\nPermissions ' + n.mode.padStart(4, '0') + " for '" + keyFile + "' are too open. This private key will be ignored.\nOnly you may be able to read it: chmod 600 " + keyFile };
      priv = r.text;
    } else { const n = sh.at.host.fs[sh.at.home + '/.ssh/id_ed25519']; if (n && CQ.labfs.can(sh.at.host, sh.at.user, sh.at.home + '/.ssh/id_ed25519', 4)) priv = n.text; }
    const K = CQ.labkeys, rootMode = K.setting(d.h, 'PermitRootLogin', 'yes'), rootNo = user === 'root' && rootMode === 'no';
    const byKey = !rootNo && (((d.h.users[user] || {}).key && user === sh.at.user) || K.opens(d.h, user, priv));
    const noPw = K.setting(d.h, 'PasswordAuthentication', 'yes') === 'no' || rootNo || (user === 'root' && rootMode === 'prohibit-password');
    const refuse = { err: user + '@' + m[2] + ': Permission denied (publickey).' };
    const askPw = () => { sh.ask = { text: user + '@' + m[2] + "'s password: ", secret: true, fn: check }; };
    function check(pw) {
      const u = d.h.users[user];
      if (u && u.password && u.password === pw) {
        return { out: enter() };
      }
      tries += 1;
      if (tries < 3) { askPw(); return { err: 'Permission denied, please try again.\n' }; }
      return { err: user + '@' + m[2] + ': Permission denied (publickey,password).\n' };
    }
    const known = sh.at.host.known, id = d.ip + ':' + port;
    if (known.has(id)) { if (byKey) return enter(); if (noPw) return refuse; askPw(); return ''; }
    const print = CQ.sha256('hostkey ' + d.h.id).match(/../g).map(x => String.fromCharCode(parseInt(x, 16))).join('');
    sh.ask = { text: 'Are you sure you want to continue connecting (yes/no)? ', fn: a => {
      if (!/^y(es)?$/i.test(a.trim())) return { err: 'Host key verification failed.\n' };
      known.add(id);
      const note = "Warning: Permanently added '" + m[2] + "' to the list of known hosts.\n";
      if (byKey) return { out: note + enter() };
      if (noPw) return refuse;
      askPw();
      return { out: note };
    } };
    return "The authenticity of host '" + m[2] + "' can't be established.\nED25519 key fingerprint is SHA256:" + btoa(print).replace(/=+$/, '') + '.';
  };

  /* ---- manual ---- */
  const MAN = CQ.labman = {
    help: 'help\n  List the tools in this lab.',
    man: 'man TOOL\n  Explain one tool. Example: man nmap',
    cd: 'cd FOLDER\n  Move to a folder. cd .. goes up one level. cd alone goes home (~).',
    pwd: 'pwd\n  Print the folder you are in.',
    cat: 'cat FILE\n  Print a file.',
    grep: 'grep [-i] [-v] [-c] [-n] [-r] TEXT [FILE]\n  Print only the lines that contain TEXT.\n  -i ignore upper/lower case   -v lines that do NOT match   -c count   -n line numbers   -r search a whole folder\n  -l only file names   -o only the matching part   -q say nothing (for scripts)\n  -A 2 / -B 2  also show 2 lines after / before the match\n  Example: grep -i printer inventory.txt',
    head: 'head [-n N] FILE\n  Print the first N lines (10 if you give no number).',
    tail: 'tail [-n N] FILE\n  Print the last N lines (10 if you give no number).',
    wc: 'wc [-l] [-w] [-c] FILE\n  Count lines, words, characters.',
    sort: 'sort [-n] [-r] [-u] FILE\n  Sort lines. -n by number, -r reversed, -u without duplicates.',
    uniq: 'uniq [-c] FILE\n  Join identical neighbouring lines. -c counts them. Usually used after sort.',
    base64: 'base64 [-d] FILE\n  Encode to Base64, or decode with -d. Example: echo SGk= | base64 -d',
    sha256sum: 'sha256sum FILE\n  Print the SHA-256 fingerprint of a file.',
    printf: 'printf TEXT\n  Print text without adding a new line at the end.',
    echo: 'echo TEXT\n  Print text. With > it writes a file: echo hello > note.txt',
    whoami: 'whoami\n  Print the user you are logged in as.',
    hostname: 'hostname\n  Print the name of the machine you are on.',
    history: 'history\n  List the commands you typed. Arrow up brings them back.',
    clear: 'clear\n  Clear the screen (or press Ctrl+L).',
    ip: 'ip a       your addresses\nip r       your routes (which way traffic leaves)\nip neigh   neighbours your machine has talked to: IP address and MAC address\n\nWith sudo you can change things:\nip addr add 10.9.0.5/24 dev eth0      give the card an address\nip addr del 10.9.0.5/24 dev eth0      take an address away\nip route add default via 10.9.0.1     set the way out\nip neigh replace 10.9.0.1 lladdr aa:bb:cc:dd:ee:ff nud permanent dev eth0    pin the MAC of a neighbour',
    ping: 'ping -c N TARGET\n  Ask a machine if it is there, N times. Example: ping -c 2 10.20.0.1',
    nmap: 'nmap [OPTIONS] TARGET\n  Scan machines. TARGET is an address, a range (10.20.0.1-50) or a network (10.20.0.0/24).\n  -sn      only find which machines are up, no ports\n  (none)   check the 1000 most common ports\n  -p LIST  check these ports: -p 22,80 or -p 1-2000\n  -p-      check ALL 65535 ports\n  -sV      ask each open port what software it runs\n  -Pn      do not ask "are you there?" first: needed when a firewall drops that question\n  Example: nmap -sV 10.20.0.30',
    ssh: 'ssh [-p PORT] [-i KEYFILE] USER@TARGET\n  Log in to another machine. The normal port is 22; use -p for another one. -i uses a private key file.\n  The password stays invisible while you type. Leave with exit.',
    nc: 'nc -v TARGET PORT\n  Connect to a port and show what the service says first.'
  };
  C.man = (sh, a) => (!a[0] ? { err: 'man: which tool? Example: man nmap' } : Object.prototype.hasOwnProperty.call(MAN, a[0]) ? MAN[a[0]] : { err: 'No manual entry for ' + a[0] });
  C.help = () => 'Files     ls  cd  pwd  cat  less  nano  find  tee  cp  mv  rm  mkdir  touch  file  strings\nRights    id  groups  stat  chmod  chown  sudo  su\nText      grep  head  tail  sort  uniq  wc  cut  tr  sed  diff\nNetwork   ip  ipcalc  ping  traceroute  nmap  curl  nc  ssh  dig  tcpdump  ss\nAdmin     sudo  systemctl  iptables  iptables-save\nScripts   bash  test  seq  sleep  date  env  which\nOther     whoami  ps  hostname  echo  base64  xxd  sha256sum  history  clear  exit\n\nman TOOL explains one tool, for example: man nmap\nJoin tools with |, for example: cat inventory.txt | grep printer';
})(typeof window !== 'undefined' ? window : globalThis);
