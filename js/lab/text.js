/* CyberQuest lab engine: text tools: sed, cut, tr, diff, xxd and the editor nano. */
(function (root) {
  const CQ = root.CQ = root.CQ || {};
  const C = CQ.labcmd = CQ.labcmd || {};
  const lines = t => { const a = t.split('\n'); if (a[a.length - 1] === '') a.pop(); return a; };
  const join = l => l.map(x => x + '\n').join('');

  /* Text of the files, or of the pipe -> { text } or { err }. */
  function take(sh, name, files, stdin) {
    if (!files.length) return stdin === null ? { err: name + ': give a file name, or send text with |' } : { text: stdin };
    let text = '';
    for (const f of files) { const r = sh.read(f); if (r.err) return { err: name + ': ' + r.err }; text += r.text; }
    return { text };
  }

  C.cut = (sh, args, stdin) => {
    let d = '\t', f = null, c = null;
    const files = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i], val = () => (a.length > 2 ? a.slice(2) : args[++i]);
      if (a.startsWith('-d')) d = val(); else if (a.startsWith('-f')) f = val(); else if (a.startsWith('-c')) c = val(); else files.push(a);
    }
    const want = String(f || c || '').split(',').map(p => /^(\d*)(-?)(\d*)$/.exec(p));
    if ((!f && !c) || want.some(w => !w || (!w[1] && !w[3])) || !d) return { err: "cut: try: cut -d ' ' -f 1,3 file" };
    const on = n => want.some(w => (w[2] ? n >= Number(w[1] || 1) && n <= Number(w[3] || 1e9) : n === Number(w[1])));
    const t = take(sh, 'cut', files, stdin);
    if (t.err) return t;
    return join(lines(t.text).map(l => (f ? (l.includes(d) ? l.split(d).filter((x, i) => on(i + 1)).join(d) : l) : l.split('').filter((x, i) => on(i + 1)).join(''))));
  };

  const range = s => s.replace(/\\n/g, '\n').replace(/(.)-(.)/g, (m, a, b) => { let r = ''; for (let i = a.charCodeAt(0); i <= b.charCodeAt(0); i++) r += String.fromCharCode(i); return r; });
  C.tr = (sh, args, stdin) => {
    if (stdin === null) return { err: "tr: send it text with |, for example: echo abc | tr a-z A-Z" };
    if (args[0] === '-s' && args[1]) { const set = range(args[1]); return { out: stdin.split('').filter((c, i, a) => !(set.includes(c) && a[i - 1] === c)).join('') }; }
    if (args[0] === '-d' && args[1]) { const del = range(args[1]); return { out: stdin.split('').filter(c => !del.includes(c)).join('') }; }
    if (args.length !== 2) return { err: "tr: try: tr a-z A-Z   or   tr -d ' '" };
    const a = range(args[0]), b = range(args[1]);
    return { out: stdin.split('').map(c => { const i = a.indexOf(c); return i < 0 ? c : b[Math.min(i, b.length - 1)]; }).join('') };
  };

  C.xxd = (sh, args, stdin) => {
    const back = args.some(a => /^-(r|rp|pr)$/.test(a)), t = take(sh, 'xxd', args.filter(a => a[0] !== '-'), stdin);
    if (t.err) return t;
    if (back) {
      const h = t.text.replace(/\s+/g, '');
      if (!/^([0-9a-f]{2})*$/i.test(h)) return { err: 'xxd: this is not clean hex' };
      return { out: (h.match(/../g) || []).map(x => String.fromCharCode(parseInt(x, 16))).join('') };
    }
    return t.text.split('').map(c => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
  };

  /* sed: s/a/b/[g], /text/d, Nd, -n 'N,Mp' */
  C.sed = (sh, args, stdin) => {
    const a = args.filter(x => x !== '-i' && x !== '-n' && x !== '-E'), inPlace = args.includes('-i'), quiet = args.includes('-n');
    const code = a.shift() || '', files = a;
    let fn;
    const s = /^(?:\/(.+)\/)?s(.)(.*)\2(.*)\2(g?)$/.exec(code), del = /^\/(.*)\/d$/.exec(code), num = /^(\d+)(?:,(\d+|\$))?([pd])$/.exec(code);
    try {
      if (s) {
        const parts = code.slice(code.indexOf('s' + s[2]) + 2).split(new RegExp('(?<!\\\\)' + s[2].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
        const un = x => x.split('\\' + s[2]).join(s[2]);
        const re = new RegExp(un(parts[0]), parts[2] === 'g' ? 'g' : ''), to = un(parts[1]).replace(/\$/g, '$$$$').replace(/\\(\d)/g, '$$$1'), only = s[1] ? new RegExp(s[1]) : null;
        fn = l => (only && !only.test(l) ? l : l.replace(re, to));
      } else if (del) { const re = new RegExp(del[1]); fn = l => (re.test(l) ? null : l); }
      else if (num) { const x = Number(num[1]), y = num[2] === '$' ? 1e9 : Number(num[2] || x); fn = (l, n) => { const hit = n >= x && n <= y; return num[3] === 'd' ? (hit ? null : l) : (quiet ? (hit ? l : null) : l); }; }
    } catch (e) { fn = null; }
    if (!fn) return { err: "sed: this lab supports: sed 's/old/new/' FILE, sed '/text/d' FILE, sed -n '3,5p' FILE. Add -i to change the file itself." };
    const work = t => join(lines(t).map((l, i) => fn(l, i + 1)).filter(l => l !== null));
    if (inPlace) {
      if (!files.length) return { err: 'sed: -i needs a file name' };
      for (const f of files) { const r = sh.read(f); const e = r.err || sh.write(f, work(r.text)); if (e) return { err: 'sed: ' + e }; }
      return '';
    }
    const t = take(sh, 'sed', files, stdin);
    return t.err ? t : { out: work(t.text) };
  };

  C.diff = (sh, args) => {
    const f = args.filter(a => a[0] !== '-');
    if (f.length !== 2) return { err: 'diff: give two files: diff before.txt after.txt' };
    const a = take(sh, 'diff', [f[0]], null), b = take(sh, 'diff', [f[1]], null);
    if (a.err || b.err) return { err: a.err || b.err };
    const x = lines(a.text), y = lines(b.text), L = x.map(() => []);
    const at = (i, j) => (i < x.length && j < y.length ? L[i][j] : 0);
    for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? 1 + at(i + 1, j + 1) : Math.max(at(i + 1, j), at(i, j + 1));
    let out = '', i = 0, j = 0;
    while (i < x.length || j < y.length) {
      if (i < x.length && j < y.length && x[i] === y[j]) { i++; j++; continue; }
      const i0 = i, j0 = j;
      while ((i < x.length || j < y.length) && !(i < x.length && j < y.length && x[i] === y[j])) { if (j >= y.length || (i < x.length && at(i + 1, j) >= at(i, j + 1))) i++; else j++; }
      const r = (s, e) => (e - s > 1 ? (s + 1) + ',' + e : String(e > s ? s + 1 : s));
      out += r(i0, i) + (i === i0 ? 'a' : j === j0 ? 'd' : 'c') + r(j0, j) + '\n' + x.slice(i0, i).map(l => '< ' + l + '\n').join('') + (i > i0 && j > j0 ? '---\n' : '') + y.slice(j0, j).map(l => '> ' + l + '\n').join('');
    }
    return { out };
  };

  /* The page shows an editor when sh.edit is set. save(text) returns an error text or ''. */
  C.nano = (sh, args) => {
    if (args.length !== 1) return { err: 'nano: try: nano notes.txt' };
    const name = args[0], p = sh.path(name), h = sh.at.host, user = sh.at.user, there = h.fs[p];
    let text = '';
    if (there) { const r = sh.read(name); if (r.err) return { err: 'nano: ' + r.err }; if (r.binary) return { err: 'nano: this is not a text file' }; text = r.text; }
    else if (!h.fs[CQ.labfs.parent(p)]) return { err: 'nano: folder not found' };
    const s = sh.at;
    sh.edit = { name: p, text, save(t) { const old = s.user; s.user = user; try { return sh.write(p, t && !t.endsWith('\n') ? t + '\n' : t); } finally { s.user = old; } } };
    return '';
  };

  Object.assign(CQ.labman, {
    cut: "cut -d 'X' -f N FILE\n  Split every line at the character X and keep part number N (also 1,3 or 2-).\n  cut -c 1-8 keeps the first 8 characters.",
    tr: "tr A B\n  Replace characters that come through the pipe. tr -d X deletes X. tr -s X joins repeated X into one.\n  Examples: tr a-z A-Z     tr -d '.'",
    xxd: 'xxd -p FILE      text to hex\nxxd -r -p FILE   hex to text\n  Example: echo 4869 | xxd -r -p',
    sed: "sed 's/OLD/NEW/' FILE    replace text (add g at the end for every match in a line)\nsed '/TEXT/d' FILE       leave out lines with TEXT\nsed -n '3,5p' FILE       show lines 3 to 5\n  sed only prints. Add -i to change the file itself: sed -i 's/yes/no/' FILE",
    diff: 'diff FILE1 FILE2\n  Show what changed. < lines are only in the first file, > lines only in the second.',
    nano: 'nano FILE\n  Open a simple text editor. Save writes the file, Cancel leaves it as it was.\n  Use sudo nano FILE for system files.'
  });
})(typeof window !== 'undefined' ? window : globalThis);
