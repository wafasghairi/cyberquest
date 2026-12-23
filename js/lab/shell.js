/*
  CyberQuest lab engine: the shell. Runs command lines and scripts, handles users and logins between machines.
    const sh = CQ.labshell.create(lab);   sh.run('ls -l | grep txt') -> { out, err, clear }
  When a command asks something (ssh, su), sh.ask is set and the next line goes to sh.answer(text).
  When nano is used, sh.edit is set and the page shows an editor.
  Commands live in CQ.labcmd: name -> (sh, args, stdin) => 'text' or { out, err, code }.
  A session: { host, user (acting as), real (only inside SUID programs), cwd, home, env }.
*/
(function (root) {
  const CQ = root.CQ = root.CQ || {};
  CQ.labcmd = CQ.labcmd || {};
  const F = () => CQ.labfs;
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const STAR = '\uE000', ONE = '\uE001';
  const line = t => (t && !t.endsWith('\n') ? t + '\n' : t || '');

  function create(lab) {
    const net = CQ.labnet.create(lab);
    const sh = { net, history: [], ask: null, edit: null, sessions: [], usage: {}, minutes: 0 };
    let steps = 0, depth = 0;

    sh.enter = (host, user, more) => {
      const home = (host.users[user] || {}).home || '/';
      sh.sessions.push(Object.assign({ host, user, cwd: host.fs[home] ? home : '/', home, code: 0, args: [],
        env: Object.assign({ HOME: home, USER: user, SHELL: '/bin/bash', PATH: '/usr/local/bin:/usr/bin:/bin' }, host.env) }, more));
    };
    sh.login = sh.enter;
    sh.enter(net.hosts[lab.start.host], lab.start.user);
    Object.defineProperty(sh, 'at', { get: () => sh.sessions[sh.sessions.length - 1] });

    sh.path = p => F().normal(p, sh.at.cwd, sh.at.home);
    sh.prompt = () => {
      const s = sh.at, cwd = s.cwd === s.home ? '~' : s.cwd.startsWith(s.home + '/') && s.home !== '/' ? '~' + s.cwd.slice(s.home.length) : s.cwd;
      return s.user + '@' + s.host.hostname + ':' + cwd + (s.user === 'root' ? '#' : '$');
    };

    /* ---- Files as the current user ---- */
    sh.read = name => {
      const p = sh.path(name), h = sh.at.host, n = h.fs[p];
      if (!n) return { err: name + ': No such file or directory' };
      if (n.dir) return { err: name + ': Is a directory' };
      if (!F().can(h, sh.at.user, p, 4)) return { err: name + ': Permission denied' };
      return { text: n.text, binary: n.binary };
    };
    sh.write = (name, text, add) => {
      const p = sh.path(name), h = sh.at.host, n = h.fs[p], u = sh.at.user;
      if (p === '/dev/null') return '';
      if (n && n.dir) return name + ': Is a directory';
      if (!h.fs[F().parent(p)]) return name + ': No such file or directory';
      if (!F().can(h, u, n ? p : F().parent(p), 2)) return name + ': Permission denied';
      const up = h.fs[F().parent(p)];
      h.fs[p] = Object.assign({ owner: u, group: F().special(up) & 2 ? up.group : u, mode: '644' }, n, { text: (add && n ? n.text : '') + text, date: 'Mar 20 10:30' });
      return '';
    };

    /* ---- Words ---- */
    const value = v => {
      const s = sh.at;
      if (v === '?') return String(s.code || 0);
      if (v === '#') return String(s.args.length);
      if (v === '@') return s.args.join(' ');
      if (/^\d$/.test(v)) return v === '0' ? s.script || 'bash' : s.args[v - 1] || '';
      return own(s.env, v) ? s.env[v] : '';
    };
    function arith(text) {
      const t = text.replace(/\$?\{?([A-Za-z_]\w*|\d+)\}?/g, (m, n) => (/^\d+$/.test(n) && m[0] !== '$' ? n : String(parseInt(value(n), 10) || 0)));
      if (!/^[\d\s+\-*/%()]*$/.test(t)) throw new Error('syntax error in $(( ))');
      let i = 0;
      const c = t.replace(/\s+/g, '');
      const atom = () => { if (c[i] === '-') { i++; return -atom(); } if (c[i] === '(') { i++; const v = sum(); i++; return v; } const m = /^\d+/.exec(c.slice(i)); if (!m) throw new Error('syntax error in $(( ))'); i += m[0].length; return Number(m[0]); };
      const prod = () => { let v = atom(); while ('*/%'.includes(c[i] || ' ')) { const o = c[i++], b = atom(); if (o !== '*' && !b) throw new Error('division by 0'); v = o === '*' ? v * b : o === '/' ? Math.trunc(v / b) : v % b; } return v; };
      const sum = () => { let v = prod(); while (c[i] === '+' || c[i] === '-') v = c[i++] === '+' ? v + prod() : v - prod(); return v; };
      return c ? sum() : 0;
    }

    function glob(word) {
      const back = word.split(STAR).join('*').split(ONE).join('?');
      if (back === word) return [word];
      const parts = word.split('/'), abs = word[0] === '/';
      let found = [abs ? '/' : ''];
      parts.filter((p, i) => p || i > 0).forEach((p, i, a) => {
        const magic = p.includes(STAR) || p.includes(ONE);
        const re = new RegExp('^' + p.replace(/[.+*?^${}()|[\]\\]/g, '\\$&').split(STAR).join('.*').split(ONE).join('.') + '$');
        found = [].concat(...found.map(d => {
          if (!p) return [d];
          if (!magic) return sh.at.host.fs[sh.path(d + p)] ? [d + p + (i < a.length - 1 ? '/' : '')] : [];
          const dir = sh.path(d || '.');
          if (!sh.at.host.fs[dir] || !F().can(sh.at.host, sh.at.user, dir, 4)) return [];
          return F().children(sh.at.host, dir).map(F().base).filter(n => re.test(n) && (p[0] === '.' || n[0] !== '.')).map(n => d + n + (i < a.length - 1 ? '/' : ''));
        }));
      });
      return found.length ? found : [back];
    }

    /* One word -> a list of strings. one = true: never split or glob (for assignments and file names). */
    function expand(parts, one, errs) {
      const fields = [''];
      let some = false;
      const text = (t, q) => {
        if (q || one) { fields[fields.length - 1] += t; if (q) some = true; return; }
        const bits = t.split(/\s+/);
        bits.forEach((b, i) => { if (i > 0 && (fields[fields.length - 1] || i < bits.length - 1 || b)) fields.push(''); fields[fields.length - 1] += b; });
      };
      parts.forEach((p, i) => {
        if (p.s !== undefined) {
          let s = p.s;
          if (!p.q && i === 0 && /^~(\/|$)/.test(s)) s = sh.at.home + s.slice(1);
          if (!p.q && !one) s = s.split('*').join(STAR).split('?').join(ONE);
          fields[fields.length - 1] += s;
          if (p.q || s) some = true;
        } else if (p.a !== undefined) text(String(arith(p.a)), p.q);
        else if (p.c !== undefined) { const r = inner(p.c); errs.err += r.err; text(r.out.replace(/\n+$/, ''), p.q); }
        else if (p.v === '@' && p.q && !one) { sh.at.args.forEach((a, k) => { if (k) fields.push(''); fields[fields.length - 1] += a; }); if (sh.at.args.length) some = true; }
        else text(value(p.v), p.q);
      });
      if (one) return fields[0];
      const list = fields.filter(f => f || some);
      return some || list.some(Boolean) ? [].concat(...list.map(glob)) : [];
    }

    /* $(...) runs in a copy, so variables and cd inside do not leak out. */
    function inner(text) {
      const s = sh.at;
      sh.sessions.push(Object.assign({}, s, { env: Object.assign({}, s.env), sub: true }));
      try { return exec(CQ.labsyntax.parse(text), null); } finally { sh.sessions.pop(); }
    }

    /* ---- Running ---- */
    const none = () => ({ out: '', err: '', code: 0 });
    function count() { if (++steps > 20000) throw new Error('stopped: more than 20000 steps. Is this loop endless?'); }

    function exec(n, stdin, feed) {
      count();
      const r = none();
      // exit, break and continue jump out: what was printed before must not get lost.
      const keep = e => { if (e.exit !== undefined || e.loop) { e.out = r.out + (e.out || ''); e.err = r.err + (e.err || ''); } return e; };
      const add = x => { r.out = x.clear ? x.out : r.out + x.out; if (x.clear) r.clear = true; r.err += x.err; r.code = x.code; };
      if (n.kind === 'list') {
        for (const it of n.items) {
          if ((it.join === '&&' && r.code) || (it.join === '||' && !r.code)) continue;
          try { add(exec(it.node, stdin, feed)); } catch (e) { throw keep(e); }
          sh.at.code = r.code;
          if (sh.ask || sh.edit) break;
        }
        return r;
      }
      if (n.kind === 'pipe') {
        let data = stdin;
        n.parts.forEach(p => { let x; try { x = exec(p, data); } catch (e) { if (e.exit === undefined) throw e; x = { out: e.out || '', err: e.err || '', code: e.exit }; } data = x.out; r.err += x.err; r.code = x.code; r.clear = x.clear; });
        r.out = data;
        return r;
      }
      if (n.kind === 'run') return redirect(n, stdin, input => simple(n, input, feed));

      return redirect(n, stdin, input => {
        const src = input === null ? feed : { rest: input };
        const loop = body => { try { add(exec(body, null, src)); return true; } catch (e) { if (e.loop) { add({ out: e.out || '', err: e.err || '', code: 0 }); return e.loop !== 'break'; } throw keep(e); } };
        if (n.kind === 'if') {
          for (const [t, b] of n.tests) { const x = exec(t, null, src); r.out += x.out; r.err += x.err; if (!x.code) { try { add(exec(b, null, src)); } catch (e) { throw keep(e); } return r; } }
          r.code = 0;
          if (n.other) try { add(exec(n.other, null, src)); } catch (e) { throw keep(e); }
        } else if (n.kind === 'for') {
          const e = { err: '' }, words = [].concat(...n.words.map(w => expand(w, false, e)));
          r.err += e.err;
          for (const w of words) { sh.at.env[n.name] = w; if (!loop(n.body)) break; }
        } else {
          for (;;) { count(); const t = exec(n.test, null, src); r.out += t.out; r.err += t.err; if (!!t.code !== !!n.not) break; if (!loop(n.body)) break; }
          r.code = 0;
        }
        return r;
      });
    }

    function redirect(n, stdin, go) {
      const e = { err: '' };
      let input = stdin;
      const outs = [];
      for (const t of n.to) {
        const f = t.w ? expand(t.w, true, e) : null;
        if (t.op === '<') { const x = sh.read(f); if (x.err) return { out: '', err: 'bash: ' + x.err + '\n', code: 1 }; input = x.text; } else outs.push([t.op, f]);
      }
      // Files are opened (and emptied) before the command runs, by the shell itself: not by sudo.
      for (const [op, f] of outs) if (f) { const x = sh.write(f, '', op.includes('>>')); if (x) return { out: '', err: e.err + 'bash: ' + x + '\n', code: 1 }; }
      const r = go(input);
      r.err = e.err + r.err;
      let errTo = null, outTo = null;
      for (const [op, f] of outs) {
        if (op === '2>&1') errTo = outTo || 'out';
        else if (op[0] === '2') errTo = f; else { outTo = f; if (op === '&>') errTo = f; }
      }
      if (errTo === 'out') { r.out += r.err; r.err = ''; }
      else if (errTo) { sh.write(errTo, r.err, true); r.err = ''; }
      if (outTo) { sh.write(outTo, r.out, true); r.out = ''; }
      return r;
    }

    function simple(n, stdin, feed) {
      const e = { err: '' }, s = sh.at;
      const words = [].concat(...n.words.map(w => expand(w, false, e)));
      const vars = n.set.map(([k, w]) => [k, expand(w, true, e)]);
      if (!words.length) { vars.forEach(([k, v]) => { s.env[k] = v; }); return { out: '', err: e.err, code: 0 }; }
      const old = {};
      vars.forEach(([k, v]) => { old[k] = s.env[k]; s.env[k] = v; });
      let r;
      try { r = builtin(words, feed, stdin) || sh.call(words, stdin); }
      finally { vars.forEach(([k]) => { if (old[k] === undefined) delete s.env[k]; else s.env[k] = old[k]; }); }
      r.err = e.err + r.err;
      return r;
    }

    function builtin(w, feed, stdin) {
      const s = sh.at, ok = code => ({ out: '', err: '', code: code || 0 });
      switch (w[0]) {
        case 'export': w.slice(1).forEach(x => { const i = x.indexOf('='); if (i > 0) s.env[x.slice(0, i)] = x.slice(i + 1); }); return ok();
        case 'unset': w.slice(1).forEach(x => delete s.env[x]); return ok();
        case 'true': case ':': return ok();
        case 'false': return ok(1);
        case 'break': case 'continue': { const x = new Error(w[0] + ': only useful in a loop'); x.loop = w[0]; throw x; }
        case 'read': {
          const src = stdin !== null ? { rest: stdin } : feed, names = w.slice(1).filter(x => x[0] !== '-');
          if (!src || !src.rest) return ok(1);
          const i = src.rest.indexOf('\n'), l = i < 0 ? src.rest : src.rest.slice(0, i);
          src.rest = i < 0 ? '' : src.rest.slice(i + 1);
          const f = l.trim().split(/\s+/);
          names.forEach((x, k) => { s.env[x] = k === names.length - 1 ? f.slice(k).join(' ') : f[k] || ''; });
          return ok();
        }
        case 'exit': if (depth) { const x = new Error('exit'); x.exit = Number(w[1]) || 0; throw x; } return null;
        case 'shift': s.args.shift(); return ok();
        default: return null;
      }
    }

    /* Find and run a program: by path, then along $PATH, then the built-in tools of the lab. */
    sh.call = (w, stdin) => {
      const s = sh.at, h = s.host, name = w[0], args = w.slice(1);
      const no = (t, code) => ({ out: '', err: t + '\n', code });
      let p = null;
      if (name.includes('/')) {
        p = sh.path(name);
        const tool = /^\/(usr\/)?s?bin\/([\w.-]+)$/.exec(p);
        if (!h.fs[p]) { if (tool && own(CQ.labcmd, tool[2])) p = null; else return no('bash: ' + name + ': No such file or directory', 127); if (tool) return tidy(CQ.labcmd[tool[2]](sh, args, stdin)); }
      } else {
        for (const d of (s.env.PATH || '').split(':')) {
          const q = (d === '/' ? '' : sh.path(d || '.')) + '/' + name;
          if (h.fs[q] && !h.fs[q].dir && F().can(h, s.user, q, 1)) { p = q; break; }
          if ((d === '/usr/bin' || d === '/bin') && own(CQ.labcmd, name)) break;
        }
        if (!p) {
          if (!own(CQ.labcmd, name)) return no(name + ': command not found. Type help to see the tools in this lab.', 127);
          if (!/(^|:)\/(usr\/)?bin(:|$)/.test(s.env.PATH || '') && !['cd', 'pwd', 'echo', 'exit', 'help', 'history', 'test', '['].includes(name)) return no(name + ': command not found (your PATH does not contain /usr/bin)', 127);
          sh.usage[name] = (sh.usage[name] || 0) + 1;
          return tidy(CQ.labcmd[name](sh, args, stdin));
        }
      }
      const n = h.fs[p];
      if (n.dir) return no('bash: ' + name + ': Is a directory', 126);
      if (!F().can(h, s.user, p, 1)) return no('bash: ' + name + ': Permission denied', 126);
      const go = () => {
        if (n.bin) return tidy(CQ.labcmd[n.bin](sh, args, stdin));
        if (!n.program && !F().can(h, s.user, p, 4)) return no('bash: ' + name + ': Permission denied', 126);
        return sh.script(n.program || n.text, args, name, stdin);
      };
      // SUID: the program acts as its owner. Linux ignores this bit on scripts, so only programs count.
      if (F().special(n) & 4 && (n.bin || n.program) && n.owner !== s.user) {
        const before = [s.user, s.real];
        s.real = s.user;
        s.user = n.owner;
        try { return go(); } finally { s.user = before[0]; s.real = before[1]; }
      }
      return go();
    };
    const tidy = r => {
      const o = typeof r === 'string' ? { out: r } : r || {};
      return { out: line(o.out), err: line(o.err), clear: o.clear, code: o.code !== undefined ? o.code : o.err ? 1 : 0 };
    };

    /* Run script text in its own copy of the environment. */
    sh.script = (text, args, name, stdin) => {
      if (/^#!.*python/.test(text)) return { out: '', err: 'python scripts do not run in this lab\n', code: 1 };
      const s = sh.at, me = Object.assign({}, s, { env: Object.assign({}, s.env), args: args.slice(), script: name });
      if (depth > 20) throw new Error('stopped: scripts start each other endlessly');
      depth += 1;
      const at = sh.sessions.length;
      sh.sessions.push(me);
      try { return exec(CQ.labsyntax.parse(text), stdin === undefined ? null : stdin, stdin ? { rest: stdin } : null); }
      catch (e) { if (e.exit !== undefined) return { out: e.out || '', err: e.err || '', code: e.exit }; if (e.loop) return none(); return { out: '', err: name + ': ' + e.message + '\n', code: 2 }; }
      finally { sh.sessions.splice(at, 1); depth -= 1; }
    };

    /* Changing addresses, rules or services can cut your own SSH session, as in real life. */
    function cutOff() {
      const i = sh.sessions.findIndex((s, k) => k > 0 && s.ip && !net.reach(sh.sessions[k - 1].host, s.ip, s.port, true));
      if (i < 0) return '';
      const lost = sh.sessions[i].via;
      sh.sessions.length = i;
      return 'client_loop: send disconnect: Broken pipe\nYour change cut the connection to ' + lost + '.\n';
    }

    function go(text) {
      steps = 0;
      try { return exec(CQ.labsyntax.parse(text), null); }
      catch (e) { if (e.loop) return none(); return { out: '', err: 'bash: ' + e.message + '\n', code: 2 }; }
    }

    /* Run a command as root on any machine (used by the lab itself, not by the player). */
    sh.exec = (id, text, user) => {
      const at = sh.sessions.length;
      sh.enter(net.hosts[id], user || 'root');
      const r = go(text);
      sh.sessions.length = at;
      return r;
    };

    sh.run = text => {
      if (!text.trim()) return none();
      const r = go(text);
      sh.history.push(text.trim());
      r.err += cutOff();
      return r;
    };

    /* Reply to a question from a command (password, yes/no). */
    sh.answer = text => {
      const fn = sh.ask.fn;
      sh.ask = null;
      const r = fn(text) || {};
      return { out: line(r.out), err: line(r.err) };
    };

    /* Do a finished objective again, the way its last hint describes: files, fixes and logins come back. */
    sh.replay = o => {
      const replies = (o.reply || []).slice(), last = (o.hints || [])[o.hints.length - 1] || '';
      (last.match(/`[^`]+`/g) || []).map(c => c.slice(1, -1)).forEach(c => {
        sh.run(c);
        for (let n = 0; sh.ask && n < 8; n++) sh.answer(/yes\/no/.test(sh.ask.text) ? 'yes' : replies.shift() || '');
        sh.ask = null;
        sh.edit = null;
      });
    };

    /* Tab completion -> { line } or { options }. */
    sh.complete = text => {
      const word = /(\S*)$/.exec(text)[1], before = text.slice(0, text.length - word.length);
      let hits;
      if ((!before.trim() || /([|;&]|sudo)\s*$/.test(before)) && !word.includes('/')) hits = Object.keys(CQ.labcmd).filter(c => c.startsWith(word)).sort().map(c => c + ' ');
      else {
        const cut = word.lastIndexOf('/') + 1, dir = word.slice(0, cut), start = word.slice(cut), p = sh.path(dir || '.');
        if (!F().can(sh.at.host, sh.at.user, p, 4)) return { options: [] };
        hits = F().children(sh.at.host, p).filter(c => F().base(c).startsWith(start) && (start[0] === '.' || F().base(c)[0] !== '.')).map(c => dir + F().base(c) + (sh.at.host.fs[c].dir ? '/' : ' '));
      }
      if (hits.length === 1) return { line: before + hits[0] };
      let common = hits[0] || '';
      hits.forEach(h => { while (!h.startsWith(common)) common = common.slice(0, -1); });
      return common.length > word.length ? { line: before + common } : { options: hits.map(h => h.trim()) };
    };

    return sh;
  }

  CQ.labshell = { create };
})(typeof window !== 'undefined' ? window : globalThis);
