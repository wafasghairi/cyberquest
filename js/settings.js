/* CyberQuest: settings dialog: sound, animations, matrix rain, theme, codename, export / import / reset */
CQ.settings = (() => {
  const $ = id => document.getElementById(id);
  const msg = text => { $('settings-msg').textContent = text; };
  const s = () => CQ.state.get().settings;
  const t = (k, v) => CQ.i18n.t(k, v);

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
    $('set-panels').checked = CQ.desk.panelsOpen();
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
      const when = CQ.cloud.savedTime();
      const st = { saved: when ? t('set.savedAt', { time: when.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }) : t('set.savedOnline'), saving: t('set.savingOnline'),
        error: t('set.saveFailed') }[CQ.cloud.status()] || '';
      box.innerHTML = '<p class="small">' + t('set.signedAs', { who: esc(u.email || t('s.yourAccount')) }) + '<br><span class="muted">' + esc(st) + '</span></p>' +
        '<div class="row"><button type="button" class="btn" id="btn-sync">' + esc(t('set.syncNow')) + '</button><button type="button" class="btn" id="btn-signout">' + esc(t('nav.signOut')) + '</button></div>';
      box.querySelector('#btn-sync').addEventListener('click', () => CQ.cloud.push());
      box.querySelector('#btn-signout').addEventListener('click', e => { e.target.disabled = true; e.target.textContent = t('s.signingOut'); CQ.cloud.signOut(); });
      $('save-note').textContent = t('set.saveNoteCloud');
    } else if (CQ.cloud.configured()) {
      box.innerHTML = '<p class="small muted">' + esc(t('set.offline')) + '</p>';
      $('save-note').textContent = t('set.saveNote');
    } else {
      box.innerHTML = '<p class="small muted">' + esc(t('set.noAccounts')) + '</p>';
      $('save-note').textContent = t('set.saveNoteLocal');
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
    msg(t('set.exported'));
  }

  function importSave(file) {
    if (!file) return;
    if (file.size > 1024 * 1024) { msg(t('set.tooBig')); return; }
    const reader = new FileReader();
    reader.onload = () => {
      if (CQ.state.importJSON(String(reader.result))) {
        apply();
        CQ.hub.show();
        msg(t('set.imported'));
        CQ.ui.toast(t('set.importedToast'));
      } else {
        msg(t('set.badFile'));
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
    $('set-panels').addEventListener('change', e => CQ.desk.setPanels(e.target.checked));
    CQ.i18n.onChange(() => { if ($('settings-dialog').open) refreshAccount(); });
    $('set-theme').addEventListener('change', e => { s().theme = e.target.value; CQ.state.save(); apply(); });
    $('codename-form').addEventListener('submit', e => {
      e.preventDefault();
      if (CQ.state.setCodename($('set-codename').value)) {
        CQ.ui.player();
        msg(t('set.nameSaved'));
      } else {
        msg(t('boot.codenameBad'));
      }
    });
    $('btn-export').addEventListener('click', exportSave);
    $('btn-import').addEventListener('click', () => $('import-file').click());
    $('import-file').addEventListener('change', e => { importSave(e.target.files[0]); e.target.value = ''; });
    $('btn-reset').addEventListener('click', () => {
      if (!confirm(t('set.resetAsk'))) return;
      CQ.state.reset();
      CQ.state.save();
      $('settings-dialog').close();
      CQ.hub.show();
      CQ.ui.toast(t('set.resetDone'));
    });
  }

  return { apply, bind, open, refreshAccount };
})();
