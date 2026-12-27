/* CyberQuest: the save file (localStorage), export and import */
CQ.state = (() => {
  const KEY = 'cyberquest.save.v1';
  const THEMES = ['green', 'cyan', 'violet'];
  const AVATARS = ['operator', 'ghost', 'droid', 'owl'];
  const CODENAME = /^[A-Za-z0-9_-]{2,16}$/;

  const fresh = () => ({
    version: 1,
    savedAt: 0,            // time of the last save (ms), used to pick the newer copy when syncing online
    codename: '',          // chosen at the first boot
    xp: 0,
    missions: {},          // id -> { best: 0-100, bestXp, plays, hintsUsed }
    badges: [],            // badge ids
    bosses: {},            // 'w1' -> true when that world's boss is passed
    seenTerms: [],         // glossary keys already explained
    setup: [],             // Real Lab guide steps ticked off
    resume: null,          // an unfinished mission: { id, i, scores, hints, lab: { at, scores } }
    // soundChosen: true once the player has switched sound on or off themselves
    settings: { sound: false, soundChosen: false, motion: true, rain: false, theme: 'green', avatar: 'operator' }
  });

  let s = fresh();

  const num = v => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  const strList = v => (Array.isArray(v) ? v.filter(x => typeof x === 'string').slice(0, 500) : []);

  const marks = v => (Array.isArray(v) ? v.filter(x => Number.isFinite(x) && x >= 0 && x <= 1).slice(0, 50) : []);
  function resume(r) {
    if (!r || typeof r !== 'object' || typeof r.id !== 'string') return null;
    const scores = marks(r.scores), lab = r.lab && typeof r.lab === 'object' ? marks(r.lab.scores) : [];
    return { id: r.id, i: scores.length, scores, hints: num(r.hints), lab: lab.length ? { at: lab.length, scores: lab } : null };
  }

  /* Only copy fields we know, with the right types, so a broken or edited save cannot break the game. */
  function clean(o) {
    if (!o || typeof o !== 'object' || o.version !== 1) return null;
    const f = fresh();
    f.codename = typeof o.codename === 'string' && CODENAME.test(o.codename) ? o.codename : '';
    f.xp = num(o.xp);
    f.savedAt = num(o.savedAt);
    if (o.missions && typeof o.missions === 'object') {
      Object.keys(o.missions).slice(0, 500).forEach(id => {
        const m = o.missions[id];
        if (m && typeof m === 'object') {
          f.missions[id] = { best: Math.min(100, num(m.best)), bestXp: num(m.bestXp), plays: num(m.plays), hintsUsed: num(m.hintsUsed) };
        }
      });
    }
    f.badges = strList(o.badges);
    f.seenTerms = strList(o.seenTerms);
    f.setup = strList(o.setup);
    f.resume = resume(o.resume);
    if (o.bosses && typeof o.bosses === 'object') {
      Object.keys(o.bosses).forEach(k => { if (o.bosses[k] === true) f.bosses[k] = true; });
    }
    if (o.settings && typeof o.settings === 'object') {
      // Sound stays off until the player has turned it on themselves (older saves had it on by default).
      f.settings.soundChosen = o.settings.soundChosen === true;
      f.settings.sound = f.settings.soundChosen && o.settings.sound === true;
      f.settings.motion = o.settings.motion !== false;
      f.settings.rain = o.settings.rain !== false;
      f.settings.theme = THEMES.includes(o.settings.theme) ? o.settings.theme : 'green';
      f.settings.avatar = AVATARS.includes(o.settings.avatar) ? o.settings.avatar : 'operator';
    }
    return f;
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      const parsed = raw ? clean(JSON.parse(raw)) : null;
      if (parsed) s = parsed;
    } catch (e) {
      console.warn('CyberQuest: the save could not be read, starting fresh.', e);
    }
    return s;
  }

  /* Saves in this browser, and online too when the player is signed in (CQ.cloud). */
  function save() {
    s.savedAt = Date.now();
    if (CQ.cloud) CQ.cloud.queue();
    try { localStorage.setItem(KEY, JSON.stringify(s)); return true; }
    catch (e) { console.warn('CyberQuest: saving failed (private mode or storage full?).', e); return false; }
  }

  function exportJSON() {
    return JSON.stringify(Object.assign({ exported: new Date().toISOString(), game: 'CyberQuest' }, s), null, 2);
  }

  /* Returns true if the text was a valid CyberQuest save. */
  function importJSON(text) {
    let parsed;
    try { parsed = clean(JSON.parse(text)); } catch (e) { parsed = null; }
    if (!parsed) return false;
    if (!parsed.codename) parsed.codename = s.codename;
    s = parsed;
    save();
    return true;
  }

  /* Wipes progress but keeps the codename, settings and Real Lab ticks (what you installed stays installed). */
  function reset() {
    const keep = { codename: s.codename, settings: s.settings, setup: s.setup };
    s = Object.assign(fresh(), keep);
    save();
  }

  /* Returns true if the codename was valid and saved. */
  function setCodename(name) {
    const n = String(name || '').trim();
    if (!CODENAME.test(n)) return false;
    s.codename = n;
    save();
    return true;
  }

  /* Replace the whole save (used when an online save is loaded). Returns false if it was not valid. */
  function replace(obj) {
    const c = clean(obj);
    if (!c) return false;
    s = c;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* storage full: the online copy still exists */ }
    return true;
  }

  /* Start from nothing (used when a different player signs in on this browser). */
  function wipe() {
    s = fresh();
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
  }

  return { load, save, get: () => s, exportJSON, importJSON, reset, setCodename, replace, wipe, clean, THEMES, AVATARS };
})();
