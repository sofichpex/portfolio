/* =========================================================
   ГЛАВНАЯ: счётчики, мозаика, фильтр по типам, список работ,
   превью за курсором
   ========================================================= */

const projects = window.PROJECTS;
const pad = n => String(n).padStart(2, '0');

/* ---------- строки работ ---------- */

const list = document.getElementById('index');

list.innerHTML = projects.map((p, i) => `
  <li class="row" data-dirs="${(p.disciplines || []).join('|')}" data-id="${p.id}"
      style="--accent:${p.accent}; --accent-ink:${p.accentInk}">
    <a class="row__link" href="case.html#${p.id}">
      <div>
        <h3 class="row__title">${p.title}</h3>
        <p class="row__short">${p.short}</p>
      </div>
      <div class="row__tags">${(p.disciplines || []).map(t => `<span class="tag">${t}</span>`).join('')}</div>
      <span class="row__arrow" aria-hidden="true">↗</span>
      ${(p.thumb || p.img) ? `<div class="row__thumb"><img src="${p.thumb || p.img}" alt="" loading="lazy" onerror="this.parentNode.remove()"></div>` : ''}
    </a>
  </li>`).join('');

/* ---------- направления: фильтр над работами и список на первом экране ---------- */

const ORDER = ['сайты', 'иллюстрация', 'графика', 'презентации'];
const dirs = [...new Set(projects.flatMap(p => p.disciplines || []))]
  .sort((a, b) => (ORDER.indexOf(a) + 99) % 99 - (ORDER.indexOf(b) + 99) % 99);
const count = d => projects.filter(p => (p.disciplines || []).includes(d)).length;

const filters = document.getElementById('filters');
filters.innerHTML = [['все', '*'], ...dirs.map(d => [d, d])]
  .map(([label, v], i) => `<li><button class="filter" data-dir="${v}" aria-pressed="${i === 0}">${label}<sup>${v === '*' ? projects.length : count(v)}</sup></button></li>`).join('');

function applyFilter(v) {
  filters.querySelectorAll('.filter').forEach(b => b.setAttribute('aria-pressed', b.dataset.dir === v));
  list.querySelectorAll('.row').forEach(row => {
    row.hidden = v !== '*' && !row.dataset.dirs.split('|').includes(v);
  });
}
filters.addEventListener('click', e => { const b = e.target.closest('.filter'); if (b) applyFilter(b.dataset.dir); });

const heroDirs = document.getElementById('heroDirs');
if (heroDirs) {
  heroDirs.innerHTML = dirs.map(d => `<li><a href="#works" data-dir="${d}">${d}</a></li>`).join('');
  heroDirs.addEventListener('click', e => { const a = e.target.closest('a'); if (a) applyFilter(a.dataset.dir); });
}

/* ---------- превью: окно едет за курсором, макет листается сам ---------- */

const preview = document.getElementById('preview');
const pImg = document.getElementById('previewImg');
const pView = preview.querySelector('.preview__view');
const canHover = window.matchMedia('(hover: hover)').matches;

let target = { x: 0, y: 0 }, pos = { x: 0, y: 0 }, side = 1, sideNow = 1, tilt = 0;

function setPreview(p) {
  pView.querySelector('.preview__empty')?.remove();
  pImg.classList.remove('is-scrolling');

  const src = p.thumb || p.img;
  const empty = () => {
    pImg.removeAttribute('src');
    pView.querySelector('.preview__empty')?.remove();
    pView.insertAdjacentHTML('beforeend', `<div class="preview__empty">скрин скоро<br>${p.title}</div>`);
  };
  if (!src) return empty();
  pImg.onerror = empty;

  pImg.onload = () => {
    const dist = pImg.offsetHeight - pView.offsetHeight;
    pImg.style.setProperty('--dist', `-${Math.max(dist, 0)}px`);
    pImg.style.setProperty('--dur', `${Math.max(dist / 110, 7)}s`);
    void pImg.offsetWidth;            // перезапуск анимации
    pImg.classList.add('is-scrolling');
  };
  pImg.src = src;
  if (pImg.complete && pImg.naturalWidth) pImg.onload();
}

if (canHover) {
  list.querySelectorAll('.row').forEach(row => {
    const p = projects.find(x => x.id === row.dataset.id);
    row.addEventListener('mouseenter', () => { setPreview(p); preview.classList.add('is-on'); });
    row.addEventListener('mouseleave', () => preview.classList.remove('is-on'));
  });

  window.addEventListener('mousemove', e => {
    target.x = e.clientX;
    target.y = e.clientY;
    side = e.clientX < window.innerWidth * 0.55 ? 1 : -1;
  });

  (function loop() {
    const dx = target.x - pos.x;
    pos.x += dx * 0.14;
    pos.y += (target.y - pos.y) * 0.14;
    sideNow += (side - sideNow) * 0.12;
    tilt += (Math.max(-7, Math.min(7, dx * 0.05)) - tilt) * 0.12;

    const w = preview.offsetWidth;
    const h = preview.offsetHeight;
    const t = (1 - sideNow) / 2;                 // 0 — справа от курсора, 1 — слева
    const offsetX = 36 + (-(w + 36) - 36) * t;
    preview.style.transform =
      `translate3d(${pos.x + offsetX}px, ${pos.y - h / 2}px, 0) rotate(${tilt}deg)`;
    requestAnimationFrame(loop);
  })();
}

/* ---------- «портфолио» на первом экране — ровно во всю ширину ---------- */

(function fitWord() {
  const h = document.querySelector('.hero__word');
  if (!h) return;
  const span = h.querySelector('span');
  const fit = () => {
    h.style.fontSize = '100px';
    const k = h.clientWidth / span.getBoundingClientRect().width;
    h.style.fontSize = Math.floor(100 * k * 0.995) + 'px';
  };
  fit();
  document.fonts && document.fonts.ready.then(fit);
  window.addEventListener('resize', fit);
})();
