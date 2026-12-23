/*
  CyberQuest lab engine: curl for http, https and ftp.
  A website is either fixed pages:      http: { server, index: true, pages: { '/a': 'text' } }
  or a small program in the lab data:   http: { server, handler(req, host) -> { code, headers, body } }
  req = { method, path, query: {}, form: {}, headers: {}, cookies: {}, body, tls, from }
  FTP with anonymous login:             ftp: { '/pub/file.txt': 'text' }
*/
(function (root) {
  const CQ = root.CQ = root.CQ || {};
  const C = CQ.labcmd = CQ.labcmd || {};
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const REASON = { 200: 'OK', 201: 'Created', 204: 'No Content', 301: 'Moved Permanently', 302: 'Found', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 429: 'Too Many Requests', 500: 'Internal Server Error' };
  const unplus = s => { try { return decodeURIComponent(String(s).replace(/\+/g, ' ')); } catch (e) { return String(s); } };
  const pairs = t => { const o = {}; String(t || '').split('&').filter(Boolean).forEach(p => { const i = p.indexOf('='); o[unplus(i < 0 ? p : p.slice(0, i))] = i < 0 ? '' : unplus(p.slice(i + 1)); }); return o; };

  const kidsOf = (names, path) => Array.from(new Set(names.filter(p => p.startsWith(path) && p !== path).map(p => p.slice(path.length).replace(/\/.*/, '/')))).sort();

  function fixed(http, path) {
    const pages = http.pages || {};
    if (has(pages, path)) return { code: 200, body: pages[path] };
    if (http.index && path.endsWith('/')) {
      const kids = kidsOf(Object.keys(pages), path);
      if (kids.length || path === '/') return { code: 200, body: '<h1>Directory listing for ' + path + '</h1>\n<ul>\n' + kids.map(k => '<li><a href="' + k + '">' + k + '</a></li>').join('\n') + '\n</ul>\n' };
    }
    return { code: 404, body: '<h1>404 Not Found</h1>\n' };
  }

  /* One request to one service. Also used by lab checks: CQ.labweb(host, service, { path, ... }) */
  function serve(h, s, req) {
    const full = Object.assign({ method: 'GET', path: '/', headers: {}, cookies: {}, body: '', tls: !!s.tls, from: '' }, req);
    const q = full.path.indexOf('?');
    full.query = pairs(q < 0 ? '' : full.path.slice(q + 1));
    if (q >= 0) full.path = full.path.slice(0, q);
    full.path = unplus(full.path.replace(/\+/g, '%2B'));
    full.form = pairs(full.body);
    const r = s.http.handler ? s.http.handler(full, h) : fixed(s.http, full.path);
    return Object.assign({ code: 200, headers: {}, body: '' }, r);
  }
  CQ.labweb = serve;

  C.curl = (sh, args) => {
    const o = { method: '', headers: {}, cookies: {}, body: '' };
    let head = false, both = false, follow = false, save = null, url = null;
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '-I') head = true;
      else if (a === '-i') both = true;
      else if (a === '-L') follow = true;
      else if (['-s', '-k', '-v', '-sS'].includes(a)) continue;
      else if (['-o', '-X', '-d', '--data', '-H', '-b', '-u', '-A'].includes(a)) {
        const v = args[++i];
        if (v === undefined) return { err: 'curl: option ' + a + ' needs a value' };
        if (a === '-o') save = v;
        else if (a === '-X') o.method = v.toUpperCase();
        else if (a === '-d' || a === '--data') o.body += (o.body ? '&' : '') + v;
        else if (a === '-b') v.split(';').forEach(c => { const e = c.indexOf('='); if (e > 0) o.cookies[c.slice(0, e).trim()] = c.slice(e + 1).trim(); });
        else if (a === '-u') o.headers.authorization = 'Basic ' + btoa(v);
        else if (a === '-A') o.headers['user-agent'] = v;
        else { const e = v.indexOf(':'); if (e > 0) o.headers[v.slice(0, e).trim().toLowerCase()] = v.slice(e + 1).trim(); }
      } else if (a[0] === '-') return { err: 'curl: option ' + a + ' is not available in this lab. Try: man curl' };
      else url = a;
    }
    if (o.headers.cookie) o.headers.cookie.split(';').forEach(c => { const e = c.indexOf('='); if (e > 0) o.cookies[c.slice(0, e).trim()] = c.slice(e + 1).trim(); });
    if (!o.method) o.method = head ? 'HEAD' : o.body ? 'POST' : 'GET';

    for (let hop = 0; hop < 5; hop++) {
      const m = /^(?:(https?|ftp):\/\/)?([^/:?]+)(?::(\d+))?([/?][^\s]*)?$/.exec(url || '');
      if (!m) return { err: 'curl: give an address, for example: curl http://10.20.0.30/  (spaces in an address are written %20)' };
      const kind = m[1] || 'http';
      const port = Number(m[3] || { http: 80, https: 443, ftp: 21 }[kind]), d = CQ.labdial(sh, m[2], port);
      if (d.err === 'dns') return { err: 'curl: (6) Could not resolve host: ' + m[2] };
      if (d.err === 'scope') return CQ.labguard(d.ip);
      if (d.err) return { err: 'curl: (7) Failed to connect to ' + m[2] + ' port ' + port + d.why };
      const path = (m[4] || '/').replace(/^\?/, '/?');
      let text;
      if (kind === 'ftp') {
        if (!d.s.ftp) return { err: d.s.name === 'ftp' ? 'curl: (67) Access denied: 530 (this server wants a user name and password)' : 'curl: (8) this service does not speak FTP' };
        if (has(d.s.ftp, path)) text = d.s.ftp[path];
        else {
          const kids = path.endsWith('/') ? kidsOf(Object.keys(d.s.ftp), path) : [];
          if (!kids.length) return { err: 'curl: (78) the file does not exist. Folders end in /' };
          text = kids.map(k => (k.endsWith('/') ? 'drwxr-xr-x  ' : '-rw-r--r--  ') + k.replace('/', '')).join('\n') + '\n';
        }
      } else {
        if (kind === 'https' && !d.s.tls) return { err: 'curl: (35) this service does not speak HTTPS on port ' + port };
        if (!d.s.http) return { err: 'curl: (1) Received HTTP/0.9 when not allowed (the service on port ' + port + ' is not a website)' };
        const r = serve(d.h, d.s, Object.assign({}, o, { path, tls: kind === 'https', from: sh.net.card(sh.at.host, d.ip) ? sh.net.card(sh.at.host, d.ip).ip.split('/')[0] : sh.net.ipOf(sh.at.host) }));
        if (follow && r.headers.Location && r.code < 400 && r.code >= 300) {
          url = /^https?:/.test(r.headers.Location) ? r.headers.Location : kind + '://' + m[2] + (m[3] ? ':' + m[3] : '') + r.headers.Location;
          if (o.method === 'POST') { o.method = 'GET'; o.body = ''; }
          continue;
        }
        const headers = 'HTTP/1.1 ' + r.code + ' ' + (REASON[r.code] || '') + '\nServer: ' + d.s.http.server + '\n' + Object.keys(r.headers).map(k => k + ': ' + r.headers[k] + '\n').join('');
        text = head ? headers : both ? headers + '\n' + r.body : r.body;
      }
      if (save) { const e = sh.write(save, text); return e ? { err: 'curl: (23) ' + e } : ''; }
      return text;
    }
    return { err: 'curl: (47) too many redirects' };
  };

  CQ.labman.curl = 'curl [OPTIONS] URL\n  Talk to a website (http, https) or a file server (ftp) and print the answer.\n  -I            only the headers\n  -i            headers and page\n  -L            follow redirects\n  -d "a=1&b=2"  send form data (a POST request)\n  -X METHOD     choose the method: GET, POST, PUT, DELETE\n  -H "Name: v"  send a header\n  -b "name=v"   send a cookie\n  -u user:pw    log in with basic authentication\n  -o FILE       save to a file\n  Put URLs with ? or & in quotes. Examples:\n  curl http://10.20.0.30:80/\n  curl ftp://10.20.0.30/';
})(typeof window !== 'undefined' ? window : globalThis);
