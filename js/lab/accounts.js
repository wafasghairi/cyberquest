/*
  CyberQuest lab engine: becoming another user: sudo, su, shells, SSH keys, cron and time.
  sudo:  users: { x: { sudo: true } } = everything without a password, or real rules in /etc/sudoers and /etc/sudoers.d/*:
           ops ALL=(root) NOPASSWD: /usr/bin/less /var/log/syslog
  cron:  real lines in /etc/crontab:  * * * * * root /opt/backup.sh     Time passes with: sleep 60
  keys:  private key file: text contains "KEYID name"; public key line: ssh-ed25519 AAAA... contains "KEYID-name"
*/
(function (root) {
  const CQ = root.CQ = root.CQ || {};
  const C = CQ.labcmd = CQ.labcmd || {};
  const F = () => CQ.labfs;

  /* ---- sudo ---- */
  function rules(h, user) {
    const list = (h.users[user] || {}).sudo === true ? [{ as: 'ALL', free: true, cmd: 'ALL' }] : [];
    Object.keys(h.fs).filter(p => p === '/etc/sudoers' || /^\/etc\/sudoers\.d\/[^.~]+$/.test(p)).sort().forEach(p => (h.fs[p].text || '').split('\n').forEach(l => {
      const m = /^\s*(%?[\w-]+)\s+ALL\s*=\s*\(([\w]+)(?::\w+)?\)\s*(NOPASSWD:)?\s*(.+?)\s*$/.exec(l);
      if (!m || (m[1] !== user && !(m[1][0] === '%' && ((h.users[user] || {}).groups || []).includes(m[1].slice(1))))) return;
      m[4].split(/\s*,\s*/).forEach(cmd => list.push({ as: m[2], free: !!m[3], cmd }));
    }));
    return list;
  }
  CQ.labsudo = rules;
  const fits = (rule, words) => {
    if (rule.cmd === 'ALL') return true;
    const w = rule.cmd.split(/\s+/);
    if (w[0] !== words[0]) return false;
    if (w.length === 1) return true;
    return new RegExp('^' + w.slice(1).join(' ').replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$').test(words.slice(1).join(' '));
  };

  C.sudo = (sh, args, stdin) => {
    const s = sh.at, h = s.host, me = s.user, mine = rules(h, me);
    let as = 'root', a = args.slice();
    if (a[0] === '-u') { as = a[1]; a = a.slice(2); }
    const ask = then => {
      if (me === 'root' || s.sudoOk) return then();
      let n = 0;
      const q = () => { sh.ask = { text: '[sudo] password for ' + me + ': ', secret: true, fn: pw => { if (h.users[me].password && pw === h.users[me].password) { s.sudoOk = true; return then(); } n += 1; if (n < 3) { q(); return { err: 'Sorry, try again.' }; } return { err: 'sudo: 3 incorrect password attempts' }; } }; };
      q();
      return '';
    };
    if (a[0] === '-l') {
      const show = () => 'User ' + me + ' may run the following commands on ' + h.hostname + ':\n' + mine.map(r => '    (' + r.as + ') ' + (r.free ? 'NOPASSWD: ' : '') + r.cmd).join('\n');
      if (!mine.length) return { err: 'Sorry, user ' + me + ' may not run sudo on ' + h.hostname + '.' };
      return mine.some(r => r.free) ? show() : ask(show);
    }
    if (!a.length) return { err: 'sudo: give a command, for example: sudo -l' };
    if (a[0] === '-i' || a[0] === '-s' || a[0] === 'su') a = ['/bin/bash'];
    const full = a[0].includes('/') ? a[0] : (C.which(sh, [a[0]]) || {});
    const words = [typeof full === 'string' ? full : a[0]].concat(a.slice(1)), real = w => [w[0].replace(/^\/bin\//, '/usr/bin/')].concat(w.slice(1));
    const rule = mine.find(r => (r.as === 'ALL' || r.as === as) && (fits(r, words) || fits(Object.assign({}, r, { cmd: r.cmd.replace(/^\/bin\//, '/usr/bin/') }), real(words))));
    if (me !== 'root' && !rule) return { err: mine.length ? 'Sorry, user ' + me + " is not allowed to execute '" + words.join(' ') + "' as " + as + ' on ' + h.hostname + '.' : me + ' is not in the sudoers file on ' + h.hostname + '.' };
    if (!h.users[as]) return { err: 'sudo: unknown user ' + as };
    const go = () => {
      const old = [s.user, s.real, s.env];
      s.user = as; s.real = undefined; s.env = Object.assign({}, s.env, { PATH: '/usr/local/bin:/usr/bin:/bin', USER: as, HOME: h.users[as].home, SUDO_USER: me });
      try { return sh.call(a, stdin === undefined ? null : stdin); } finally { s.user = old[0]; s.real = old[1]; s.env = old[2]; }
    };
    return me === 'root' || rule.free ? go() : ask(go);
  };

  /* ---- shells and su ---- */
  const shell = (sh, args, stdin) => {
    const s = sh.at, a = args.filter(x => x !== '-p' && x !== '-l' && x !== '-i'), keep = args.includes('-p');
    // A shell started by a SUID program gives the extra rights back, unless it is told -p.
    const user = s.real && !keep ? s.real : s.user;
    if (a[0] === '-c') { const old = s.user; s.user = user; try { return sh.script(a[1] || '', a.slice(3), a[2] || 'bash', stdin); } finally { s.user = old; } }
    if (a[0]) { const r = sh.read(a[0]); return r.err ? { err: 'bash: ' + r.err, code: 127 } : sh.script(r.text, a.slice(1), a[0], stdin); }
    if (stdin) return sh.script(stdin, [], 'bash', null);
    const home = (s.host.users[user] || {}).home || '/';
    sh.enter(s.host, user, { cwd: s.cwd, home, env: Object.assign({}, s.env, { USER: user, HOME: home }), nested: true });
    return '';
  };
  C.bash = shell;
  C.sh = shell;
  C.su = (sh, args) => {
    const a = args.filter(x => x !== '-' && x !== '-l'), to = a[0] || 'root', h = sh.at.host, u = h.users[to];
    if (!u) return { err: 'su: user ' + to + ' does not exist' };
    const go = () => { sh.enter(h, to, { nested: true }); return ''; };
    if (sh.at.user === 'root') return go();
    sh.ask = { text: 'Password: ', secret: true, fn: pw => (u.password && pw === u.password ? { out: go() } : { err: 'su: Authentication failure' }) };
    return '';
  };
  C.exit = sh => {
    if (sh.sessions.length === 1) return { err: 'This is your own machine: there is no session to leave. Use "Leave mission" to stop the lab.' };
    const s = sh.sessions.pop();
    return s.nested ? 'exit' : 'Connection to ' + s.via + ' closed.';
  };

  /* less: shows a file, then waits. !command runs a command, also as root under sudo. */
  C.less = (sh, args, stdin) => {
    const f = args.filter(x => x[0] !== '-')[0], r = f ? sh.read(f) : { text: stdin };
    if (!f && stdin === null) return { err: 'less: missing file name' };
    if (r.err) return { err: r.err };
    const s = sh.at, who = s.user, real = s.real;
    const wait = () => { sh.ask = { text: '(less: q = quit, !COMMAND = run a command) ', fn: t => {
      const x = t.trim();
      if (x === 'q' || x === '') return {};
      if (x[0] !== '!') { wait(); return { err: 'less: type q to quit' }; }
      const old = [s.user, s.real];
      s.user = who; s.real = real;
      try { const before = sh.sessions.length, o = sh.script(x.slice(1) || 'bash', [], 'sh', null); if (sh.sessions.length === before && !sh.ask) wait(); return o; } finally { s.user = old[0]; s.real = old[1]; }
    } }; };
    wait();
    return r.text;
  };

  /* Programs that exist on every Linux, but do little in the labs. */
  C.tar = (sh, args) => {
    const i = args.findIndex(a => /^-?[a-z]*f$/.test(a)), out = i >= 0 ? args[i + 1] : null;
    if (!out) return { err: 'tar: try: tar -czf archive.tgz FOLDER' };
    if (/x|t/.test(args[i])) return { err: 'tar: unpacking is not available in this lab' };
    const e = sh.write(out, '(archive of ' + args.slice(i + 2).join(' ') + ')\n');
    return e ? { err: 'tar: ' + e } : '';
  };
  C.passwd = sh => {
    const h = sh.at.host, u = sh.at.real || sh.at.user;
    sh.ask = { text: 'New password for ' + u + ': ', secret: true, fn: p => { if (p.length < 8) return { err: 'passwd: too short (at least 8 characters). Password unchanged.' }; h.users[u].password = p; return { out: 'passwd: password updated successfully' }; } };
    return '';
  };
  ['mount', 'umount', 'chsh', 'newgrp'].forEach(n => { C[n] = () => ({ err: n + ': not needed in this lab' }); CQ.labman[n] = n + '\n  A normal system program. Not needed in the labs.'; });

  /* ---- time and cron ---- */
  C.sleep = (sh, a) => {
    const sec = Number(a[0]);
    if (!(sec > 0) || sec > 3600) return { err: 'sleep: give seconds, at most 3600. Example: sleep 60' };
    const from = Math.floor(sh.seconds || 0);
    sh.seconds = from + sec;
    const n = Math.floor(sh.seconds / 60) - Math.floor(from / 60);
    for (let i = 0; i < n; i++) { sh.minutes += 1; sh.net.all.forEach(h => cron(sh, h)); }
    return '';
  };
  function cron(sh, h) {
    const t = h.fs['/etc/crontab'], m = (30 + sh.minutes) % 60;
    if (!t || !h.up) return;
    t.text.split('\n').forEach(l => {
      const x = /^(\S+)\s+\S+\s+\S+\s+\S+\s+\S+\s+(\w[\w-]*)\s+(.+)$/.exec(l);
      if (!x || !h.users[x[2]]) return;
      if (!(x[1] === '*' || (/^\*\/\d+$/.test(x[1]) && m % Number(x[1].slice(2)) === 0) || Number(x[1]) === m)) return;
      sh.exec(h.id, x[3], x[2]);
      sh.ask = null;
    });
  }

  C.ps = (sh, args) => {
    const h = sh.at.host;
    return 'USER       PID COMMAND\nroot         1 /sbin/init\n' + (h.fs['/etc/crontab'] ? 'root       412 /usr/sbin/cron -f\n' : '') + h.services.filter(s => s.on).map((s, i) => (s.user || 'root').padEnd(10) + ' ' + String(500 + i * 37) + ' ' + (s.cmd || s.unit || s.name)).join('\n') + (h.ps ? '\n' + h.ps.join('\n') : '') + '\n' + sh.at.user.padEnd(10) + ' 2210 -bash';
  };

  /* ---- SSH keys ---- */
  const keyId = t => (/KEYID[- ]([\w-]+)/.exec(t || '') || [])[1];
  CQ.labkeys = {
    /* Does this private key open the account? */
    opens(host, user, priv) {
      const home = (host.users[user] || {}).home, f = home && host.fs[home + '/.ssh/authorized_keys'], id = keyId(priv);
      return !!(f && id && f.text.split('\n').some(l => !/^\s*#/.test(l) && keyId(l) === id));
    },
    /* A setting from sshd_config, as the running service knows it. */
    setting(host, name, normal) {
      const m = new RegExp('^\\s*' + name + '\\s+(\\S+)', 'im').exec(host.live['/etc/ssh/sshd_config'] || '');
      return m ? m[1].toLowerCase() : normal;
    }
  };
  C['ssh-keygen'] = sh => {
    const s = sh.at, d = s.home + '/.ssh', h = s.host, id = s.user + '-' + CQ.sha256(h.id + s.user + Object.keys(h.fs).length).slice(0, 8);
    if (h.fs[d + '/id_ed25519']) return { err: d + '/id_ed25519 already exists. It is not overwritten.' };
    if (!h.fs[d]) h.fs[d] = { dir: true, text: '', owner: s.user, group: s.user, mode: '700', date: 'Mar 20 10:30' };
    const e = sh.write(d + '/id_ed25519', '-----BEGIN OPENSSH PRIVATE KEY-----\nKEYID ' + id + '\n(simulated key, useless outside this lab)\n-----END OPENSSH PRIVATE KEY-----\n');
    if (e) return { err: e };
    h.fs[d + '/id_ed25519'].mode = '600';
    sh.write(d + '/id_ed25519.pub', 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5KEYID-' + id + ' ' + s.user + '@' + h.hostname + '\n');
    return 'Generating public/private ed25519 key pair.\nYour identification has been saved in ' + d + '/id_ed25519\nYour public key has been saved in ' + d + '/id_ed25519.pub';
  };
  C['ssh-copy-id'] = (sh, a) => {
    const m = /^([^@]+)@(.+)$/.exec(a.filter(x => x[0] !== '-').pop() || ''), pub = sh.at.host.fs[sh.at.home + '/.ssh/id_ed25519.pub'];
    if (!m) return { err: 'ssh-copy-id: try: ssh-copy-id user@10.20.0.30' };
    if (!pub) return { err: 'ssh-copy-id: no key found. Make one first: ssh-keygen' };
    const d = CQ.labdial(sh, m[2], 22);
    if (d.err) return d.err === 'scope' ? CQ.labguard(d.ip) : { err: 'ssh-copy-id: cannot reach ' + m[2] };
    const u = d.h.users[m[1]];
    sh.ask = { text: m[1] + '@' + m[2] + "'s password: ", secret: true, fn: pw => {
      if (!u || !u.password || u.password !== pw || CQ.labkeys.setting(d.h, 'PasswordAuthentication', 'yes') === 'no') return { err: 'Permission denied.' };
      const dir = u.home + '/.ssh', f = dir + '/authorized_keys';
      if (!d.h.fs[dir]) d.h.fs[dir] = { dir: true, text: '', owner: m[1], group: m[1], mode: '700', date: 'Mar 20 10:30' };
      d.h.fs[f] = Object.assign({ owner: m[1], group: m[1], mode: '600', text: '' }, d.h.fs[f], { date: 'Mar 20 10:30' });
      if (!d.h.fs[f].text.includes(pub.text.trim())) d.h.fs[f].text += pub.text;
      return { out: 'Number of key(s) added: 1\nNow try: ssh ' + m[1] + '@' + m[2] };
    } };
    return '';
  };

  Object.assign(CQ.labman, {
    sudo: 'sudo COMMAND        run one command as root, the administrator\nsudo -u USER CMD     run it as another user\nsudo -l              list what you may run with sudo\n  Rules are in /etc/sudoers and in the files of /etc/sudoers.d.\n  Careful: in "sudo A > file" only A runs as root. Your own user still writes the file. Use: A | sudo tee file',
    bash: 'bash              start a new shell (leave it with exit)\nbash FILE [ARGS]   run a script\nbash -c "CMD"      run one line\nbash -p            keep the extra rights of a SUID program', sh: 'See: man bash',
    su: 'su USER\n  Become another user. You need the password of that user.', exit: 'exit\n  Close this shell or SSH session.',
    less: 'less FILE\n  Read a long file page by page. q quits. !COMMAND runs a command from inside less.',
    sleep: 'sleep SECONDS\n  Wait. In this lab the waiting time passes at once, and timed jobs run. Example: sleep 60',
    tar: 'tar -czf ARCHIVE.tgz FOLDER\n  Pack a folder into one file.', passwd: 'passwd\n  Change your own password.',
    ps: 'ps aux\n  List running programs and who runs them.',
    'ssh-keygen': 'ssh-keygen -t ed25519\n  Make a pair of keys in ~/.ssh: id_ed25519 (private, never give it away) and id_ed25519.pub (public).',
    'ssh-copy-id': 'ssh-copy-id USER@MACHINE\n  Put your public key on another machine, so that you can log in without a password.'
  });
})(typeof window !== 'undefined' ? window : globalThis);
