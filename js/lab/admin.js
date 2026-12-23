/*
  CyberQuest lab engine: administrator tools: tee, ipcalc, traceroute, iptables.
  The packet rules themselves are applied in machines.js (verdict).
*/
(function (root) {
  const CQ = root.CQ = root.CQ || {};
  const C = CQ.labcmd = CQ.labcmd || {};
  const N = () => CQ.labnet;

  /* Lab helper: run one command from the point of view of the host named in lab.probe (default: tab). */
  C['as-tablet'] = (sh, args, stdin) => {
    const h = sh.net.hosts[sh.net.lab.probe || 'tab'];
    if (!h || !args.length || !Object.prototype.hasOwnProperty.call(C, args[0]) || args[0] === 'ssh') return { err: 'as-tablet: not available here, or the command is missing. Example: as-tablet nmap -Pn 10.20.0.20' };
    sh.enter(h, 'analyst');
    try { return C[args[0]](sh, args.slice(1), stdin); } finally { sh.sessions.pop(); }
  };

  C.tee = (sh, args, stdin) => {
    const add = args[0] === '-a', files = add ? args.slice(1) : args;
    if (stdin === null || !files.length) return { err: 'tee: send it text with |, for example: echo hi | tee note.txt' };
    let err = '';
    files.forEach(f => { const e = sh.write(f, stdin, add); if (e) err += 'tee: ' + e + '\n'; });
    return { out: stdin, err };
  };

  C.ipcalc = (sh, args) => {
    const c = N().cidr(args[0] || '');
    if (!c) return { err: 'ipcalc: try: ipcalc 10.20.0.0/26' };
    const row = (k, v) => (k + ':').padEnd(11) + v;
    const one = c.bits > 30;
    return [row('Address', args[0].split('/')[0]), row('Netmask', N().toIp(4294967296 - c.size) + ' = ' + c.bits), row('Network', N().toIp(c.first) + '/' + c.bits),
      row('HostMin', N().toIp(c.first + (one ? 0 : 1))), row('HostMax', N().toIp(c.last - (one ? 0 : 1))), row('Broadcast', N().toIp(c.last)), row('Hosts/Net', one ? c.size : c.size - 2)].join('\n');
  };

  C.traceroute = (sh, args) => {
    const name = args.find(a => a[0] !== '-');
    const ip = name && sh.net.resolve(name, sh.at.host);
    if (!ip) return { err: 'traceroute: try: traceroute 10.20.0.30' };
    if (!sh.net.inScope(ip)) return CQ.labguard(ip);
    const via = sh.net.via(sh.at.host, ip);
    let out = 'traceroute to ' + name + ' (' + ip + '), 30 hops max\n', n = 1;
    if (via) out += ' ' + (n++) + '  ' + via + '  0.4 ms\n';
    return out + ' ' + n + '  ' + (sh.net.reach(sh.at.host, ip) ? ip + '  0.7 ms' : '* * *   (no answer)');
  };

  /* ---- iptables: only the FORWARD chain (traffic passing through a router) ---- */
  const show = r => '-A FORWARD' + (r.s ? ' -s ' + r.s : '') + (r.d ? ' -d ' + r.d : '') + (r.p ? ' -p ' + r.p : '') + (r.port ? ' --dport ' + r.port : '') +
    (r.est ? ' -m conntrack --ctstate ESTABLISHED,RELATED' : '') + ' -j ' + r.j;
  const dump = h => '-P FORWARD ' + h.policy + '\n' + h.rules.map(show).join('\n');

  C.iptables = (sh, args) => {
    const h = sh.at.host;
    if (sh.at.user !== 'root') return { err: 'iptables: Permission denied (you must be root). Try sudo.' };
    const bad = t => ({ err: 'iptables: ' + t + '\nTry: man iptables' });
    let act = '', pos = 1, policy = '';
    const r = { s: '', d: '', p: '', port: 0, est: false, j: '' };
    const a = args.slice();
    while (a.length) {
      const k = a.shift();
      if (['-A', '-I', '-D', '-P', '-F', '-L', '-S'].includes(k)) {
        act = k;
        if (a[0] && a[0][0] !== '-') { const ch = a.shift(); if (ch !== 'FORWARD') return bad('this lab has only the FORWARD chain (traffic passing through the router)'); }
        else if ('-A-I-D-P'.includes(k)) return bad(k + ' needs a chain name: FORWARD');
        if ((k === '-I' || k === '-D') && /^\d+$/.test(a[0] || '')) { pos = Number(a.shift()); r.byNumber = true; }
        if (k === '-P') { policy = a.shift(); if (!['ACCEPT', 'DROP'].includes(policy)) return bad('the policy must be ACCEPT or DROP'); }
      } else if (k === '-s' || k === '-d') {
        let v = a.shift() || '';
        if (N().isIp(v)) v += '/32';
        const c = N().cidr(v);
        if (!c) return bad('"' + v + '" is not a valid address or network');
        r[k[1]] = N().toIp(c.first) + '/' + c.bits; // like the real tool: host bits are removed
      } else if (k === '-p') { r.p = a.shift(); if (!['tcp', 'icmp'].includes(r.p)) return bad('-p must be tcp or icmp in this lab'); }
      else if (k === '--dport') { r.port = Number(a.shift()); if (!(r.port > 0 && r.port < 65536)) return bad('--dport needs a port number'); }
      else if (k === '-m') a.shift();
      else if (k === '--ctstate' || k === '--state') { const v = (a.shift() || '').split(',').sort().join(); if (!['ESTABLISHED', 'ESTABLISHED,RELATED'].includes(v)) return bad('this lab knows the state ESTABLISHED,RELATED'); r.est = true; }
      else if (k === '-j') { r.j = a.shift(); if (!['ACCEPT', 'DROP'].includes(r.j)) return bad('-j must be ACCEPT or DROP'); }
      else if (['-n', '-v', '--line-numbers'].includes(k)) continue;
      else return bad('unknown option "' + k + '"');
    }
    if (r.port && r.p !== 'tcp') return bad('--dport needs -p tcp before it');
    if (act === '-L') return 'Chain FORWARD (policy ' + h.policy + ')\nnum  target  source             destination        extra\n' + h.rules.map((x, i) => String(i + 1).padEnd(5) + x.j.padEnd(8) + (x.s || 'anywhere').padEnd(19) + (x.d || 'anywhere').padEnd(19) + [x.p, x.port ? 'dpt:' + x.port : '', x.est ? 'ctstate RELATED,ESTABLISHED' : ''].filter(Boolean).join(' ')).join('\n');
    if (act === '-S') return dump(h);
    if (act === '-F') { h.rules = []; return ''; }
    if (act === '-P') { h.policy = policy; return ''; }
    if (act === '-D') {
      const i = r.byNumber ? pos - 1 : h.rules.findIndex(x => show(x) === show(r));
      if (!h.rules[i]) return bad('no such rule');
      h.rules.splice(i, 1);
      return '';
    }
    if (!act) return bad('say what to do: -A to add a rule, -S to list them');
    if (!r.j) return bad('say what happens to the packet: -j DROP or -j ACCEPT');
    delete r.byNumber;
    if (act === '-I') h.rules.splice(Math.max(0, pos - 1), 0, r); else h.rules.push(r);
    return '';
  };
  C['iptables-save'] = sh => (sh.at.user !== 'root' ? { err: 'iptables-save: Permission denied (you must be root)' }
    : '*filter\n:FORWARD ' + sh.at.host.policy + ' [0:0]\n' + sh.at.host.rules.map(show).map(x => x + '\n').join('') + 'COMMIT');

  Object.assign(CQ.labman, {
    'as-tablet': 'as-tablet COMMAND\n  A helper of this lab, not a real Linux command: runs COMMAND on the warehouse tablet and shows you the result.',
    tee: 'tee [-a] FILE\n  Write what comes through the pipe to FILE, and also show it. -a adds to the end.\n  Example: echo hi | sudo tee /etc/note',
    ipcalc: 'ipcalc NETWORK\n  Show the first and last usable address and the size of a network.\n  Example: ipcalc 10.20.0.0/26',
    traceroute: 'traceroute TARGET\n  Show the routers a packet passes on its way.',
    iptables: 'iptables: rules for traffic passing through this router (needs sudo)\n  -S                 list the rules\n  -L --line-numbers  list them as a numbered table\n  -A FORWARD ...     add a rule at the END\n  -I FORWARD 1 ...   insert a rule at position 1\n  -D FORWARD 2       delete rule number 2\n  -F                 delete all rules\n  -P FORWARD DROP    what happens when no rule matches\n\nParts of a rule:\n  -s NET  from here     -d NET  to there     -p tcp --dport 22  only this port\n  -m conntrack --ctstate ESTABLISHED,RELATED   answers to connections that are already allowed\n  -j DROP or -j ACCEPT\n\nRules are read from top to bottom. The FIRST match decides.\nExample: iptables -A FORWARD -s 10.9.0.0/24 -d 10.8.0.0/24 -j DROP',
    'iptables-save': 'iptables-save\n  Print all rules in a form that can be loaded again after a restart.\n  The usual file is /etc/iptables/rules.v4'
  });
})(typeof window !== 'undefined' ? window : globalThis);
