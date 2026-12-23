/*
  CyberQuest lab engine 1/4: simulated machines, files and network. No page code here.
  Lab data:
    { scope: ['10.20.0.0/24'], start: { host: 'id', user: 'name' }, hosts: { id: {
        hostname, dns: 'name.example' (optional), up: true|false, mac,
        ifaces: [{ name: 'eth0', ip: '10.20.0.10/24', lan: 'office' }],  // lan = which cable network (default: all the same)
        gateway: '10.20.0.1', forward: true (this machine is a router),
        users: { name: { password, home, uid, sudo: true, key: true } }, motd,  // key: logs in without a password
        services: [{ port, name, version, top: false, ssh: true, http: { server, index: true, pages: { '/a': 'text' } } }],
        files: [{ path, text, owner, mode: '644', date: 'Mar 14 04:06', dir: true, binary: true, size }] } } }
  "top: false" marks a port outside nmap's default list of 1000 common ports.
*/
(function (root) {
  const CQ = root.CQ = root.CQ || {};

  /* ---- IP addresses ---- */
  const isIp = s => /^\d{1,3}(\.\d{1,3}){3}$/.test(s) && s.split('.').every(n => Number(n) < 256);
  const toInt = ip => ip.split('.').reduce((a, n) => a * 256 + Number(n), 0);
  const toIp = n => [24, 16, 8, 0].map(s => Math.floor(n / Math.pow(2, s)) % 256).join('.');

  /* '10.20.0.0/24' -> first and last address, or null. */
  function cidr(text) {
    const m = /^([\d.]+)\/(\d{1,2})$/.exec(text);
    if (!m || !isIp(m[1]) || Number(m[2]) > 32) return null;
    const size = Math.pow(2, 32 - Number(m[2]));
    const first = Math.floor(toInt(m[1]) / size) * size;
    return { first, last: first + size - 1, size, bits: Number(m[2]) };
  }
  const inNet = (ip, net) => { const c = cidr(net); const n = toInt(ip); return !!c && n >= c.first && n <= c.last; };

  /* ---- Files ---- */
  function normal(path, cwd, home) {
    let p = path === '~' || path.startsWith('~/') ? home + path.slice(1) : path;
    if (!p.startsWith('/')) p = cwd + '/' + p;
    const parts = [];
    p.split('/').forEach(x => { if (x === '..') parts.pop(); else if (x && x !== '.') parts.push(x); });
    return '/' + parts.join('/');
  }
  const parent = p => p.slice(0, p.lastIndexOf('/')) || '/';
  const base = p => p.slice(p.lastIndexOf('/') + 1) || '/';

  function buildFiles(list) {
    const fs = { '/': { dir: true, owner: 'root', mode: '755', date: 'Mar 10 09:00' }, '/tmp': { dir: true, text: '', owner: 'root', mode: '1777', date: 'Mar 20 08:00' } };
    (list || []).forEach(f => {
      const up = [];
      for (let p = parent(f.path); p !== '/'; p = parent(p)) up.unshift(p);
      up.forEach(p => { if (!fs[p]) fs[p] = { dir: true, owner: /^\/home\/./.test(p) ? f.owner || 'root' : 'root', mode: '755', date: f.date || 'Mar 10 09:00' }; });
      fs[f.path] = { dir: !!f.dir, text: f.text || '', binary: !!(f.binary || f.bin || f.program), size: f.size, owner: f.owner || 'root', group: f.group || f.owner || 'root', mode: f.mode || (f.dir ? '755' : '644'), date: f.date || 'Mar 10 09:00' };
      if (f.bin) fs[f.path].bin = f.bin;             // a normal tool: { path: '/usr/bin/find', bin: 'find', mode: '4755' }
      if (f.program) Object.assign(fs[f.path], { program: f.program, strings: f.strings }); // a compiled program, described as a script
      ['cert', 'keyId', 'pkey'].forEach(k => { if (f[k]) fs[f.path][k] = f[k]; });
      if (f.packets) Object.assign(fs[f.path], { packets: f.packets, binary: true, size: f.size || f.packets.length * 180 });
    });
    return fs;
  }

  /* bit: 4 read, 2 write, 1 enter/run. Every folder on the way must allow entry. */
  function can(host, user, path, bit) {
    const mine = (host.users[user] || {}).groups || [];
    const allowed = (n, b) => { const m = n.mode.slice(-3); return user === 'root' ? b !== 1 || !!n.dir || /[1357]/.test(m) : !!(Number(m[n.owner === user ? 0 : (n.group || n.owner) === user || mine.includes(n.group || n.owner) ? 1 : 2]) & b); };
    for (let p = parent(path); ; p = parent(p)) {
      if (host.fs[p] && !allowed(host.fs[p], 1)) return false;
      if (p === '/') break;
    }
    return !!host.fs[path] && allowed(host.fs[path], bit);
  }
  const special = n => (n.mode.length > 3 ? Number(n.mode[0]) : 0); // 4 SUID, 2 SGID, 1 sticky
  const children = (host, dir) => Object.keys(host.fs).filter(p => p !== '/' && parent(p) === dir).sort();

  /* ---- The lab world ---- */
  function create(lab) {
    const hosts = {};
    Object.keys(lab.hosts).forEach(id => {
      const h = lab.hosts[id];
      hosts[id] = Object.assign({ up: true, services: [], users: {}, ifaces: [] }, h, {
        id, fs: buildFiles(h.files), seen: new Set(), known: new Set(), rules: [], policy: 'ACCEPT', live: {}, arp: Object.assign({}, h.arp), fixed: new Set(),
        services: (h.services || []).map(s => Object.assign({ on: true, enabled: true }, s)),
        ifaces: (h.ifaces || []).map(i => Object.assign({ lan: 'lan', mac: h.mac }, i)), // copies: a lab can change them
        users: Object.assign({ root: { home: '/root', uid: 0 } }, h.users)
      });
      hosts[id].services.forEach(s => { if (s.conf && hosts[id].fs[s.conf]) hosts[id].live[s.conf] = hosts[id].fs[s.conf].text; });
      if (h.zone) hosts[id].live[h.zone] = hosts[id].fs[h.zone].text;
      (h.rules || []).forEach(r => hosts[id].rules.push(Object.assign({ s: '', d: '', p: '', port: 0, est: false, j: 'ACCEPT' }, r)));
      if (h.policy) hosts[id].policy = h.policy;
      Object.keys(hosts[id].users).forEach(u => {
        hosts[id].users[u] = Object.assign({ home: '/home/' + u }, hosts[id].users[u]);
        const home = hosts[id].users[u].home;
        if (!hosts[id].fs[home]) Object.assign(hosts[id].fs, buildFiles([{ path: home, dir: true, owner: u, mode: u === 'root' ? '700' : '755' }]), hosts[id].fs);
      });
    });
    const all = Object.values(hosts);
    const ipOf = h => (h.ifaces[0] ? h.ifaces[0].ip.split('/')[0] : '127.0.0.1');
    const byIp = ip => all.find(h => h.ifaces.some(i => i.ip.split('/')[0] === ip)) || null;

    /* The names a DNS server has loaded -> { 'full.name': 'address' }. */
    function zone(h) {
      const text = h.live[h.zone] || '', o = (/^\$ORIGIN\s+(\S+?)\.?\s*$/m.exec(text) || [])[1] || '', t = {};
      text.split('\n').forEach(l => { const m = /^(\S+)\s+(?:\d+\s+)?IN\s+A\s+([\d.]+)/.exec(l); if (m && isIp(m[2])) t[(m[1].endsWith('.') ? m[1].slice(0, -1) : m[1] + '.' + o).toLowerCase()] = m[2]; });
      return t;
    }
    const dnsHost = lab.dns ? hosts[lab.dns] : null;
    /* Services that answer: running, and not reserved for the machine itself. */
    const open = (h, from) => h.services.filter(s => s.on && (!s.local || h === from));

    /* Name or address -> address, or null. */
    function resolve(name, from) {
      if (isIp(name)) return name;
      if (name === 'localhost' || name === from.hostname) return '127.0.0.1';
      if (dnsHost) { const z = zone(dnsHost), ip = z[name.toLowerCase()]; if (ip) return ip; }
      const h = all.find(x => x.dns && (x.dns === name || x.hostname === name));
      return h ? ipOf(h) : null;
    }

    /* The network card "h" uses to talk directly to an address: the most exact match wins, as on Linux. */
    const card = (h, ip) => h.ifaces.filter(i => inNet(ip, i.ip)).sort((a, b) => cidr(b.ip).bits - cidr(a.ip).bits)[0] || null;
    const addr = i => i.ip.split('/')[0];

    /* First matching firewall rule on a router. pkt: { src, dst, port (0 = ping), est (part of an open connection) } */
    function verdict(router, pkt) {
      const hit = router.rules.find(r => (!r.s || inNet(pkt.src, r.s)) && (!r.d || inNet(pkt.dst, r.d)) && (!r.est || pkt.est) &&
        (!r.p || r.p === (pkt.port === 0 ? 'icmp' : 'tcp')) && (!r.port || r.port === pkt.port));
      return hit ? hit.j : router.policy;
    }

    /* Deliver one packet, one way -> { ok, src, via, dropped }. */
    function send(from, ip, port, est) {
      const to = byIp(ip);
      if (!to || !to.up) return { ok: false };
      const there = to.ifaces.find(i => addr(i) === ip);
      const own = card(from, ip);
      if (own) return { ok: own.lan === there.lan, src: addr(own), direct: true };
      const out = from.gateway && card(from, from.gateway);
      const router = out && byIp(from.gateway);
      if (!router || !router.up || router.ifaces.find(i => addr(i) === from.gateway).lan !== out.lan) return { ok: false };
      const src = addr(out);
      if (router === to) return { ok: true, src, via: from.gateway };
      const next = router.forward && card(router, ip);
      if (!next || next.lan !== there.lan) return { ok: false, via: from.gateway };
      const ok = verdict(router, { src, dst: ip, port, est }) === 'ACCEPT';
      return { ok, src, via: from.gateway, dropped: !ok };
    }

    /* There and back. port: a number, or nothing for ping. est: the connection is already open. */
    function trip(from, ip, port, est) {
      const go = send(from, ip, port || 0, !!est);
      if (!go.ok) return go;
      const back = send(byIp(ip), go.src, port ? -1 : 0, true);
      return back.ok ? go : { ok: false, via: go.via, dropped: back.dropped };
    }

    /* The machine at an address, if "from" can talk to it. */
    function reach(from, ip, port, est) {
      if (ip.startsWith('127.')) return from;
      const h = byIp(ip);
      if (h && h === from && h.up) return h;
      const t = trip(from, ip, port, est);
      if (!t.ok) return null;
      from.seen.add(t.direct ? ip : t.via);
      return h;
    }
    const dropped = (from, ip, port) => !!trip(from, ip, port).dropped;
    const via = (from, ip) => (byIp(ip) === from ? null : trip(from, ip).via || (card(from, ip) ? null : from.gateway || null));

    const inScope = ip => ip.startsWith('127.') || lab.scope.some(net => inNet(ip, net));
    return { lab, hosts, all, ipOf, byIp, resolve, reach, dropped, via, card, inScope, zone, dnsHost, open };
  }

  CQ.labnet = { create, isIp, toInt, toIp, cidr, inNet };
  CQ.labfs = { normal, parent, base, can, children, special };
})(typeof window !== 'undefined' ? window : globalThis);
