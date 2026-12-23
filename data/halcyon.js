/*
  CyberQuest: the Halcyon network after the split into zones. Labs start from CQ.halcyon.* and change what they need.
  Each function returns a fresh object. Extra settings are added with the second argument.
*/
CQ.halcyon = (() => {
  const D = '.halcyon-freight.example';
  const mix = (base, extra) => Object.assign(base, extra || {});
  const ssh = more => mix({ port: 22, name: 'ssh', unit: 'ssh', desc: 'OpenBSD Secure Shell server', version: 'OpenSSH 9.2p1 Debian', banner: 'SSH-2.0-OpenSSH_9.2p1 Debian', ssh: true }, more);
  const analyst = more => mix({ uid: 1000, key: true }, more);
  const zones = { servers: ['10.20.0.1', '52:54:00:1c:20:01'], office: ['10.20.0.65', '52:54:00:1c:20:02'], warehouse: ['10.20.0.129', '52:54:00:1c:20:03'] };

  /* host('hf-web-01', '10.20.0.25', 'servers', { ... }) */
  const host = (name, ip, zone, more) => mix({
    hostname: name, dns: name + D, mac: '52:54:00:1c:21:' + Number(ip.split('.')[3]).toString(16).padStart(2, '0'), gateway: zones[zone][0],
    ifaces: [{ name: 'eth0', ip: ip + '/26', lan: zone }], users: { analyst: analyst() }, services: [ssh()]
  }, more);
  const router = more => mix({
    hostname: 'hf-gw-01', dns: 'hf-gw-01' + D, mac: '52:54:00:1c:20:01', forward: true,
    ifaces: Object.keys(zones).map((z, i) => ({ name: 'eth' + i, ip: zones[z][0] + '/26', lan: z, mac: zones[z][1], note: z })),
    users: { analyst: analyst({ sudo: true }) }, services: [ssh()], motd: 'hf-gw-01, router between the zones. You are an administrator here (sudo).',
    files: [{ path: '/etc/iptables', dir: true }]
  }, more);
  /* Your own machine in the office. files: { 'name.txt': 'text' } */
  const desk = (files, more) => host('hf-scan-01', '10.20.0.70', 'office', mix({
    mac: '52:54:00:1c:20:10', services: [],
    files: Object.keys(files || {}).map(n => ({ path: '/home/analyst/' + n, owner: 'analyst', date: 'Mar 19 08:30', text: files[n] }))
  }, more));

  /* file(path, text, owner, mode, group, date) */
  const file = (path, text, owner, mode, group, date) => ({ path, text, owner: owner || 'root', mode: mode || '644', group: group || owner || 'root', date: date || 'Mar 10 09:00' });
  /* A single Linux server that a lab starts on directly. */
  const server = (name, ip, more) => host(name, ip, 'servers', mix({ motd: name }, more));

  return { ssh, analyst, host, router, desk, zones, D, file, server };
})();
