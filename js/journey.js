/* CyberQuest: an animated picture of one message travelling from a phone to a bank, with a risk and a defense per stop. */
CQ.journey = (() => {
  const t = k => CQ.i18n.t(k);
  const esc = s => CQ.glossary.esc(s);
  const X = [60, 170, 290, 420, 540];
  const PATH = 'M' + X[0] + ' 178 H' + X[4];

  const SCENE =
    /* 1: Nour with a phone */
    '<g data-s="1"><circle cx="48" cy="72" r="16"/><path d="M26 140c0-30 8-46 22-46s22 16 22 46z"/><rect x="70" y="96" width="18" height="30" rx="4"/><path class="thin" d="M56 112l14 2"/></g>' +
    /* 2: cell tower */
    '<g data-s="2"><path d="M148 140L170 56l22 84M155 114h30M161 90h18M155 114l24-24M185 114l-24-24"/><circle cx="170" cy="52" r="5"/>' +
    '<path class="wave" d="M154 38a22 22 0 0 0 0 28M186 38a22 22 0 0 1 0 28M145 30a36 36 0 0 0 0 44M195 30a36 36 0 0 1 0 44"/></g>' +
    /* 3: carrier building */
    '<g data-s="3"><rect x="264" y="70" width="52" height="70" rx="3"/><path class="thin" d="M276 84h8M296 84h8M276 100h8M296 100h8M276 116h8M296 116h8M290 70V52"/><circle cx="290" cy="48" r="4"/></g>' +
    /* 4: cloud with servers */
    '<g data-s="4"><path d="M394 92a20 20 0 0 1 2-40 30 30 0 0 1 56-2 22 22 0 0 1-2 42z"/><rect x="398" y="104" width="44" height="14" rx="3"/><rect x="398" y="124" width="44" height="14" rx="3"/><path class="thin" d="M406 111h4M406 131h4M420 92v12"/></g>' +
    /* 5: bank */
    '<g data-s="5"><path d="M510 80l30-24 30 24zM508 140h64M516 88v44M532 88v44M548 88v44M564 88v44"/></g>';

  const html = () => '<section class="journey"><h3 class="wd-sub">' + esc(t('journey.title')) + '</h3><p class="muted small">' + esc(t('journey.intro')) + '</p>' +
    '<div class="jr-board" dir="ltr"><span class="sim-tag">' + esc(t('tag.sim')) + '</span>' +
    '<svg class="jr-scene" viewBox="0 0 600 196" aria-hidden="true">' + SCENE + '<path class="jr-wire" d="' + PATH + '"/>' +
    X.map(x => '<circle class="jr-dot" cx="' + x + '" cy="178" r="6"/>').join('') +
    (CQ.fx.motion() ? '<circle class="jr-packet" r="7"><animateMotion dur="7s" repeatCount="indefinite" keyPoints="0;1;0" keyTimes="0;0.5;1" calcMode="linear" path="' + PATH + '"/></circle>' : '') +
    '</svg><div class="jr-stops" role="tablist">' + X.map((x, i) => '<button type="button" role="tab" data-stop="' + (i + 1) + '" aria-selected="false"><b>' + (i + 1) + '</b><span dir="auto">' + esc(t('journey.' + (i + 1) + '.name')) + '</span></button>').join('') +
    '</div></div><div class="jr-info" aria-live="polite"></div></section>';

  function mount(root) {
    const box = root.querySelector('.journey');
    if (!box) return;
    const pick = n => {
      box.querySelectorAll('[data-stop]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.stop === n)));
      box.querySelectorAll('[data-s]').forEach(g => g.classList.toggle('on', g.dataset.s === n));
      box.querySelector('.jr-info').innerHTML = ['what', 'risk', 'fix'].map(k =>
        '<p class="jr-' + k + '"><b>' + esc(t('journey.' + k)) + '</b>' + esc(t('journey.' + n + '.' + k)) + '</p>').join('');
    };
    box.querySelectorAll('[data-stop]').forEach(b => b.addEventListener('click', () => pick(b.dataset.stop)));
    pick('1');
  }

  return { html, mount };
})();
