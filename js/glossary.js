/* CyberQuest: glossary terms inside text, "new term" boxes and the term dialog */
CQ.glossary = (() => {
  const TERM = /\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g;

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* Text -> safe HTML: [[key|text]] becomes a clickable term, `text` becomes a command in terminal style. */
  function render(text) {
    return esc(text).replace(/`([^`]+)`/g, '<code class="cmd-code">$1</code>').replace(TERM, (all, key, shown) => {
      const t = CQ.data.terms[key];
      if (!t) return shown || esc(key);
      return '<button type="button" class="term-link" data-term="' + key + '">' + (shown || esc(key)) + '</button>';
    });
  }

  function keysIn(texts) {
    const keys = [];
    [].concat(texts).forEach(text => {
      String(text).replace(TERM, (all, key) => { if (CQ.data.terms[key] && !keys.includes(key)) keys.push(key); return all; });
    });
    return keys;
  }

  /* A box explaining terms the player has never seen. Marks them as seen. */
  function newTermsBox(texts) {
    const seen = CQ.state.get().seenTerms;
    const fresh = keysIn(texts).filter(k => !seen.includes(k));
    if (!fresh.length) return '';
    fresh.forEach(k => seen.push(k));
    CQ.state.save();
    return '<div class="newterms"><span class="label">' + esc(CQ.i18n.t(fresh.length > 1 ? 'hub.newTerms' : 'hub.newTerm')) + '</span><dl>' +
      fresh.map(k => '<dt dir="auto">' + esc(CQ.missionI18n.term(k).term) + '</dt><dd dir="auto">' + esc(CQ.missionI18n.term(k).def) + '</dd>').join('') +
      '</dl></div>';
  }

  /* A paragraph of text followed by its new-term box. */
  function block(text, tag) {
    const t = tag || 'p';
    return '<' + t + '>' + render(text) + '</' + t + '>' + newTermsBox(text);
  }

  function open(key) {
    const t = CQ.missionI18n.term(key);
    if (!t) return;
    document.getElementById('term-title').textContent = t.term;
    document.getElementById('term-title').dir = document.getElementById('term-def').dir = 'auto';
    document.getElementById('term-def').textContent = t.def;
    document.getElementById('term-dialog').showModal();
  }

  /* One listener for every term button on the page. */
  document.addEventListener('click', e => {
    const btn = e.target.closest('.term-link');
    if (btn) open(btn.dataset.term);
  });

  return { esc, render, keysIn, newTermsBox, block, open };
})();
