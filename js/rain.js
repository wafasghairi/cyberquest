/* CyberQuest: subtle matrix rain behind the workstation. Low frame rate, pauses when hidden or turned off. */
CQ.rain = (() => {
  const CHARS = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789ABCDEF<>{}/$#';
  const SIZE = 16;
  const FRAME_MS = 70; // about 14 frames per second: smooth enough, light on phones
  let canvas, ctx, drops = [], raf = 0, last = 0, color = '#45D9A7', step = 1;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    step = window.innerWidth < 600 ? 2 : 1; // fewer columns on phones
    const cols = Math.ceil(canvas.width / SIZE);
    drops = Array.from({ length: cols }, () => Math.floor(Math.random() * -60));
    color = getComputedStyle(document.body).getPropertyValue('--green').trim() || '#45D9A7';
  }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    if (t - last < FRAME_MS) return;
    last = t;
    ctx.fillStyle = 'rgba(10, 14, 15, 0.2)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = color;
    ctx.font = SIZE + 'px "JetBrains Mono", monospace';
    for (let i = 0; i < drops.length; i += step) {
      const y = drops[i] * SIZE;
      if (y > 0) ctx.fillText(CHARS[Math.floor(Math.random() * CHARS.length)], i * SIZE, y);
      drops[i] = y > canvas.height && Math.random() > 0.975 ? 0 : drops[i] + 1;
    }
  }

  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  /* Run only if the player wants rain, animations are allowed and the tab is visible. */
  function update() {
    if (!canvas) return;
    const on = CQ.state.get().settings.rain && CQ.fx.motion() && !document.hidden;
    canvas.hidden = !(CQ.state.get().settings.rain && CQ.fx.motion());
    color = getComputedStyle(document.body).getPropertyValue('--green').trim() || color;
    if (on && !raf) { resize(); raf = requestAnimationFrame(frame); }
    if (!on && raf) stop();
  }

  function init() {
    canvas = document.getElementById('rain');
    ctx = canvas.getContext('2d');
    window.addEventListener('resize', () => { if (raf) resize(); });
    document.addEventListener('visibilitychange', update);
    update();
  }

  return { init, update };
})();
