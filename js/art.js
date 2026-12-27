/* CyberQuest: original SVG art (icons, avatars, world icons, sidebar figure). No image files needed. */
CQ.art = (() => {
  const svg = (body, vb, cls) => '<svg class="' + (cls || 'ico') + '" viewBox="' + (vb || '0 0 24 24') + '" aria-hidden="true" focusable="false">' + body + '</svg>';
  const line = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';

  const ICONS = {
    shield: '<path ' + line + ' d="M12 2.5 4 5.5v6c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10v-6z"/><rect x="9" y="11" width="6" height="5" rx="1" fill="currentColor"/><path ' + line + ' d="M10.2 11V9.6a1.8 1.8 0 0 1 3.6 0V11"/>',
    home: '<path ' + line + ' d="M3 11 12 3.5 21 11"/><path ' + line + ' d="M5.5 9.5V20h5v-5.5h3V20h5V9.5"/>',
    target: '<circle ' + line + ' cx="12" cy="12" r="8.5"/><circle ' + line + ' cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><path ' + line + ' d="m12 12 7-7M16 4.5h3.5V8"/>',
    terminal: '<path ' + line + ' d="m4 6 6 6-6 6M12 19h8"/>',
    bars: '<path ' + line + ' d="M5 20v-6M10 20V9M15 20v-9M20 20V4"/>',
    trophy: '<path ' + line + ' d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5M12 14v3M8 20h8M9.5 17h5"/>',
    user: '<circle ' + line + ' cx="12" cy="8" r="4"/><path ' + line + ' d="M4 20.5c1.2-4 4.3-6 8-6s6.8 2 8 6"/>',
    flask: '<path ' + line + ' d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3M7.5 15h9"/>',
    book: '<path ' + line + ' d="M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5V20"/>',
    gear: '<circle ' + line + ' cx="12" cy="12" r="3"/><path ' + line + ' d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/><circle ' + line + ' cx="12" cy="12" r="6.6"/>',
    globe: '<circle ' + line + ' cx="12" cy="12" r="8.5"/><path ' + line + ' d="M3.5 12h17M12 3.5c2.3 2.4 3.4 5.3 3.4 8.5s-1.1 6.1-3.4 8.5c-2.3-2.4-3.4-5.3-3.4-8.5S9.7 5.9 12 3.5z"/>',
    play: '<path fill="currentColor" d="M8 5.5v13l10.5-6.5z"/>',
    clock: '<circle ' + line + ' cx="12" cy="12" r="8.5"/><path ' + line + ' d="M12 7v5l3.2 2"/>',
    bell: '<path ' + line + ' d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2H4.5zM10 20.5a2 2 0 0 0 4 0"/>',
    lock: '<rect x="5.5" y="10.5" width="13" height="10" rx="2" fill="currentColor"/><path ' + line + ' d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    check: '<path ' + line + ' stroke-width="2.6" d="m5 12.5 4.5 4.5L19 7.5"/>',
    chevron: '<path ' + line + ' d="m7 10 5 5 5-5"/>',
    arrow: '<path ' + line + ' d="M5 12h14M13 6l6 6-6 6"/>',
    min: '<path ' + line + ' d="M6 12h12"/>',
    max: '<rect ' + line + ' x="5.5" y="5.5" width="13" height="13" rx="1.5"/>',
    restore: '<rect ' + line + ' x="4.5" y="8.5" width="11" height="11" rx="1.5"/><path ' + line + ' d="M8.5 8.5V5.5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-3"/>',
    cloud: '<path ' + line + ' d="M7 18.5h10a4 4 0 0 0 .6-8A5.5 5.5 0 0 0 7 9.2a4.7 4.7 0 0 0 0 9.3z"/>',
    out: '<path ' + line + ' d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14M10 16l4-4-4-4M14 12H4"/>'
  };

  /* One icon for each world, shown on its node once the world is open. */
  const WORLD = {
    1: '<rect ' + line + ' x="4" y="5" width="16" height="10.5" rx="1.5"/><path ' + line + ' d="M2.5 19h19M9 15.5 8 19M15 15.5l1 3.5"/>',
    2: '<circle ' + line + ' cx="12" cy="5" r="2.3"/><circle ' + line + ' cx="5" cy="18" r="2.3"/><circle ' + line + ' cx="19" cy="18" r="2.3"/><path ' + line + ' d="M11 7 6 16M13 7l5 9M7.3 18h9.4"/>',
    3: '<rect ' + line + ' x="3" y="4.5" width="18" height="15" rx="2"/><path ' + line + ' d="m7 10 3 2.5L7 15M12 15h5"/>',
    4: '<path ' + line + ' d="m8.5 7-5 5 5 5M15.5 7l5 5-5 5M13.5 5l-3 14"/>',
    5: '<circle ' + line + ' cx="8" cy="12" r="4"/><path ' + line + ' d="M12 12h9M18 12v3M21 12v2.5"/>',
    6: '<circle ' + line + ' cx="12" cy="12" r="8.5"/><path ' + line + ' d="M3.5 12h17M12 3.5c2.4 2.4 3.4 5.3 3.4 8.5s-1 6.1-3.4 8.5c-2.4-2.4-3.4-5.3-3.4-8.5S9.6 5.9 12 3.5z"/>',
    7: '<path ' + line + ' d="M12 2.5 4 5.5v6c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10v-6z"/><path ' + line + ' d="m8.5 12 2.5 2.5 4.5-5"/>',
    8: '<rect ' + line + ' x="3" y="7.5" width="18" height="12" rx="2"/><path ' + line + ' d="M9 7.5V5.5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5.5v2M3 13h18"/>'
  };

  /* Player avatars: simple original drawings in the game colours. */
  const AVATAR = {
    operator: { name: 'Operator', vb: '13 9 74 74', body:
      '<defs><radialGradient id="av-bg-op" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#173326"/><stop offset="1" stop-color="#070B09"/></radialGradient></defs>' +
      '<rect x="0" y="0" width="100" height="100" fill="url(#av-bg-op)"/>' +
      '<path d="M20 100c2-18 14-28 30-28s28 10 30 28z" fill="#1B2A23"/>' +
      '<path d="M41 66h18v10c-3 3-15 3-18 0z" fill="#C99B83"/>' +
      '<ellipse cx="50" cy="46" rx="17" ry="20" fill="#E2B49A"/>' +
      '<path d="M31 47c-2-20 8-31 20-31 13 0 22 10 19 31-2-9-6-14-10-16-6 5-17 7-25 6-2 3-3 6-4 10z" fill="#131A17"/>' +
      '<path d="M30 44c0 16 2 30 6 38l-6-1c-4-12-4-26 0-37z M70 44c0 16-2 30-6 38l6-1c4-12 4-26 0-37z" fill="#131A17"/>' +
      '<ellipse cx="43" cy="49" rx="2.6" ry="3.2" fill="#0B1310"/><ellipse cx="57" cy="49" rx="2.6" ry="3.2" fill="#0B1310"/>' +
      '<circle cx="43.8" cy="48" r=".9" fill="#39FF88"/><circle cx="57.8" cy="48" r=".9" fill="#39FF88"/>' +
      '<path d="M46 58c2.5 1.6 5.5 1.6 8 0" stroke="#9B6B57" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
      '<path d="M29 46a21 23 0 0 1 42 0" fill="none" stroke="#0D1512" stroke-width="4"/>' +
      '<rect x="24" y="41" width="9" height="16" rx="4" fill="#0D1512" stroke="#39FF88" stroke-width="1.5"/>' +
      '<rect x="67" y="41" width="9" height="16" rx="4" fill="#0D1512" stroke="#39FF88" stroke-width="1.5"/>' +
      '<path d="M28.5 57c0 7 6 10 12 10" fill="none" stroke="#0D1512" stroke-width="2.2"/><circle cx="41" cy="67" r="2" fill="#39FF88"/>' },
    ghost: { name: 'Ghost', body:
      '<defs><radialGradient id="av-bg-gh" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#143024"/><stop offset="1" stop-color="#060908"/></radialGradient></defs>' +
      '<circle cx="50" cy="50" r="50" fill="url(#av-bg-gh)"/>' +
      '<path d="M50 14c-19 0-29 17-29 36 0 14-6 24-11 34 10 9 24 16 40 16s30-7 40-16c-5-10-11-20-11-34 0-19-10-36-29-36z" fill="#121A16"/>' +
      '<path d="M50 24c-12 0-19 12-19 26 0 9 4 19 19 21 15-2 19-12 19-21 0-14-7-26-19-26z" fill="#050807"/>' +
      '<path d="M38 49h9M53 49h9" stroke="#39FF88" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M50 14c-19 0-29 17-29 36" fill="none" stroke="#39FF88" stroke-opacity=".35" stroke-width="1.2"/>' },
    droid: { name: 'Droid', body:
      '<defs><radialGradient id="av-bg-dr" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#16302A"/><stop offset="1" stop-color="#070B09"/></radialGradient></defs>' +
      '<circle cx="50" cy="50" r="50" fill="url(#av-bg-dr)"/>' +
      '<path d="M50 12v9" stroke="#9DB0A5" stroke-width="2.5"/><circle cx="50" cy="11" r="3.5" fill="#39FF88"/>' +
      '<rect x="24" y="21" width="52" height="44" rx="12" fill="#1C2924" stroke="#2E4239" stroke-width="2"/>' +
      '<rect x="31" y="33" width="38" height="16" rx="8" fill="#050807"/>' +
      '<circle cx="41" cy="41" r="4" fill="#39FF88"/><circle cx="59" cy="41" r="4" fill="#39FF88"/>' +
      '<path d="M40 56h20" stroke="#39FF88" stroke-opacity=".6" stroke-width="2.5" stroke-dasharray="3 3"/>' +
      '<path d="M22 100c2-17 13-28 28-28s26 11 28 28z" fill="#1C2924"/><rect x="43" y="65" width="14" height="9" fill="#2E4239"/>' },
    owl: { name: 'Night Owl', body:
      '<defs><radialGradient id="av-bg-ow" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#1A2F27"/><stop offset="1" stop-color="#070B09"/></radialGradient></defs>' +
      '<circle cx="50" cy="50" r="50" fill="url(#av-bg-ow)"/>' +
      '<path d="M24 22l10 12M76 22 66 34" stroke="#2E4239" stroke-width="6" stroke-linecap="round"/>' +
      '<ellipse cx="50" cy="60" rx="28" ry="32" fill="#22322B"/>' +
      '<ellipse cx="50" cy="68" rx="16" ry="20" fill="#2E4239"/>' +
      '<circle cx="38" cy="46" r="11" fill="#0A100D" stroke="#39FF88" stroke-width="2"/><circle cx="62" cy="46" r="11" fill="#0A100D" stroke="#39FF88" stroke-width="2"/>' +
      '<circle cx="38" cy="46" r="4.5" fill="#39FF88"/><circle cx="62" cy="46" r="4.5" fill="#39FF88"/>' +
      '<path d="M46 56l4 6 4-6z" fill="#F5C451"/>' }
  };

  /* The hooded figure at the bottom of the side menu. */
  const FIGURE = '<svg class="side-figure" viewBox="0 0 160 200" aria-hidden="true" focusable="false">' +
    '<defs><linearGradient id="fig-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A4337"/><stop offset=".55" stop-color="#15241D"/><stop offset="1" stop-color="#0A110E"/></linearGradient>' +
    '<radialGradient id="fig-glow" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="rgba(57,255,136,.25)"/><stop offset="1" stop-color="rgba(57,255,136,0)"/></radialGradient></defs>' +
    '<circle cx="80" cy="110" r="80" fill="url(#fig-glow)"/>' +
    '<path d="M80 30c-24 0-38 22-38 48 0 14-6 24-14 34-10 12-20 30-22 58h148c-2-28-12-46-22-58-8-10-14-20-14-34 0-26-14-48-38-48z" fill="url(#fig-fade)"/>' +
    '<path d="M80 46c-15 0-24 15-24 32 0 12 6 24 24 27 18-3 24-15 24-27 0-17-9-32-24-32z" fill="#030605"/>' +
    '<path d="M80 30c-24 0-38 22-38 48 0 14-6 24-14 34M80 30c24 0 38 22 38 48 0 14 6 24 14 34" fill="none" stroke="#39FF88" stroke-opacity=".6" stroke-width="1.4"/>' +
    '<path d="M68 82h8M84 82h8" stroke="#39FF88" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>' +
    '<path d="M38 170 64 150h32l26 20" fill="none" stroke="#39FF88" stroke-opacity=".25"/>' +
    '<rect x="50" y="150" width="60" height="30" rx="3" fill="#0B1310" stroke="#39FF88" stroke-opacity=".5"/>' +
    '<path d="M57 158h20M57 164h30M57 170h14" stroke="#39FF88" stroke-opacity=".7" stroke-width="2"/>' +
    '</svg>';

  const icon = name => svg(ICONS[name] || '');
  const world = n => svg(WORLD[n] || ICONS.shield, '0 0 24 24', 'ico world-ico');
  const avatar = id => {
    const a = AVATAR[id] || AVATAR.operator;
    return '<svg class="avatar-svg" viewBox="' + (a.vb || '0 0 100 100') + '" aria-hidden="true" focusable="false">' + a.body + '</svg>';
  };
  const avatarName = id => (AVATAR[id] || AVATAR.operator).name;

  /* Fill every element that has data-icon="name" with that icon. */
  function paint(root) {
    (root || document).querySelectorAll('[data-icon]').forEach(el => {
      if (!el.dataset.painted) { el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)); el.dataset.painted = '1'; }
    });
  }

  return { icon, world, avatar, avatarName, paint, FIGURE, AVATARS: Object.keys(AVATAR) };
})();
