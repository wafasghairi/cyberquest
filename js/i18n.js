/* CyberQuest: interface languages (English, French, Arabic, Tunisian).
   Texts live in data/lang/*.js. Menus, buttons, messages and missions are translated;
   commands, code, terminal output and simulated data stay in English.
   t('key', { name: 'x' }) returns the text for the current language, or the English one if missing. */
CQ.i18n = (() => {
  const KEY = 'cyberquest.lang';
  const LANGS = ['en', 'ar', 'fr', 'tn'];
  const RTL = ['ar', 'tn'];
  let lang = 'en';
  const listeners = [];

  try {
    const saved = localStorage.getItem(KEY);
    if (LANGS.includes(saved)) lang = saved;
    else {
      const nav = String((navigator.languages && navigator.languages[0]) || navigator.language || '').toLowerCase();
      if (nav.startsWith('fr')) lang = 'fr';
      else if (nav.startsWith('ar')) lang = nav === 'ar-tn' ? 'tn' : 'ar';
    }
  } catch (e) { /* storage blocked: stay in English */ }

  const dict = l => (CQ.lang && CQ.lang[l]) || {};

  function t(key, vars) {
    let s = dict(lang)[key];
    if (s === undefined) s = dict('en')[key];
    if (s === undefined) return key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (all, k) => (vars[k] !== undefined ? vars[k] : all));
    return s;
  }
  /* A translation if there is one, otherwise the given English text (world names, ranks, levels). */
  const maybe = (key, fallback) => {
    const s = dict(lang)[key] !== undefined ? dict(lang)[key] : dict('en')[key];
    return s === undefined ? fallback : s;
  };

  const isRtl = () => RTL.includes(lang);

  /* Fill every element marked with data-i18n (text), data-i18n-html, data-i18n-aria and data-i18n-title. */
  function apply(root) {
    const r = root || document;
    r.querySelectorAll('[data-i18n]').forEach(el => {
      const ico = el.querySelector(':scope > .ico, :scope > svg');
      el.textContent = t(el.dataset.i18n);
      if (ico) el.prepend(ico);
    });
    r.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
    r.querySelectorAll('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
    r.querySelectorAll('[data-i18n-title]').forEach(el => el.setAttribute('title', t(el.dataset.i18nTitle)));
    if (!root) {
      document.documentElement.lang = lang === 'tn' ? 'ar-TN' : lang;
      document.documentElement.dir = isRtl() ? 'rtl' : 'ltr';
      document.querySelectorAll('select[data-lang-pick]').forEach(s => { s.value = lang; });
    }
  }

  function set(l) {
    if (!LANGS.includes(l) || l === lang) return;
    lang = l;
    try { localStorage.setItem(KEY, l); } catch (e) { /* ignore */ }
    apply();
    listeners.forEach(fn => { try { fn(l); } catch (e) { console.warn(e); } });
  }

  const onChange = fn => listeners.push(fn);

  /* Every <select data-lang-pick> switches the language. */
  function bind() {
    document.querySelectorAll('select[data-lang-pick]').forEach(s => {
      s.innerHTML = LANGS.map(l => '<option value="' + l + '">' + (dict(l)['lang.name'] || l) + '</option>').join('');
      s.value = lang;
      s.addEventListener('change', () => set(s.value));
    });
    apply();
  }

  return { t, maybe, apply, set, bind, onChange, isRtl, lang: () => lang, LANGS };
})();
