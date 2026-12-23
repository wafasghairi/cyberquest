/* CyberQuest: settings dialog: sound, animations, matrix rain, theme, codename, export / import / reset */
CQ.settings = (() => {
  const $ = id => document.getElementById(id);
  const msg = text => { $('settings-msg').textContent = text; };
  const s = () => CQ.state.get().settings;

  function apply() {
    document.body.classList.toggle('no-motion', !s().motion);
    document.body.dataset.theme = s().theme;
    if (CQ.rain) CQ.rain.update();
  }

  function open() {
    $('set-sound').checked = s().sound;
    $('set-motion').checked = s().motion;
    $('set-rain').checked = s().rain;
    $('set-theme').value = s().theme;
    $('set-codename').value = CQ.state.get().codename;
    msg('');
    refreshAccount();
    $('settings-dialog').showModal();
  }

  /* The Account part of Settings: who is signed in and whether the save reached the server. */
  function refreshAccount() {
    const box = $('account-box');
    if (!box) return;
    const u = CQ.cloud.user();
    const esc = CQ.ui.esc;
    if (u) {
      const t = CQ.cloud.savedTime();
      const st = { saved: 'Saved online' + (t ? ' at ' + t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''), saving: 'Saving online…',
        error: 'The last online save failed. Your progress is safe in this browser; CyberQuest tries again at your next save.' }[CQ.cloud.status()] || '';
      box.innerHTML = '<p class="small">Signed in as <b>' + esc(u.email || 'your account') + '</b>.<br><span class="muted">' + esc(st) + '</span></p>' +
        '<div class="row"><button type="button" class="btn" id="btn-sync">Save online now</button><button type="button" class="btn" id="btn-signout">Sign out</button></div>';
      box.querySelector('#btn-sync').addEventListener('click', () => CQ.cloud.push());
      box.querySelector('#btn-signout').addEventListener('click', e => { e.target.disabled = true; e.target.textContent = 'Signing out…'; CQ.cloud.signOut(); });
      $('save-note').textContent = 'Your progress follows your account to any device. You can also keep a copy as a file.';
    } else if (CQ.cloud.configured()) {
      box.innerHTML = '<p class="small muted">Playing offline. Progress is saved in this browser only. Reload the page to sign in.</p>';
      $('save-note').textContent = 'Export your progress to keep a copy of it as a file.';
    } else {
      box.innerHTML = '<p class="small muted">Online accounts are not set up for this copy of the game. Progress is saved in this browser only. SETUP-ACCOUNTS.md explains how to turn them on.</p>';
      $('save-note').textContent = 'Export your progress to keep a copy or to move it to another device.';
    }
  }

  function exportSave() {
    const blob = new Blob([CQ.state.exportJSON()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'cyberquest-save-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    msg('Save exported. Keep the file somewhere safe.');
  }

  function importSave(file) {
    if (!file) return;
    if (file.size > 1024 * 1024) { msg('That file is too big to be a CyberQuest save.'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      if (CQ.state.importJSON(String(reader.result))) {
        apply();
        CQ.hub.show();
        msg('Save imported.');
        CQ.ui.toast('Save imported');
      } else {
        msg('That file is not a valid CyberQuest save. Nothing was changed.');
      }
    };
    reader.readAsText(file);
  }

  const toggle = (key, after) => e => { s()[key] = e.target.checked; CQ.state.save(); apply(); if (after) after(); };

  function bind() {
    $('btn-settings').addEventListener('click', open);
    $('set-sound').addEventListener('change', toggle('sound', () => { s().soundChosen = true; CQ.state.save(); CQ.audio.play('ok'); }));
    $('set-motion').addEventListener('change', toggle('motion'));
    $('set-rain').addEventListener('change', toggle('rain'));
    $('set-theme').addEventListener('change', e => { s().theme = e.target.value; CQ.state.save(); apply(); });
    $('codename-form').addEventListener('submit', e => {
      e.preventDefault();
      if (CQ.state.setCodename($('set-codename').value)) {
        CQ.ui.player();
        msg('Codename saved.');
      } else {
        msg('Use 2 to 16 letters, numbers, - or _ (no spaces).');
      }
    });
    $('btn-export').addEventListener('click', exportSave);
    $('btn-import').addEventListener('click', () => $('import-file').click());
    $('import-file').addEventListener('change', e => { importSave(e.target.files[0]); e.target.value = ''; });
    $('btn-reset').addEventListener('click', () => {
      if (!confirm('Delete all your XP, badges and mission progress? Your codename and settings stay. Export your save first if you want to keep it. This cannot be undone.')) return;
      CQ.state.reset();
      CQ.state.save();
      $('settings-dialog').close();
      CQ.hub.show();
      CQ.ui.toast('Progress reset');
    });
  }

  return { apply, bind, open, refreshAccount };
})();
