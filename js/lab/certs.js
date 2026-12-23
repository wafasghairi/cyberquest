/*
  CyberQuest lab engine: certificates with a small part of openssl.
  A certificate file is an ordinary file with  cert: { subject, names: [], issuer, from, to, bits, sig }  and optional keyId.
  A private key file has  pkey: 'id'. A TLS service names its files: tlsCert: '/etc/ssl/x.crt', tlsKey: '/etc/ssl/x.key' (loaded at restart).
  "Today" in the labs is 2026-03-24. Trusted issuers: lab.trust = ['Halcyon Internal CA', ...]
*/
(function (root) {
  const CQ = root.CQ = root.CQ || {};
  const C = CQ.labcmd = CQ.labcmd || {};
  const TODAY = '2026-03-24';
  const fileOf = (h, p) => h.fs[p];

  function served(h, s) { const f = h.liveCert && h.liveCert[s.port]; return f || (h.fs[s.tlsCert] || {}).cert || null; }
  function verify(cert, name, trust) {
    if (!cert) return 'no certificate';
    if (cert.issuer === cert.subject && !trust.includes(cert.issuer)) return 'self-signed certificate';
    if (!trust.includes(cert.issuer)) return 'unable to get local issuer certificate';
    if (cert.to < TODAY) return 'certificate has expired';
    if (cert.from > TODAY) return 'certificate is not yet valid';
    if (name && !cert.names.some(n => n === name || (n.startsWith('*.') && name.split('.').slice(1).join('.') === n.slice(2)))) return 'hostname mismatch';
    return 'ok';
  }
  CQ.labcerts = { verify, served, TODAY };

  const text = c => 'Certificate:\n    Subject: CN = ' + c.subject + '\n    Issuer: CN = ' + c.issuer + '\n    Validity\n        Not Before: ' + c.from + '\n        Not After : ' + c.to + '\n    Public Key: RSA ' + (c.bits || 2048) + ' bit\n    Signature Algorithm: ' + (c.sig || 'sha256WithRSAEncryption') + '\n    X509v3 Subject Alternative Name:\n        ' + c.names.map(n => 'DNS:' + n).join(', ');

  C.openssl = (sh, a) => {
    const val = k => { const i = a.indexOf(k); return i < 0 ? null : a[i + 1]; }, h = sh.at.host, trust = sh.net.lab.trust || [];
    if (a[0] === 'x509' || a[0] === 'verify') {
      const f = a[0] === 'x509' ? val('-in') : a[a.length - 1], r = f ? sh.read(f) : { err: 'give a file with -in' };
      if (r.err) return { err: 'openssl: ' + r.err };
      const c = fileOf(h, sh.path(f)).cert;
      if (!c) return { err: 'openssl: ' + f + ' is not a certificate' };
      if (a[0] === 'verify') { const v = verify(c, '', trust); return v === 'ok' ? f + ': OK' : { err: f + ': verification failed: ' + v }; }
      return a.includes('-enddate') ? 'notAfter=' + c.to : a.includes('-subject') ? 'subject=CN = ' + c.subject : a.includes('-issuer') ? 'issuer=CN = ' + c.issuer : text(c);
    }
    if (a[0] === 's_client') {
      const m = /^([^:]+):(\d+)$/.exec(val('-connect') || '');
      if (!m) return { err: 'openssl: try: openssl s_client -connect NAME:443' };
      const d = CQ.labdial(sh, m[1], Number(m[2]));
      if (d.err) return d.err === 'scope' ? CQ.labguard(d.ip) : { err: 'connect: ' + (d.err === 'dns' ? 'Name not known' : d.why.slice(2)) };
      if (!d.s.tls) return { err: 'no peer certificate available: this service does not use TLS' };
      const c = served(d.h, d.s), name = val('-servername') || m[1], v = verify(c, CQ.labnet.isIp(name) ? '' : name, trust);
      return 'CONNECTED\n' + text(c) + '\n---\nVerification for ' + name + ': ' + v;
    }
    return { err: 'openssl: this lab supports: x509 -in FILE -noout -text, verify FILE, s_client -connect NAME:443' };
  };
  CQ.labman.openssl = 'openssl x509 -in FILE -noout -text      show a certificate (-enddate: only the end date)\nopenssl verify FILE                     check issuer and dates\nopenssl s_client -connect NAME:443      ask a server for its certificate and check it for this name';

  /* Restarting a TLS service loads its files. It refuses a key that does not belong to the certificate. */
  const old = C.systemctl;
  C.systemctl = (sh, args) => {
    const h = sh.at.host, a = args.filter(x => x[0] !== '-'), act = a[0], unit = (a[1] || '').replace(/\.service$/, '');
    if (sh.at.user === 'root' && ['restart', 'reload', 'start'].includes(act)) {
      for (const s of h.services.filter(x => x.unit === unit && x.tlsCert)) {
        const c = h.fs[s.tlsCert], k = h.fs[s.tlsKey];
        if (!c || !c.cert || !k || !k.pkey) { s.on = act === 'reload' ? s.on : false; return { err: unit + ': cannot load ' + (!c || !c.cert ? s.tlsCert : s.tlsKey) + '. The service did not start.' }; }
        if (c.keyId !== k.pkey) { if (act !== 'reload') s.on = false; return { err: unit + ': SSL_CTX_use_PrivateKey failed: key values mismatch. Certificate and key do not belong together.' }; }
        h.liveCert = Object.assign({}, h.liveCert, { [s.port]: c.cert });
      }
    }
    return old(sh, args);
  };
})(typeof window !== 'undefined' ? window : globalThis);
