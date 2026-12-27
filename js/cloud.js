/* CyberQuest: online accounts and cloud save with Supabase (free plan).
   - Sign in / create account / forgot password, shown in the start-up screen.
   - The save is one row per player in the table "saves" (see SETUP-ACCOUNTS.md), protected by Row Level Security.
   - Every save also stays in this browser, so the game keeps working if the internet drops for a moment.
   Without a url and key in js/cloud-config.js the game runs as before: progress stays in this browser. */
CQ.cloud = (() => {
  const SDK = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.min.js';
  const OWNER = 'cyberquest.owner';     // which account the save in this browser belongs to
  const TABLE = 'saves';
  const cfg = CQ.cloudConfig || {};
  const t = (k, v) => CQ.i18n.t(k, v);

  let sb = null;          // Supabase client
  let user = null;        // signed-in user { id, email }
  let offline = false;    // the player chose "play offline this time"
  let recovering = false; // opened from a password-reset email
  let timer = null;
  let pushing = null;
  let again = false;
  let status = 'local';   // local | saved | saving | error | offline
  let savedTime = null;

  const $ = id => document.getElementById(id);
  const configured = () => /^https:\/\/\S+$/.test(String(cfg.url || '').trim()) && String(cfg.key || '').trim().length > 20;
  const web = () => location.protocol === 'http:' || location.protocol === 'https:';
  const here = () => (web() ? location.origin + location.pathname : undefined);

  /* True when start-up has to talk to the account service: someone signed in before, or came back from
     an email or Google / GitHub link. Everybody else sees the site straight away. */
  function needsGate() {
    if (!configured()) return false;
    let stored = null;
    try { stored = localStorage.getItem('cyberquest.auth'); } catch (e) { /* storage blocked */ }
    return !!stored || /access_token|code=|type=recovery|error_description/.test(location.hash + location.search);
  }

  /* ---------- status shown in the top bar and in Settings ---------- */
  function setStatus(s) {
    status = s;
    if (s === 'saved') savedTime = new Date();
    const box = $('sync');
    if (!box) return;
    box.hidden = !user;
    box.className = 'sync is-' + s;
    const label = { saved: t('sync.saved'), saving: t('sync.saving'), error: t('sync.error'), offline: t('sync.offline') }[s] || '';
    $('sync-text').textContent = label;
    box.title = s === 'error' ? t('sync.errorTip') : s === 'offline' ? t('sync.offlineTip') : label;
    if (CQ.settings && CQ.settings.refreshAccount) CQ.settings.refreshAccount();
  }

  /* ---------- loading the Supabase library from the CDN ---------- */
  function loadSdk() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    return new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = SDK;
      s.onload = () => (window.supabase && window.supabase.createClient ? ok() : fail(new Error('sdk')));
      s.onerror = () => { s.remove(); fail(new Error('sdk')); };
      document.head.appendChild(s);
    });
  }

  function client() {
    if (sb) return sb;
    recovering = recovering || /type=recovery/.test(location.hash);
    sb = window.supabase.createClient(cfg.url.trim(), cfg.key.trim(), {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'cyberquest.auth' }
    });
    sb.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') recovering = true;
      if (event === 'SIGNED_OUT') user = null;
      else if (session && session.user) user = { id: session.user.id, email: session.user.email };
    });
    return sb;
  }

  /* ---------- reading and writing the online save ---------- */
  async function pull() {
    const res = await sb.from(TABLE).select('data').eq('user_id', user.id).maybeSingle();
    if (res.error) throw res.error;
    const remote = res.data && res.data.data ? CQ.state.clean(res.data.data) : null;
    const owner = localStorage.getItem(OWNER);
    const local = CQ.state.get();

    if (owner === user.id) {
      // Same player as last time: keep whichever copy is newer.
      if (remote && remote.savedAt > local.savedAt) CQ.state.replace(remote);
      else if (!remote || local.savedAt > remote.savedAt) await push();
    } else if (remote) {
      CQ.state.replace(remote);                     // a different player used this browser before
    } else if (!owner && (local.codename || local.xp || local.resume || Object.keys(local.missions).length)) {
      await push();                                 // first sign-in: progress made before accounts joins this account
    } else {
      CQ.state.wipe();                              // new account on a browser that held someone else's save
    }
    try { localStorage.setItem(OWNER, user.id); } catch (e) { /* ignore */ }
    if (CQ.settings) CQ.settings.apply();
    setStatus('saved');
  }

  async function push() {
    if (!user || offline || !sb) return;
    if (pushing) { again = true; return pushing; }
    clearTimeout(timer);
    setStatus('saving');
    pushing = (async () => {
      const res = await sb.from(TABLE).upsert({ user_id: user.id, data: CQ.state.get(), updated_at: new Date().toISOString() });
      if (res.error) throw res.error;
    })().then(() => setStatus('saved'), e => { console.warn('CyberQuest: online save failed.', e); setStatus('error'); })
      .finally(() => { pushing = null; if (again) { again = false; queue(); } });
    return pushing;
  }

  /* Called by CQ.state.save(): wait a moment so many quick saves become one upload. */
  function queue() {
    if (!user || offline) return;
    clearTimeout(timer);
    timer = setTimeout(push, 1500);
  }

  // Upload right away when the player leaves the tab or closes the page.
  document.addEventListener('visibilitychange', () => { if (document.hidden && timer) push(); });

  /* ---------- the login panel in the start-up screen ---------- */
  let mode = 'in';
  function msg(text, good) {
    const m = $('auth-msg');
    m.textContent = text || '';
    m.classList.toggle('good', !!good);
  }
  function busy(on) {
    document.querySelectorAll('#auth button, #auth input').forEach(el => { el.disabled = on; });
  }
  function setMode(m) {
    mode = m;
    $('auth-tab-in').setAttribute('aria-selected', String(m === 'in'));
    $('auth-tab-up').setAttribute('aria-selected', String(m === 'up'));
    $('auth-submit').textContent = t(m === 'in' ? 'auth.signIn' : 'auth.create');
    $('auth-pass').autocomplete = m === 'in' ? 'current-password' : 'new-password';
    $('auth-pass-help').textContent = m === 'up' ? t('auth.min8') : '';
    $('auth-forgot').hidden = m !== 'in';
    msg('');
  }
  // Language changed on the login screen: relabel the submit button without clearing anything.
  CQ.i18n.onChange(() => {
    if ($('auth-submit')) $('auth-submit').textContent = t(mode === 'in' ? 'auth.signIn' : 'auth.create');
    if ($('auth-pass-help')) $('auth-pass-help').textContent = mode === 'up' ? t('auth.min8') : '';
    if (user || offline) setStatus(status);
  });
  function show(part) {
    $('auth').hidden = false;
    $('auth-form').hidden = part !== 'form';
    $('auth-newpass').hidden = part !== 'newpass';
    $('auth-down').hidden = part !== 'down';
    document.querySelector('#auth .auth-tabs').hidden = part !== 'form';
    const first = part === 'form' ? $('auth-email') : part === 'newpass' ? $('auth-pass2') : $('auth-retry');
    setTimeout(() => first.focus(), 30);
  }
  const plain = e => {
    const x = String((e && e.message) || e || '');
    if (/fetch|network/i.test(x)) return t('auth.net');
    if (/relation|does not exist|schema cache/i.test(x)) return t('auth.table');
    return x || t('auth.generic');
  };

  /* Resolves once the player is signed in, chose to play offline, or accounts are not set up. */
  function gate() {
    if (!configured()) return Promise.resolve('local');
    return new Promise(done => {
      const finish = async how => {
        try {
          if (how === 'signed-in') { msg(t('auth.loading'), true); await pull(); }
        } catch (e) {
          busy(false);
          msg(plain(e));
          show('down');
          return;
        }
        msg('');
        $('auth').hidden = true;
        $('menu-signout').hidden = !user;
        if (how === 'offline') setStatus('offline');
        done(how);
      };

      async function start() {
        busy(true);
        msg(t('auth.connecting'), true);
        try {
          await loadSdk();
          client();
          const { data, error } = await sb.auth.getSession();
          if (error) throw error;
          busy(false);
          msg('');
          user = data.session ? { id: data.session.user.id, email: data.session.user.email } : null;
          if (user && /access_token|code=/.test(location.hash + location.search)) history.replaceState(null, '', location.pathname);
          if (recovering && user) {
            history.replaceState(null, '', location.pathname + location.search);
            $('auth-reset-email').textContent = user.email;
            show('newpass');
          } else if (user) {
            await finish('signed-in');
          } else {
            setMode('in');
            show('form');
            await socialButtons();
            const err = /error_description=([^&]+)/.exec(location.hash + '&' + location.search);
            if (err) {
              msg(t('auth.notCompleted', { why: decodeURIComponent(err[1].replace(/\+/g, ' ')) }));
              history.replaceState(null, '', location.pathname);
            }
          }
        } catch (e) {
          busy(false);
          msg(plain(e));
          show('down');
        }
      }

      /* Show "Continue with Google / GitHub" only for providers switched on in Supabase (and only on the website:
         the sign-in page has to send the player back to a web address, not to a file on a computer). */
      async function socialButtons() {
        const box = $('auth-social');
        if (!web()) { box.hidden = true; return; }
        try {
          const r = await fetch(cfg.url.trim() + '/auth/v1/settings', { headers: { apikey: cfg.key.trim() } });
          const ext = (await r.json()).external || {};
          let any = false;
          box.querySelectorAll('[data-provider]').forEach(b => {
            b.hidden = ext[b.dataset.provider] !== true;
            if (!b.hidden) any = true;
            b.onclick = async () => {
              busy(true);
              msg(t('auth.opening', { name: b.dataset.provider === 'github' ? 'GitHub' : 'Google' }), true);
              const { error } = await sb.auth.signInWithOAuth({ provider: b.dataset.provider, options: { redirectTo: here() } });
              if (error) { busy(false); msg(plain(error)); }
            };
          });
          box.hidden = !any;
        } catch (e) { box.hidden = true; }
      }

      $('auth-tab-in').onclick = () => setMode('in');
      $('auth-tab-up').onclick = () => setMode('up');
      $('auth-retry').onclick = () => { $('auth-down').hidden = true; if (sb && user) finish('signed-in'); else start(); };
      $('auth-offline').onclick = () => { offline = true; finish('offline'); };
      $('auth-close').onclick = () => { $('auth').hidden = true; msg(''); done('guest'); };

      $('auth-form').onsubmit = async e => {
        e.preventDefault();
        const email = $('auth-email').value.trim();
        const pass = $('auth-pass').value;
        if (!/^\S+@\S+\.\S+$/.test(email)) { msg(t('auth.badEmail')); $('auth-email').focus(); return; }
        if (pass.length < 8) { msg(t('auth.short')); $('auth-pass').focus(); return; }
        busy(true);
        msg(t(mode === 'in' ? 'auth.signingIn' : 'auth.creating'), true);
        try {
          if (mode === 'in') {
            const { data, error } = await sb.auth.signInWithPassword({ email, password: pass });
            if (error) throw error;
            user = { id: data.user.id, email: data.user.email };
            $('auth-pass').value = '';
            busy(false);
            await finish('signed-in');
          } else {
            const { data, error } = await sb.auth.signUp({ email, password: pass, options: here() ? { emailRedirectTo: here() } : {} });
            if (error) throw error;
            busy(false);
            $('auth-pass').value = '';
            if (data.session) {
              user = { id: data.user.id, email: data.user.email };
              await finish('signed-in');
            } else {
              setMode('in');
              msg(t('auth.created', { email }), true);
            }
          }
        } catch (err) {
          busy(false);
          msg(/invalid login/i.test(String(err.message)) ? t('auth.wrong') : /not confirmed/i.test(String(err.message))
            ? t('auth.confirmFirst') : plain(err));
        }
      };

      $('auth-forgot').onclick = async () => {
        const email = $('auth-email').value.trim();
        if (!/^\S+@\S+\.\S+$/.test(email)) { msg(t('auth.forgotFirst')); $('auth-email').focus(); return; }
        if (!web()) { msg(t('auth.webOnly')); return; }
        busy(true);
        try {
          const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: here() });
          if (error) throw error;
          msg(t('auth.resetSent', { email }), true);
        } catch (err) { msg(plain(err)); }
        busy(false);
      };

      $('auth-newpass').onsubmit = async e => {
        e.preventDefault();
        const pass = $('auth-pass2').value;
        if (pass.length < 8) { msg(t('auth.short')); return; }
        busy(true);
        try {
          const { error } = await sb.auth.updateUser({ password: pass });
          if (error) throw error;
          recovering = false;
          $('auth-pass2').value = '';
          busy(false);
          CQ.ui && CQ.ui.toast && setTimeout(() => CQ.ui.toast(t('auth.passSaved')), 1500);
          await finish('signed-in');
        } catch (err) { busy(false); msg(plain(err)); }
      };

      start();
    });
  }

  async function signOut() {
    if (!sb) return;
    clearTimeout(timer);
    if (user && !offline) await push();
    await sb.auth.signOut();
    user = null;
    CQ.state.wipe();
    try { localStorage.removeItem(OWNER); } catch (e) { /* ignore */ }
    location.reload();
  }

  return {
    gate, needsGate, queue, push, signOut, configured,
    user: () => user,
    status: () => status,
    savedTime: () => savedTime,
    offline: () => offline
  };
})();
