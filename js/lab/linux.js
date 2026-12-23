/* CyberQuest lab engine: owners, groups and modes; find; copying and moving; tests for scripts. */
(function (root) {
  const CQ = root.CQ = root.CQ || {};
  const C = CQ.labcmd = CQ.labcmd || {};
  const F = () => CQ.labfs;
  const TODAY = 'Mar 20 10:30';
  const groups = (h, u) => [u].concat((h.users[u] || {}).groups || []);

  const bits = n => { const m = n.mode.slice(-3), s = F().special(n); return (n.dir ? 'd' : '-') + m.split('').map((d, i) => (d & 4 ? 'r' : '-') + (d & 2 ? 'w' : '-') + (i === 0 && s & 4 ? (d & 1 ? 's' : 'S') : i === 1 && s & 2 ? (d & 1 ? 's' : 'S') : i === 2 && s & 1 ? (d & 1 ? 't' : 'T') : d & 1 ? 'x' : '-')).join(''); };
  CQ.labbits = bits;
  const size = n => (n.dir ? 4096 : n.size || n.text.length || (n.bin || n.program ? 35280 : 0));

  C.ls = (sh, args) => {
    const o = CQ.labopts('ls', args, 'lahd1tR');
    if (o.err) return o;
    const h = sh.at.host, l = o.f.l, row = (p, label) => { const n = h.fs[p]; return l ? bits(n) + ' ' + n.owner.padEnd(9) + ' ' + (n.group || n.owner).padEnd(9) + ' ' + String(size(n)).padStart(8) + ' ' + n.date + ' ' + label : label + (n.dir ? '/' : ''); };
    let out = '', err = '';
    const files = [], dirs = [];
    (o.rest.length ? o.rest : ['.']).forEach(t => { const n = h.fs[sh.path(t)]; if (!n) err += "ls: cannot access '" + t + "': No such file or directory\n"; else (n.dir && !o.f.d ? dirs : files).push(t); });
    if (files.length) out += files.map(t => row(sh.path(t), t)).join(l ? '\n' : '  ') + '\n';
    dirs.forEach(t => {
      const p = sh.path(t);
      if (!F().can(h, sh.at.user, p, 4)) { err += "ls: cannot open directory '" + t + "': Permission denied\n"; return; }
      const kids = F().children(h, p).filter(c => o.f.a || F().base(c)[0] !== '.');
      if (files.length + dirs.length > 1) out += (out ? '\n' : '') + t + ':\n';
      const rows = (o.f.a && l ? [row(p, '.')] : []).concat(kids.map(c => row(c, F().base(c))));
      if (rows.length) out += rows.join(l || o.f['1'] ? '\n' : '  ') + '\n';
    });
    return { out, err };
  };

  C.stat = (sh, a) => { const p = sh.path(a[0] || '.'), n = sh.at.host.fs[p]; return n ? '  File: ' + a[0] + '\n  Size: ' + size(n) + '\nAccess: (' + n.mode.padStart(4, '0') + '/' + bits(n) + ')  Uid: ' + n.owner + '  Gid: ' + (n.group || n.owner) : { err: "stat: cannot stat '" + (a[0] || '') + "': No such file or directory" }; };
  C.id = (sh, a) => {
    const h = sh.at.host, u = a[0] || sh.at.real || sh.at.user, x = h.users[u];
    if (!x) return { err: "id: '" + u + "': no such user" };
    const n = u === 'root' ? 0 : x.uid || 1000;
    return 'uid=' + n + '(' + u + ') gid=' + n + '(' + u + ') groups=' + n + '(' + u + ')' + (x.groups || []).map((g, i) => ',' + (1100 + i) + '(' + g + ')').join('') + (sh.at.real && !a[0] ? ' euid=0(' + sh.at.user + ')' : '');
  };
  C.groups = (sh, a) => { const u = a[0] || sh.at.user; return sh.at.host.users[u] ? groups(sh.at.host, u).join(' ') : { err: "groups: '" + u + "': no such user" }; };

  /* chmod 640 file, chmod u+x,go-w file */
  C.chmod = (sh, args) => {
    const deep = args[0] === '-R', a = deep ? args.slice(1) : args, m = a.shift(), h = sh.at.host;
    if (!m || !a.length) return { err: 'chmod: try: chmod 640 FILE   or   chmod g-w FILE' };
    const work = n => {
      if (/^[0-7]{3,4}$/.test(m)) return m.replace(/^0(?=\d{3})/, '');
      const d = n.mode.slice(-3).split('').map(Number);
      let s = F().special(n);
      for (const part of m.split(',')) {
        const x = /^([ugoa]*)([+=-])([rwxst]*)$/.exec(part);
        if (!x) return null;
        const who = !x[1] || x[1].includes('a') ? 'ugo' : x[1], v = (x[3].includes('r') ? 4 : 0) | (x[3].includes('w') ? 2 : 0) | (x[3].includes('x') ? 1 : 0);
        'ugo'.split('').forEach((w, i) => { if (who.includes(w)) d[i] = x[2] === '+' ? d[i] | v : x[2] === '-' ? d[i] & ~v : v; });
        const b = (x[3].includes('s') ? (who.includes('u') ? 4 : 0) | (who.includes('g') && x[1] ? 2 : 0) : 0) | (x[3].includes('t') ? 1 : 0);
        s = x[2] === '-' ? s & ~b : s | b;
      }
      return (s || '') + d.join('');
    };
    let err = '';
    a.forEach(f => {
      const p = sh.path(f);
      if (!h.fs[p]) { err += "chmod: cannot access '" + f + "': No such file or directory\n"; return; }
      Object.keys(h.fs).filter(k => k === p || (deep && k.startsWith(p + '/'))).forEach(k => {
        if (sh.at.user !== 'root' && h.fs[k].owner !== sh.at.user) { err += "chmod: changing permissions of '" + f + "': Operation not permitted\n"; return; }
        const v = work(h.fs[k]);
        if (v === null) err += "chmod: invalid mode: '" + m + "'\n"; else h.fs[k].mode = v;
      });
    });
    return { err };
  };
  C.chown = (sh, args) => {
    const deep = args[0] === '-R', a = deep ? args.slice(1) : args, m = /^([\w-]*)(?::([\w-]+))?$/.exec(a.shift() || ''), h = sh.at.host;
    if (!m || !a.length) return { err: 'chown: try: sudo chown USER:GROUP FILE' };
    if (sh.at.user !== 'root') return { err: 'chown: Operation not permitted (try sudo)' };
    if (m[1] && !h.users[m[1]]) return { err: "chown: invalid user: '" + m[1] + "'" };
    let err = '';
    a.forEach(f => { const p = sh.path(f); if (!h.fs[p]) err += "chown: cannot access '" + f + "': No such file or directory\n"; Object.keys(h.fs).filter(k => k === p || (deep && k.startsWith(p + '/'))).forEach(k => { if (m[1]) h.fs[k].owner = m[1]; if (m[2]) h.fs[k].group = m[2]; }); });
    return { err };
  };
  C.chgrp = (sh, a) => (a.length < 2 ? { err: 'chgrp: try: sudo chgrp GROUP FILE' } : C.chown(sh, [':' + a[0]].concat(a.slice(1))));

  C.usermod = (sh, a) => {
    const h = sh.at.host, i = a.indexOf('-aG'), only = a.indexOf('-G'), u = a[a.length - 1];
    if (sh.at.user !== 'root') return { err: 'usermod: Permission denied (try sudo)' };
    if ((i < 0 && only < 0) || a.length < 3) return { err: 'usermod: try: sudo usermod -aG GROUP USER' };
    if (!h.users[u]) return { err: "usermod: user '" + u + "' does not exist" };
    const add = a[(i < 0 ? only : i) + 1].split(',');
    h.users[u].groups = i < 0 ? add : Array.from(new Set((h.users[u].groups || []).concat(add)));
    return '';
  };
  C.gpasswd = (sh, a) => {
    const u = sh.at.host.users[a[1]];
    if (sh.at.user !== 'root') return { err: 'gpasswd: Permission denied (try sudo)' };
    if (a[0] !== '-d' || !u || !a[2]) return { err: 'gpasswd: try: sudo gpasswd -d USER GROUP' };
    u.groups = (u.groups || []).filter(g => g !== a[2]);
    return 'Removing user ' + a[1] + ' from group ' + a[2];
  };

  /* ---- mkdir, touch, rm, cp, mv ---- */
  const mayChange = (sh, p) => { const h = sh.at.host, d = F().parent(p), u = sh.at.user; return F().can(h, u, d, 2) && (u === 'root' || !(F().special(h.fs[d]) & 1) || h.fs[p].owner === u); };
  C.mkdir = (sh, args) => {
    let err = '';
    const deep = args.includes('-p');
    args.filter(x => x[0] !== '-').forEach(f => {
      const h = sh.at.host, make = p => {
        if (h.fs[p]) return deep && h.fs[p].dir ? '' : 'File exists';
        const up = F().parent(p);
        if (!h.fs[up]) { if (!deep) return 'No such file or directory'; const e = make(up); if (e) return e; }
        if (!F().can(h, sh.at.user, up, 2)) return 'Permission denied';
        h.fs[p] = { dir: true, text: '', owner: sh.at.user, group: sh.at.user, mode: '755', date: TODAY };
        return '';
      };
      const e = make(sh.path(f));
      if (e) err += "mkdir: cannot create directory '" + f + "': " + e + '\n';
    });
    return { err };
  };
  C.touch = (sh, a) => ({ err: a.map(f => { const n = sh.at.host.fs[sh.path(f)]; const e = n && n.dir ? '' : sh.write(f, '', true); return e ? 'touch: ' + e + '\n' : ''; }).join('') });
  C.rm = (sh, args) => {
    const deep = args.some(x => /^-[a-z]*r/i.test(x)), force = args.some(x => /^-[a-z]*f/.test(x)), h = sh.at.host;
    let err = '';
    args.filter(x => x[0] !== '-').forEach(f => {
      const p = sh.path(f);
      if (!h.fs[p]) { if (!force) err += "rm: cannot remove '" + f + "': No such file or directory\n"; return; }
      if (p === '/') { err += "rm: it is dangerous to operate recursively on '/'\n"; return; }
      if (h.fs[p].dir && !deep) { err += "rm: cannot remove '" + f + "': Is a directory\n"; return; }
      if (!mayChange(sh, p)) { err += "rm: cannot remove '" + f + "': Permission denied\n"; return; }
      Object.keys(h.fs).filter(k => k === p || k.startsWith(p + '/')).forEach(k => delete h.fs[k]);
    });
    return { err };
  };
  const copy = move => (sh, args) => {
    const name = move ? 'mv' : 'cp', deep = move || args.some(x => /^-[a-z]*[ra]/i.test(x)), keep = move || args.some(x => /^-[a-z]*[pa]/.test(x)), a = args.filter(x => x[0] !== '-'), to = a.pop(), h = sh.at.host;
    if (!a.length) return { err: name + ': try: ' + name + ' SOURCE TARGET' };
    let err = '';
    a.forEach(f => {
      const from = sh.path(f), n = h.fs[from];
      let dest = sh.path(to);
      if (h.fs[dest] && h.fs[dest].dir) dest = (dest === '/' ? '' : dest) + '/' + F().base(from);
      if (!n) { err += name + ": cannot stat '" + f + "': No such file or directory\n"; return; }
      if (n.dir && !deep) { err += "cp: -r not specified; omitting directory '" + f + "'\n"; return; }
      const up = F().parent(dest), target = h.fs[dest];
      if (!move && !n.dir && !F().can(h, sh.at.user, from, 4)) { err += "cp: cannot open '" + f + "' for reading: Permission denied\n"; return; }
      if (move && !mayChange(sh, from)) { err += "mv: cannot move '" + f + "': Permission denied\n"; return; }
      if (!h.fs[up]) { err += name + ": cannot create '" + to + "': No such file or directory\n"; return; }
      if (target && !move ? !F().can(h, sh.at.user, dest, 2) : !F().can(h, sh.at.user, up, 2)) { err += name + ": cannot create '" + to + "': Permission denied\n"; return; }
      Object.keys(h.fs).filter(k => k === from || k.startsWith(from + '/')).forEach(k => {
        const c = Object.assign({}, h.fs[k]), d = dest + k.slice(from.length), old = h.fs[d];
        if (!keep) { c.owner = c.group = sh.at.user; c.mode = old ? old.mode : c.mode.slice(-3); c.date = TODAY; if (old) { c.owner = old.owner; c.group = old.group; } }
        if (move) delete h.fs[k];
        h.fs[d] = c;
      });
    });
    return { err };
  };
  C.cp = copy(false);
  C.mv = copy(true);

  /* ---- find ---- */
  C.find = (sh, args) => {
    const h = sh.at.host, a = args.slice(), starts = [];
    while (a.length && a[0][0] !== '-') starts.push(a.shift());
    if (!starts.length) starts.push('.');
    const tests = [];
    let run = null, max = Infinity, quit = false;
    const bad = t => ({ err: 'find: ' + t + '\nTry: man find' });
    while (a.length) {
      const k = a.shift();
      if (k === '-writable' || k === '-readable') { const b = k === '-writable' ? 2 : 4; tests.push(p => F().can(h, sh.at.real || sh.at.user, p, b)); continue; }
      if (k === '-print' || k === '-ls') continue;
      if (k === '-quit') { quit = true; continue; }
      if (k === '-exec') { const e = a.findIndex(x => x === ';' || x === '+'); if (e < 1) return bad('-exec must end with \\;'); run = a.splice(0, e); a.shift(); continue; }
      const v = a.shift();
      if (v === undefined) return bad('missing value after ' + k);
      if (k === '-name' || k === '-iname') { const re = new RegExp('^' + v.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', k === '-iname' ? 'i' : ''); tests.push(p => re.test(F().base(p))); }
      else if (k === '-type' && /^[fd]$/.test(v)) tests.push(p => !!h.fs[p].dir === (v === 'd'));
      else if (k === '-user') tests.push(p => h.fs[p].owner === v);
      else if (k === '-group') tests.push(p => (h.fs[p].group || h.fs[p].owner) === v);
      else if (k === '-maxdepth') max = Number(v);
      else if (k === '-size') { const m = /^([+-]?)(\d+)([ckMG]?)$/.exec(v); if (!m) return bad('-size: example: -size +10M'); const u = { c: 1, k: 1024, M: 1048576, G: 1073741824, '': 512 }[m[3]], w = m[2] * u; tests.push(p => (m[1] === '+' ? size(h.fs[p]) > w : m[1] === '-' ? size(h.fs[p]) < w : Math.ceil(size(h.fs[p]) / u) === Number(m[2]))); }
      else if (k === '-perm') {
        const w = v.replace(/^[-/]/, '').replace(/^u=s$/, '4000').replace(/^g=s$/, '2000').replace(/^o=w$/, '0002');
        if (!/^[0-7]{3,4}$/.test(w)) return bad('-perm: example: -perm -4000');
        const num = parseInt(w, 8), all = v[0] === '-', any = v[0] === '/';
        tests.push(p => { const x = parseInt(h.fs[p].mode, 8); return all ? (x & num) === num : any ? !!(x & num) : x === num; });
      } else return bad(k + ' is not available in this lab');
    }
    let out = '', err = '', stop = false;
    const walk = (p, shown, d) => {
      if (stop) return;
      if (tests.every(t => t(p))) {
        if (!run) out += shown + '\n';
        else { const r = sh.call(run.map(x => x.split('{}').join(shown)), null); out += r.out; err += r.err; }
        if (quit) { stop = true; return; }
      }
      if (!h.fs[p].dir || d >= max) return;
      if (!F().can(h, sh.at.user, p, 4) || !F().can(h, sh.at.user, p, 1)) { err += "find: '" + shown + "': Permission denied\n"; return; }
      F().children(h, p).forEach(c => walk(c, (shown.endsWith('/') ? shown : shown + '/') + F().base(c), d + 1));
    };
    starts.forEach(s => { const p = sh.path(s); if (h.fs[p]) walk(p, s, 0); else err += "find: '" + s + "': No such file or directory\n"; });
    return { out, err };
  };

  /* ---- test / [ ---- */
  const test = (sh, a) => {
    if (a[0] === '!') return !test(sh, a.slice(1));
    const h = sh.at.host, at = x => h.fs[sh.path(x)];
    if (a.length === 0) return false;
    if (a.length === 1) return !!a[0];
    if (a.length === 2) {
      const n = at(a[1]);
      switch (a[0]) { case '-e': return !!n; case '-f': return !!n && !n.dir; case '-d': return !!n && !!n.dir; case '-s': return !!n && size(n) > 0; case '-z': return !a[1]; case '-n': return !!a[1]; case '-r': return F().can(h, sh.at.user, sh.path(a[1]), 4); case '-w': return F().can(h, sh.at.user, sh.path(a[1]), 2); case '-x': return F().can(h, sh.at.user, sh.path(a[1]), 1); default: throw new Error('test: unknown check ' + a[0]); }
    }
    const [x, op, y] = a, i = parseInt(x, 10), j = parseInt(y, 10);
    if (op === '=' || op === '==') return x === y;
    if (op === '!=') return x !== y;
    const num = { '-eq': i === j, '-ne': i !== j, '-lt': i < j, '-gt': i > j, '-le': i <= j, '-ge': i >= j };
    if (!(op in num) || a.length > 3) throw new Error('[: I do not understand this test');
    if (Number.isNaN(i) || Number.isNaN(j)) return { err: '[: ' + (Number.isNaN(i) ? x : y) + ': integer expression expected' };
    return num[op];
  };
  const verdict = v => (v && v.err ? { err: v.err, code: 2 } : { out: '', code: v ? 0 : 1 });
  C.test = (sh, a) => verdict(test(sh, a));
  C['['] = (sh, a) => (a[a.length - 1] !== ']' ? { err: "[: missing ']' (with a space before it)", code: 2 } : verdict(test(sh, a.slice(0, -1))));
  C.basename = (sh, a) => (a[0] || '').replace(/\/$/, '').split('/').pop();
  C.seq = (sh, a) => { const x = a.map(Number), from = a.length > 1 ? x[0] : 1, to = a.length > 1 ? x[1] : x[0]; return Number.isInteger(from) && Number.isInteger(to) && to - from < 5000 ? Array.from({ length: Math.max(0, to - from + 1) }, (z, i) => from + i).join('\n') : { err: 'seq: try: seq 1 10' }; };
  C.date = sh => 'Fri Mar 20 ' + String(10 + Math.floor((30 + sh.minutes) / 60)).padStart(2, '0') + ':' + String((30 + sh.minutes) % 60).padStart(2, '0') + ':00 CET 2026';
  C.env = sh => Object.keys(sh.at.env).map(k => k + '=' + sh.at.env[k]).join('\n');
  C.which = (sh, a) => { for (const d of sh.at.env.PATH.split(':')) { const p = d + '/' + a[0]; if (sh.at.host.fs[p] || (/^\/(usr\/)?bin$/.test(d) && C[a[0]])) return p; } return { code: 1 }; };
  C.strings = (sh, a) => { const p = sh.path(a[0] || ''), n = sh.at.host.fs[p]; if (!n) return { err: "strings: '" + (a[0] || '') + "': No such file" }; if (!F().can(sh.at.host, sh.at.user, p, 4)) return { err: 'strings: ' + a[0] + ': Permission denied' }; return n.strings || n.text || n.program || '/lib64/ld-linux-x86-64.so.2\nlibc.so.6'; };
  C.file = (sh, a) => { const n = sh.at.host.fs[sh.path(a[0] || '')]; return !n ? { err: 'file: cannot open ' + (a[0] || '') } : a[0] + ': ' + (n.dir ? 'directory' : n.bin || n.program ? (F().special(n) & 4 ? 'setuid ' : '') + 'ELF 64-bit LSB pie executable, x86-64' : n.packets ? 'pcap capture file' : /^#!/.test(n.text) ? 'shell script, ASCII text executable' : n.binary ? 'data' : 'ASCII text'); };

  Object.assign(CQ.labman, {
    ls: 'ls [-l] [-a] [-d] [FOLDER]\n  List files. -l adds rights, owner, group, size and date. -a also shows hidden files (names starting with a dot). -d shows a folder itself.\n\n  Rights: -rwxr-x---  = type, then three groups of three: owner, group, others.\n  r read, w write, x run (for a folder: enter). s instead of x: SUID/SGID.',
    find: 'find FOLDER [TESTS]\n  Search a folder and everything below it.\n  -name "*.txt"   by name          -type f|d     files or folders\n  -user NAME      by owner         -group NAME   by group\n  -size +10M      bigger than      -writable     you may write to it\n  -perm -4000     with the SUID bit\n  -exec CMD {} \\;   run CMD for every result ({} is the name)\n  Add 2>/dev/null to hide "Permission denied" messages.',
    chmod: 'chmod MODE FILE\n  Change rights. Numbers: r=4 w=2 x=1, added up for owner, group, others.\n  chmod 640 f  = owner read+write, group read, others nothing\n  chmod g-w f  = take write away from the group      chmod u+x f = owner may run it\n  chmod u-s f  = remove the SUID bit                 -R = a whole folder',
    chown: 'sudo chown USER:GROUP FILE\n  Change owner and group. -R for a whole folder.', chgrp: 'sudo chgrp GROUP FILE\n  Change only the group.',
    usermod: 'sudo usermod -aG GROUP USER\n  Add a user to a group. Without the a, all other groups would be lost.', gpasswd: 'sudo gpasswd -d USER GROUP\n  Remove a user from a group.',
    stat: 'stat FILE\n  Show rights as a number, owner and group.', id: 'id [USER]\n  Show a user and the groups it is in.', groups: 'groups [USER]\n  Show the groups of a user.',
    mkdir: 'mkdir [-p] FOLDER\n  Make a folder. -p also makes the folders above it.', touch: 'touch FILE\n  Make an empty file.', rm: 'rm [-r] FILE\n  Delete. There is no trash and no undo. -r for folders.', cp: 'cp [-r] SOURCE TARGET\n  Copy.', mv: 'mv SOURCE TARGET\n  Move or rename.',
    test: 'test A = B     or     [ A = B ]\n  Compare things in scripts. Spaces around every part are needed.\n  Text:     =  !=  -z (empty)  -n (not empty)\n  Numbers:  -eq -ne -lt -gt -le -ge\n  Files:    -f (file)  -d (folder)  -w (may write)', '[': 'See: man test',
    basename: 'basename PATH\n  Only the last part of a path.', seq: 'seq A B\n  Count from A to B, one number per line.', date: 'date\n  Date and time of the machine.', env: 'env\n  List the variables of your shell.', which: 'which TOOL\n  Show which file runs when you type TOOL.', strings: 'strings FILE\n  Print readable text inside a program. Good for a first look at an unknown program.', file: 'file NAME\n  Say what kind of file it is.'
  });
})(typeof window !== 'undefined' ? window : globalThis);
