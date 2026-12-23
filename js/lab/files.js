/* CyberQuest lab engine 3/4: everyday Linux commands (files, text, session), modelled on the real ones. */
(function (root) {
  const CQ = root.CQ = root.CQ || {};
  const C = CQ.labcmd = CQ.labcmd || {};
  const F = () => CQ.labfs;

  /* ['-la', 'x'] with 'la' -> { f: { l, a }, rest: ['x'] }. withValue: flags followed by a value. */
  function opts(name, args, allowed, withValue) {
    const f = {}, rest = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (!/^-[^-\d]/.test(a)) { rest.push(a); continue; }
      for (let k = 1; k < a.length; k++) {
        const c = a[k];
        if ((withValue || '').includes(c)) { f[c] = a.slice(k + 1) || args[++i]; if (f[c] === undefined) return { err: name + ": option -" + c + ' needs a value' }; break; }
        if (!allowed.includes(c)) return { err: name + ": option -" + c + ' is not available in this lab. Try: man ' + name };
        f[c] = true;
      }
    }
    return { f, rest };
  }
  CQ.labopts = opts;

  const lines = t => { const a = t.split('\n'); if (a[a.length - 1] === '') a.pop(); return a; };

  /* Text from files, or from the pipe when no file is given. */
  function input(sh, name, files, stdin) {
    if (!files.length) return stdin === null ? { err: name + ': give a file name, or send text with |' } : { list: [{ text: stdin }] };
    const list = [];
    let err = '';
    files.forEach(n => { const r = sh.read(n); if (r.err) err += name + ': ' + r.err + '\n'; else list.push({ name: n, text: r.binary ? '(binary data, not readable text)\n' : r.text }); });
    return { list, err };
  }

  C.pwd = sh => sh.at.cwd;
  C.whoami = sh => sh.at.user;
  C.hostname = sh => sh.at.host.hostname;
  C.echo = (sh, a) => (a[0] === '-n' ? { out: a.slice(1).join(' ') } : a[0] === '-e' ? a.slice(1).join(' ').replace(/\\n/g, '\n').replace(/\\t/g, '\t') : a.join(' ') || '\n');
  C.printf = (sh, a) => { let i = 1; return { out: (a[0] || '').replace(/%[sd]/g, () => a[i++] || '').replace(/\\n/g, '\n').replace(/\\t/g, '\t') }; };
  C.clear = () => ({ out: '', clear: true });
  C.history = sh => sh.history.map((h, i) => String(i + 1).padStart(4) + '  ' + h).join('\n');

  C.cd = (sh, a) => {
    const name = a[0] || '~', p = sh.path(name), n = sh.at.host.fs[p];
    if (!n) return { err: 'cd: ' + name + ': No such file or directory' };
    if (!n.dir) return { err: 'cd: ' + name + ': Not a directory' };
    if (!F().can(sh.at.host, sh.at.user, p, 1)) return { err: 'cd: ' + name + ': Permission denied' };
    sh.at.cwd = p;
    return '';
  };

  C.cat = (sh, a, stdin) => { const i = input(sh, 'cat', a, stdin); return i.list ? { out: i.list.map(x => x.text).join(''), err: i.err } : i; };

  C.grep = (sh, args, stdin) => {
    const o = opts('grep', args, 'ivcnrEqlowh', 'ABC');
    if (o.err) return o;
    const pat = o.rest.shift();
    if (pat === undefined) return { err: 'grep: give the text to search for, for example: grep ssh notes.txt' };
    let re;
    try { re = new RegExp(pat, o.f.i ? 'i' : ''); } catch (e) { return { err: 'grep: the pattern is not valid' }; }
    let files = o.rest;
    if (o.f.r) {
      const h = sh.at.host;
      files = [].concat(...(files.length ? files : ['.']).map(d => { const p = sh.path(d); return Object.keys(h.fs).filter(k => !h.fs[k].dir && (k === p || k.startsWith(p === '/' ? '/' : p + '/'))).sort(); }));
      if (!files.length) return { err: 'grep: no files found' };
    }
    const i = input(sh, 'grep', files, stdin);
    if (!i.list) return i;
    let out = '';
    if (o.f.w) re = new RegExp('\\b(?:' + pat + ')\\b', o.f.i ? 'i' : '');
    if (o.f.q) return { out: '', code: i.list.some(x => lines(x.text).some(l => re.test(l) !== !!o.f.v)) ? 0 : 1 };
    i.list.forEach(x => {
      const tag = i.list.length > 1 || o.f.r ? x.name + ':' : '';
      const hits = lines(x.text).map((l, n) => ({ l, n: n + 1 })).filter(z => re.test(z.l) !== !!o.f.v);
      if (o.f.c) out += tag + hits.length + '\n';
      else if (o.f.A || o.f.B || o.f.C) {
        const all = lines(x.text), up = Number(o.f.B || o.f.C || 0), down = Number(o.f.A || o.f.C || 0), on = new Set();
        hits.forEach(z => { for (let q = z.n - up; q <= z.n + down; q++) if (q > 0 && q <= all.length) on.add(q); });
        on.forEach(q => { out += tag + all[q - 1] + '\n'; });
      } else if (o.f.l) { if (hits.length) out += x.name + '\n'; }
      else hits.forEach(z => { const t = o.f.h ? '' : tag; if (o.f.o) (z.l.match(new RegExp(pat, o.f.i ? 'gi' : 'g')) || []).forEach(q => { out += t + q + '\n'; }); else out += t + (o.f.n ? z.n + ':' : '') + z.l + '\n'; });
    });
    return { out, err: i.err, code: out && !(o.f.c && !/[1-9]/.test(out)) ? 0 : 1 };
  };

  const cut = (name, pick) => (sh, args, stdin) => {
    const a = args.slice();
    let n = 10;
    const m = a[0] && /^-(\d+)$/.exec(a[0]);
    if (m) { n = Number(m[1]); a.shift(); } else if (a[0] === '-n') { n = Number(a[1]); a.splice(0, 2); }
    if (!Number.isInteger(n) || n < 0) return { err: name + ': give a number of lines, for example: ' + name + ' -n 5 file' };
    const i = input(sh, name, a, stdin);
    return i.list ? { out: i.list.map(x => pick(lines(x.text), n).map(l => l + '\n').join('')).join(''), err: i.err } : i;
  };
  C.head = cut('head', (l, n) => l.slice(0, n));
  C.tail = cut('tail', (l, n) => (n ? l.slice(-n) : []));

  C.wc = (sh, args, stdin) => {
    const o = opts('wc', args, 'lwc');
    if (o.err) return o;
    const i = input(sh, 'wc', o.rest, stdin);
    if (!i.list) return i;
    const all = !o.f.l && !o.f.w && !o.f.c;
    return { out: i.list.map(x => [[o.f.l, lines(x.text).length], [o.f.w, x.text.split(/\s+/).filter(Boolean).length], [o.f.c, x.text.length]]
      .filter(z => all || z[0]).map(z => z[1]).join(' ') + (x.name ? ' ' + x.name : '')).join('\n'), err: i.err };
  };
  C.sort = (sh, args, stdin) => {
    const o = opts('sort', args, 'nru');
    if (o.err) return o;
    const i = input(sh, 'sort', o.rest, stdin);
    if (!i.list) return i;
    let l = [].concat(...i.list.map(x => lines(x.text)));
    l.sort(o.f.n ? (a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0) : undefined);
    if (o.f.r) l.reverse();
    if (o.f.u) l = l.filter((x, k) => x !== l[k - 1]);
    return { out: l.join('\n'), err: i.err };
  };
  C.uniq = (sh, args, stdin) => {
    const o = opts('uniq', args, 'c');
    if (o.err) return o;
    const i = input(sh, 'uniq', o.rest, stdin);
    if (!i.list) return i;
    const res = [];
    [].concat(...i.list.map(x => lines(x.text))).forEach(l => { const p = res[res.length - 1]; if (p && p.l === l) p.n++; else res.push({ l, n: 1 }); });
    return { out: res.map(r => (o.f.c ? String(r.n).padStart(7) + ' ' : '') + r.l).join('\n'), err: i.err };
  };

  C.base64 = (sh, args, stdin) => {
    const o = opts('base64', args, 'd');
    if (o.err) return o;
    const i = input(sh, 'base64', o.rest, stdin);
    if (!i.list) return i;
    const t = i.list.map(x => x.text).join('');
    try { return o.f.d ? atob(t.replace(/\s/g, '')) : btoa(t); } catch (e) { return { err: 'base64: invalid input' }; }
  };
  C.sha256sum = (sh, a, stdin) => { const i = input(sh, 'sha256sum', a, stdin); return i.list ? { out: i.list.map(x => CQ.sha256(x.text) + '  ' + (x.name || '-')).join('\n'), err: i.err } : i; };

})(typeof window !== 'undefined' ? window : globalThis);
