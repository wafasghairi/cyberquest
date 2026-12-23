/*
  CyberQuest lab engine: reads Bash text and turns it into a tree. No commands run here.
  Supported: quotes, $NAME ${NAME} $1 $# $? $@, $(command), $((1 + 2)), | ; && || > >> < 2> 2>&1 &>, comments,
  if / elif / else / fi, for / while / until ... do ... done, NAME=value.
  A word is a list of parts: { s: text } { v: name } { c: command } { a: arithmetic }, each with q (inside quotes).
*/
(function (root) {
  const CQ = root.CQ = root.CQ || {};
  const fail = t => { throw new Error(t); };

  /* Position after the bracket that closes the one before i. */
  function closing(t, i, a, b) {
    let depth = 1, q = '';
    for (; i < t.length; i++) {
      const c = t[i];
      if (c === '\\') { i++; continue; }
      if (q) { if (c === q) q = ''; continue; }
      if (c === "'" || c === '"') q = c;
      else if (c === a) depth++;
      else if (c === b && --depth === 0) return i;
    }
    return fail('syntax error: a ' + b + ' is missing');
  }

  function dollar(t, i, q, parts) {
    const rest = t.slice(i + 1);
    if (rest.startsWith('((')) { const e = closing(t, i + 3, '(', ')'); if (t[e + 1] !== ')') fail('syntax error in $(( ))'); parts.push({ a: t.slice(i + 3, e), q }); return e + 1; }
    if (rest[0] === '(') { const e = closing(t, i + 2, '(', ')'); parts.push({ c: t.slice(i + 2, e), q }); return e; }
    let m = /^\{([A-Za-z_]\w*|[0-9#?@])\}/.exec(rest) || /^([A-Za-z_]\w*|[0-9#?@])/.exec(rest);
    if (!m) { parts.push({ s: '$', q }); return i; }
    parts.push({ v: m[1], q });
    return i + m[0].length;
  }

  function tokens(t) {
    const out = [];
    let parts = null;
    const add = (s, q) => { parts = parts || []; const l = parts[parts.length - 1]; if (l && l.s !== undefined && l.q === q) l.s += s; else parts.push({ s, q }); };
    const end = () => { if (parts) out.push({ w: parts }); parts = null; };
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (c === '\\') { if (t[i + 1] === '\n') { i++; continue; } add(t[++i] || '', true); continue; }
      if (c === "'") { const e = t.indexOf("'", i + 1); if (e < 0) fail('syntax error: a quote is not closed'); add(t.slice(i + 1, e), true); i = e; continue; }
      if (c === '"') {
        add('', true);
        for (i++; t[i] !== '"'; i++) {
          if (i >= t.length) fail('syntax error: a quote is not closed');
          if (t[i] === '\\' && '$`"\\'.includes(t[i + 1])) add(t[++i], true);
          else if (t[i] === '$') { parts = parts || []; i = dollar(t, i, true, parts); }
          else add(t[i], true);
        }
        continue;
      }
      if (c === '$') { parts = parts || []; i = dollar(t, i, false, parts); continue; }
      if (c === '#' && !parts) { while (i < t.length && t[i] !== '\n') i++; i--; continue; }
      if (c === '\n') { end(); out.push({ op: ';', nl: true }); continue; }
      if (/\s/.test(c)) { end(); continue; }
      const m = !parts && /^2>&1|^2>>|^2>/.exec(t.slice(i, i + 4)) || /^(&>|&&|\|\||>>|>|<|\||;)/.exec(t.slice(i, i + 2));
      if (m) { end(); out.push({ op: m[0] }); i += m[0].length - 1; continue; }
      add(c, false);
    }
    end();
    return out;
  }

  const plain = k => (k && k.w && k.w.length === 1 && k.w[0].s !== undefined && !k.w[0].q ? k.w[0].s : null);

  function parse(text) {
    const k = tokens(text);
    let i = 0;
    const skip = () => { while (k[i] && k[i].op === ';') i++; };
    const need = word => { skip(); if (plain(k[i]) !== word) fail('syntax error: "' + word + '" is missing'); i++; };

    function redirects(node) {
      while (k[i] && ['>', '>>', '<', '2>', '2>>', '&>', '2>&1'].includes(k[i].op)) {
        const op = k[i++].op;
        if (op === '2>&1') { node.to.push({ op }); continue; }
        if (!k[i] || !k[i].w) fail('syntax error near "' + op + '": a file name is missing');
        node.to.push({ op, w: k[i++].w });
      }
    }
    function list(stops) {
      const items = [];
      let join = ';';
      skip();
      while (k[i] && !stops.includes(plain(k[i]))) {
        items.push({ join, node: pipe() });
        if (!k[i]) break;
        if (stops.includes(plain(k[i]))) break;
        if (![';', '&&', '||'].includes(k[i].op)) fail('syntax error near "' + (k[i].op || plain(k[i])) + '"');
        join = k[i++].op;
        if (join !== ';') { while (k[i] && k[i].nl) i++; if (!k[i]) fail('syntax error: a command is missing after ' + join); } else { skip(); }
      }
      return { kind: 'list', items };
    }
    function pipe() {
      const parts = [command()];
      while (k[i] && k[i].op === '|') { i++; while (k[i] && k[i].nl) i++; parts.push(command()); }
      return parts.length === 1 ? parts[0] : { kind: 'pipe', parts };
    }
    function command() {
      const first = plain(k[i]);
      let n;
      if (first === 'if') {
        i++;
        n = { kind: 'if', tests: [], other: null, to: [] };
        const c = list(['then']); need('then'); n.tests.push([c, list(['elif', 'else', 'fi'])]);
        for (;;) {
          skip();
          const w = plain(k[i]);
          if (w === 'elif') { i++; const d = list(['then']); need('then'); n.tests.push([d, list(['elif', 'else', 'fi'])]); }
          else if (w === 'else') { i++; n.other = list(['fi']); }
          else { need('fi'); break; }
        }
      } else if (first === 'while' || first === 'until') {
        i++;
        n = { kind: 'while', not: first === 'until', to: [] };
        n.test = list(['do']); need('do'); n.body = list(['done']); need('done');
      } else if (first === 'for') {
        i++;
        const name = plain(k[i++]);
        if (!/^[A-Za-z_]\w*$/.test(name || '')) fail('syntax error: write it like: for x in a b c; do ...; done');
        need('in');
        n = { kind: 'for', name, words: [], to: [] };
        while (k[i] && k[i].w) n.words.push(k[i++].w);
        need('do'); n.body = list(['done']); need('done');
      } else {
        if (['then', 'do', 'done', 'fi', 'else', 'elif'].includes(first)) fail('syntax error near "' + first + '"');
        if (['case', 'function', 'select'].includes(first)) fail('"' + first + '" is not available in this lab');
        n = { kind: 'run', set: [], words: [], to: [] };
        for (;;) {
          redirects(n);
          if (!k[i] || !k[i].w) break;
          const w = k[i].w, m = !n.words.length && w[0].s !== undefined && !w[0].q && /^([A-Za-z_]\w*)=/.exec(w[0].s);
          if (m) n.set.push([m[1], [{ s: w[0].s.slice(m[0].length), q: true }].concat(w.slice(1).map(p => Object.assign({}, p, { q: true })))]);
          else n.words.push(w);
          i++;
        }
        if (!n.words.length && !n.set.length && !n.to.length) fail('syntax error: a command is missing');
      }
      redirects(n);
      return n;
    }

    const tree = list([]);
    if (i < k.length) fail('syntax error near "' + (k[i].op || plain(k[i])) + '"');
    return tree;
  }

  CQ.labsyntax = { parse };
})(typeof window !== 'undefined' ? window : globalThis);
