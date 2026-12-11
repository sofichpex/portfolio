/* =========================================================
   ПЕРВЫЙ ЭКРАН — РАБОЧИЙ ХОЛСТ
   - слои можно таскать (мышь и палец)
   - при наведении — рамка выделения с названием слоя
   - второй курсор «софия» сам ходит по холсту и выделяет слои
   - кружки внизу меняют цвет холста, «собрать обратно» — сброс
   - буквы имени становятся толще рядом с курсором
   ========================================================= */

(() => {
  const canvas = document.getElementById('canvas');
  if (!canvas) return;

  const layers = [...canvas.querySelectorAll('.layer')];
  const sel = document.getElementById('sel');
  const selLabel = document.getElementById('selLabel');
  const ghost = document.getElementById('ghost');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- рамка выделения ---------- */

  function select(layer) {
    if (!layer) { sel.classList.remove('is-on'); return; }
    const c = canvas.getBoundingClientRect();
    const r = layer.getBoundingClientRect();
    sel.style.left = (r.left - c.left) + 'px';
    sel.style.top = (r.top - c.top) + 'px';
    sel.style.width = r.width + 'px';
    sel.style.height = r.height + 'px';
    selLabel.textContent = layer.dataset.name;
    sel.classList.add('is-on');
  }

  let hovered = null;
  layers.forEach(l => {
    l.addEventListener('pointerenter', () => { hovered = l; select(l); });
    l.addEventListener('pointerleave', () => { if (!dragging) { hovered = null; select(null); } });
  });

  /* ---------- перетаскивание ---------- */

  let dragging = null, start = null;

  layers.forEach(l => {
    l.addEventListener('pointerdown', e => {
      e.preventDefault();
      dragging = l;
      l.classList.remove('is-back');
      l.classList.add('is-dragging');
      l.setPointerCapture(e.pointerId);
      start = {
        x: e.clientX, y: e.clientY,
        dx: parseFloat(l.style.getPropertyValue('--dx')) || 0,
        dy: parseFloat(l.style.getPropertyValue('--dy')) || 0
      };
      pauseGhost();
    });

    l.addEventListener('pointermove', e => {
      if (dragging !== l) return;
      l.style.setProperty('--dx', start.dx + e.clientX - start.x + 'px');
      l.style.setProperty('--dy', start.dy + e.clientY - start.y + 'px');
      select(l);
    });

    const stop = () => {
      if (dragging !== l) return;
      l.classList.remove('is-dragging');
      dragging = null;
      if (hovered !== l) select(null);
    };
    l.addEventListener('pointerup', stop);
    l.addEventListener('pointercancel', stop);
  });

  /* ---------- собрать обратно ---------- */

  document.getElementById('reset').addEventListener('click', () => {
    layers.forEach(l => {
      l.classList.add('is-back');
      l.style.setProperty('--dx', '0px');
      l.style.setProperty('--dy', '0px');
    });
    select(null);
  });

  /* ---------- цвет холста ---------- */

  canvas.querySelectorAll('.swatch').forEach(b => b.addEventListener('click', () => {
    canvas.querySelectorAll('.swatch').forEach(x => x.classList.toggle('is-active', x === b));
    canvas.style.setProperty('--canvas-bg', b.dataset.bg);
  }));

  /* ---------- буквы толстеют рядом с курсором ---------- */

  const nameLayers = canvas.querySelectorAll('.l-first, .l-last');
  nameLayers.forEach(el => {
    el.innerHTML = [...el.textContent].map(ch => `<span class="char">${ch}</span>`).join('');
  });
  const chars = [...canvas.querySelectorAll('.char')];

  if (!reduce) {
    canvas.addEventListener('pointermove', e => {
      chars.forEach(ch => {
        const r = ch.getBoundingClientRect();
        const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
        const w = 600 + Math.max(0, 1 - d / 260) * 300;      // 600 → 900
        ch.style.setProperty('--w', Math.round(w));
      });
    });
    canvas.addEventListener('pointerleave', () => chars.forEach(ch => ch.style.setProperty('--w', 600)));
  }

  /* ---------- второй курсор «софия» ---------- */

  if (reduce || !matchMedia('(hover: hover)').matches) return;

  let gx = canvas.clientWidth * 0.5, gy = canvas.clientHeight * 0.5;
  let tx = gx, ty = gy, paused = false, pauseTimer, target = null, arrived = false;

  function pauseGhost() {
    paused = true;
    ghost.style.opacity = '0';
    clearTimeout(pauseTimer);
    pauseTimer = setTimeout(() => { paused = false; ghost.style.opacity = '1'; }, 6000);
  }
  ghost.style.transition = 'opacity .4s';

  function pickTarget() {
    const options = layers.filter(l => l !== target && l.offsetParent);
    target = options[Math.floor(Math.random() * options.length)];
    const c = canvas.getBoundingClientRect();
    const r = target.getBoundingClientRect();
    tx = r.left - c.left + r.width * (0.3 + Math.random() * 0.4);
    ty = r.top - c.top + r.height * (0.3 + Math.random() * 0.4);
    arrived = false;
  }
  pickTarget();
  setInterval(() => { if (!paused) pickTarget(); }, 2800);

  (function loop() {
    gx += (tx - gx) * 0.045;
    gy += (ty - gy) * 0.045;
    ghost.style.transform = `translate(${gx}px, ${gy}px)`;
    if (!paused && !hovered && !dragging) {
      if (!arrived && Math.hypot(tx - gx, ty - gy) < 14) { arrived = true; select(target); }
      if (!arrived) select(null);
    }
    requestAnimationFrame(loop);
  })();
})();
