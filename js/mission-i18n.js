/* CyberQuest: translated mission texts.
   data/lang/w1-fr.js (and others) call CQ.addMissionText(lang, missionIds, { 'English text': 'translation', ... }).
   When the player's language has a translation for a mission, the mission is copied and every
   display text found in the dictionary is replaced. Values the game checks (answers, codes, log lines,
   addresses, links, file names, ids) are never touched. Glossary terms can be translated too:
   keys 'term:<key>' and 'def:<key>'. */
CQ.missionText = CQ.missionText || {};
CQ.addMissionText = (lang, ids, dict) => {
  const L = CQ.missionText[lang] = CQ.missionText[lang] || { ids: [], dict: {} };
  ids.forEach(id => { if (!L.ids.includes(id)) L.ids.push(id); });
  Object.assign(L.dict, dict);
};
CQ.missionI18n = (() => {
  const SKIP = ['id', 'type', 'code', 'bin', 'kind', 'verdict', 'clues', 'lang', 'answer', 'accept', 'secret', 'account',
    'wordlist', 'texts', 'lines', 'source', 'filters', 'addr', 'url', 'attachment', 'target', 'file', 'world', 'guide', 'level', 'from:briefing',
    /* lab, code and SIEM steps: machines, programs, events and checked values */
    'hosts', 'scope', 'start', 'solve', 'answers', 'reply', 'award', 'dns', 'probe', 'trust', 'tests', 'solution', 'files', 'setup', 'hidden', 'events', 'fields', 'needParts'];
  /* clueWhy keys name a part of an email ('attachment'), their values are explanations. */
  const skip = (key, parent) => parent === 'clueWhy' || (key === 'lines' && parent === 'briefing') ? false : SKIP.includes(key) || (key === 'table') || (key === 'from' && parent === 'briefing') || (key === 'name' && parent === 'from');

  /* Every translatable text of a list of missions, in reading order, without repeats. */
  function texts(missions) {
    const out = [];
    const walk = (v, key, parent) => {
      if (skip(key, parent)) return;
      if (typeof v === 'string') { if (/[A-Za-z]/.test(v) && !out.includes(v)) out.push(v); return; }
      if (Array.isArray(v)) { v.forEach(x => walk(x, key, parent)); return; }
      if (v && typeof v === 'object') Object.keys(v).forEach(k => walk(v[k], k, key));
    };
    missions.forEach(m => walk(m, '', ''));
    return out;
  }

  const lang = () => (CQ.i18n ? CQ.i18n.lang() : 'en');
  const L = () => CQ.missionText[lang()];
  const has = id => !!(L() && L().ids.includes(id));

  /* The mission in the player's language (or the English one). */
  function mission(m) {
    if (!m || !has(m.id)) return m;
    const d = L().dict;
    const tr = (v, key, parent) => {
      if (skip(key, parent)) return v;
      if (typeof v === 'string') return d[v] !== undefined ? d[v] : v;
      if (Array.isArray(v)) return v.map(x => tr(x, key, parent));
      if (v && typeof v === 'object') { const o = {}; Object.keys(v).forEach(k => { o[k] = tr(v[k], k, key); }); return o; }
      return v;
    };
    return tr(m, '', '');
  }

  const title = m => (has(m.id) && L().dict[m.title] !== undefined ? L().dict[m.title] : m.title);

  /* A glossary entry in the player's language when there is one. */
  function term(key) {
    const t = CQ.data.terms[key];
    const d = L() && L().dict;
    if (!t || !d) return t;
    return { term: d['term:' + key] || t.term, def: d['def:' + key] || t.def };
  }

  /* A text outside the missions (guide, badge, alert), looked up by its English wording. */
  const tx = s => { const d = L() && L().dict; return d && d[s] !== undefined ? d[s] : s; };

  /* Mini-game buttons and messages: translated only when the mission on screen is, so a
     mission that is still in English does not get a mix of two languages. */
  let active = null; // language of the mission on screen, when it is translated
  const use = id => { active = has(id) ? lang() : null; return !!active; };
  const shown = () => active || 'en';
  function ui(key, vars) {
    const s = CQ.lang[shown()][key] !== undefined ? CQ.lang[shown()][key] : CQ.lang.en[key];
    return s === undefined ? key : s.replace(/\{(\w+)\}/g, (all, k) => (vars && vars[k] !== undefined ? vars[k] : all));
  }

  return { texts, mission, title, term, tx, has, use, ui, shown };
})();
