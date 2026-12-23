/*
  CyberQuest lab engine: services (systemctl, ss), names (dig) and traffic recordings (tcpdump).
  Service: { port, name, unit: 'vsftpd', desc, on: true, enabled: true, local: true (only from the machine itself), conf: '/etc/x' }
  Config files take effect only after a restart or reload: host.live[path] is what the service has loaded.
  DNS: lab.dns = 'hostId', that host has zone: '/etc/bind/db.example' with lines  name IN A 10.0.0.1
  Recording: file { path, packets: [{ t, a: 'ip.port', b: 'ip.port', f: 'S', len, note, text, udp, arp: 'Reply ... ' }] }
*/
(function (root) {
  const CQ = root.CQ = root.CQ || {};
  const C = CQ.labcmd = CQ.labcmd || {};

  /* ---- systemctl ---- */
  C.systemctl = (sh, args) => {
    const h = sh.at.host, now = args.includes('--now'), a = args.filter(x => x[0] !== '-'), act = a[0] || 'list-units';
    const units = Array.from(new Set(h.services.filter(s => s.unit).map(s => s.unit)));
    const of = u => h.services.filter(s => s.unit === u);
    if (act === 'list-units' || act === 'list-unit-files') {
      return 'UNIT'.padEnd(22) + 'ACTIVE'.padEnd(10) + 'AT START'.padEnd(10) + 'DESCRIPTION\n' + units.map(u => { const s = of(u)[0]; return (u + '.service').padEnd(22) + (s.on ? 'active' : 'inactive').padEnd(10) + (s.enabled ? 'enabled' : 'disabled').padEnd(10) + (s.desc || s.version || s.name); }).join('\n');
    }
    if (!['status', 'start', 'stop', 'restart', 'reload', 'enable', 'disable', 'is-active'].includes(act) || !a[1]) return { err: 'systemctl: try: systemctl list-units, systemctl status NAME, sudo systemctl disable --now NAME' };
    let err = '', out = '';
    a.slice(1).forEach(n => {
      const u = n.replace(/\.service$/, ''), list = of(u);
      if (!list.length) { err += 'Unit ' + u + '.service could not be found.\n'; return; }
      if (act === 'is-active') { out += (list[0].on ? 'active' : 'inactive') + '\n'; return; }
      if (act === 'status') { out += u + '.service - ' + (list[0].desc || list[0].name) + '\n   Loaded: loaded (' + (list[0].enabled ? 'enabled' : 'disabled') + ')\n   Active: ' + (list[0].on ? 'active (running)' : 'inactive (dead)') + '\n' + list.map(s => '   Listens: ' + (s.local ? '127.0.0.1' : '0.0.0.0') + ':' + s.port + '\n').join(''); return; }
      if (sh.at.user !== 'root') { err += 'Failed to ' + act + ' ' + u + '.service: Access denied (try sudo)\n'; return; }
      list.forEach(s => {
        if (act === 'enable' || act === 'disable') { s.enabled = act === 'enable'; if (now) s.on = s.enabled; }
        else if (act !== 'reload') s.on = act !== 'stop';
        if (s.conf && s.on && act !== 'disable') h.live[s.conf] = h.fs[s.conf] ? h.fs[s.conf].text : '';
      });
      if (act === 'disable') out += 'Removed "/etc/systemd/system/multi-user.target.wants/' + u + '.service".\n' + (now ? '' : 'Note: it still runs until the next restart. Add --now to stop it as well.\n');
      if (act === 'enable') out += 'Created symlink for ' + u + '.service.\n';
    });
    return { out, err };
  };

  C.ss = sh => {
    const h = sh.at.host, me = sh.at.user === 'root';
    return 'State   Local Address:Port'.padEnd(34) + (me ? 'Process' : '') + '\n' + h.services.filter(s => s.on).sort((a, b) => a.port - b.port)
      .map(s => ('LISTEN  ' + (s.local ? '127.0.0.1' : '0.0.0.0') + ':' + s.port).padEnd(34) + (me ? s.unit || s.name : '')).join('\n') + (me ? '' : '\n(run it with sudo to see which program it is)');
  };

  /* ---- dig ---- */
  C.dig = (sh, args) => {
    const net = sh.net, h = sh.at.host, short = args.includes('+short'), server = (args.find(a => a[0] === '@') || '').slice(1), name = args.find(a => /^[^@+-]/.test(a));
    if (!name) return { err: 'dig: try: dig intranet.halcyon-freight.example   or   dig @10.20.0.53 NAME' };
    const at = server || h.resolver || (net.dnsHost ? net.ipOf(net.dnsHost) : '');
    const box = at && net.reach(h, net.resolve(at, h) || at, 53);
    const table = box && (box.zone ? net.zone(box) : box.names);
    if (!table || !box.services.some(s => s.port === 53 && s.on)) return { err: ';; communications error to ' + (at || 'server') + '#53: timed out\n;; no servers could be reached' };
    const full = name.replace(/\.$/, '').toLowerCase(), ip = table[full];
    if (short) return ip || '';
    return ';; ->>HEADER<<- status: ' + (ip ? 'NOERROR' : 'NXDOMAIN') + '\n\n;; QUESTION SECTION:\n;' + full + '.   IN  A\n' + (ip ? '\n;; ANSWER SECTION:\n' + full + '.   300  IN  A  ' + ip + '\n' : '') + '\n;; SERVER: ' + net.ipOf(box) + '#53';
  };

  /* ---- tcpdump: reads recordings only ---- */
  const split = s => { const i = s.lastIndexOf('.'); return /^\d+(\.\d+){4}$/.test(s) ? [s.slice(0, i), Number(s.slice(i + 1))] : [s, 0]; };

  /* host X, src X, dst X, port N, tcp, udp, arp, joined with and / or / not */
  function filter(words) {
    const w = words.join(' ').replace(/[()]/g, ' $& ').split(/\s+/).filter(Boolean);
    let i = 0;
    const bad = t => { throw new Error(t); };
    function one() {
      const k = w[i++];
      if (k === 'not' || k === '!') { const f = one(); return p => !f(p); }
      if (k === '(') { const f = or(); if (w[i++] !== ')') bad('a ) is missing'); return f; }
      if (k === 'arp') return p => !!p.arp;
      if (k === 'udp') return p => !!p.udp;
      if (k === 'tcp') return p => !p.udp && !p.arp;
      let side = '', what = k;
      if (k === 'src' || k === 'dst') { side = k; what = w[i] === 'host' || w[i] === 'port' ? w[i++] : 'host'; }
      if (what !== 'host' && what !== 'port') bad('I do not know "' + k + '"');
      const v = w[i++];
      if (!v) bad(k + ' needs a value');
      const test = e => (what === 'port' ? split(e)[1] === Number(v) : split(e)[0] === v);
      return p => (p.arp ? what === 'host' && p.arp.includes(v) : (side !== 'dst' && test(p.a)) || (side !== 'src' && test(p.b)));
    }
    function and() { let f = one(); while (i < w.length && w[i] !== 'or' && w[i] !== ')') { if (w[i] === 'and') i++; const a = f, b = one(); f = p => a(p) && b(p); } return f; }
    function or() { let f = and(); while (w[i] === 'or') { i++; const a = f, b = and(); f = p => a(p) || b(p); } return f; }
    if (!w.length) return () => true;
    const f = or();
    if (i < w.length) bad('I do not understand "' + w[i] + '"');
    return f;
  }

  C.tcpdump = (sh, args) => {
    let file = null, body = false, max = Infinity;
    const rest = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '-r') file = args[++i]; else if (a === '-c') max = Number(args[++i]) || 0;
      else if (/^-[nvqtSeA]+$/.test(a)) { if (a.includes('A')) body = true; if (/r$/.test(a)) file = args[++i]; }
      else if (/^-[nA]*r$/.test(a)) { body = a.includes('A'); file = args[++i]; } else rest.push(a);
    }
    if (!file) return { err: 'tcpdump: this lab reads recordings only: tcpdump -n -r FILE' };
    const r = sh.read(file);
    if (r.err) return { err: 'tcpdump: ' + r.err };
    const list = sh.at.host.fs[sh.path(file)].packets;
    if (!list) return { err: 'tcpdump: ' + file + ' is not a recording' };
    let f;
    try { f = filter(rest); } catch (e) { return { err: 'tcpdump: filter error: ' + e.message + '. Try: man tcpdump' }; }
    return list.filter(f).slice(0, max).map(p => {
      if (p.arp) return p.t + ' ARP, ' + p.arp + ', length 28';
      const head = p.t + ' IP ' + p.a + ' > ' + p.b + ': ' + (p.udp ? p.note : 'Flags [' + p.f + '], length ' + (p.len || (p.text || '').length) + (p.note ? ': ' + p.note : ''));
      return head + (body && p.text ? '\n' + p.text.split('\n').map(l => '    ' + l).join('\n') : '');
    }).join('\n');
  };

  Object.assign(CQ.labman, {
    systemctl: 'systemctl list-units              list the services of this machine\nsystemctl status NAME             show one service\nsudo systemctl stop NAME          stop it now (it comes back after a restart)\nsudo systemctl disable --now NAME stop it now AND at the next start\nsudo systemctl restart NAME       start again and read the settings again',
    ss: 'ss -tlnp\n  Show the ports this machine listens on. 127.0.0.1 = only for itself, 0.0.0.0 = for everyone. With sudo you also see the program.',
    dig: 'dig [@SERVER] NAME [+short]\n  Ask a DNS server for the address of a name. Without @SERVER it asks the server this machine normally uses.\n  Example: dig @10.20.0.53 intranet.halcyon-freight.example +short',
    tcpdump: "tcpdump -n -r FILE [FILTER]\n  Read recorded network traffic.\n  -r FILE   the recording     -A   also print the content     -c N   only the first N packets\n  Filters: host 10.0.0.5   src 10.0.0.5   dst 10.0.0.5   port 80   tcp   udp   arp\n  Join them with and, or, not. Example: tcpdump -n -A -r x.pcap host 10.0.0.5 and port 80\n\n  Flags: [S] hello   [S.] hello back   [.] confirmed   [P.] data   [F.] goodbye   [R] refused"
  });
})(typeof window !== 'undefined' ? window : globalThis);
