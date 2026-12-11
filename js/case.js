/* =========================================================
   СТРАНИЦА КЕЙСА: собирается из js/projects.js по адресу case.html#id
   ========================================================= */

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

const projects = window.PROJECTS;
const pad = n => String(n).padStart(2, '0');

// адрес кейса: case.html#moros (на GitHub Pages работает и case.html?id=moros)
const id = location.hash.slice(1) || new URLSearchParams(location.search).get('id');
const index = Math.max(0, projects.findIndex(p => p.id === id));
const p = projects[index];
const next = projects[(index + 1) % projects.length];

document.title = `${p.title} — София Шпакова`;
document.documentElement.style.setProperty('--accent', p.accent);
document.documentElement.style.setProperty('--accent-ink', p.accentInk);

/* страницы сайта: главная (img + notes) и остальные (pages) */
const pages = [
  { name: p.imgName || (p.type === 'графика' ? 'макет' : 'главная'), img: p.img, notes: p.notes || [] },
  ...(p.pages || []).map(pg => ({ notes: [], ...pg }))
];

/* ---------- 1. шапка ---------- */

const action = p.url
  ? `<a class="pill" href="${p.url}" target="_blank" rel="noopener">открыть сайт <span class="pill__circle">↗</span></a>`
  : `<button class="pill" type="button" onclick="document.getElementById('viewer').scrollIntoView({behavior:'smooth'})">смотреть макет <span class="pill__circle">↓</span></button>`;

const hero = `
  <section class="c-hero">
    <p class="c-kicker">${p.kind}</p>
    <h1 class="c-title">${p.title}</h1>
    <p class="c-hero__short">${p.short}</p>
    <p class="c-facts">
      ${p.disciplines ? `<span>направления —</span> ${p.disciplines.join(', ')}.` : ''}
      <span>моя роль —</span> ${p.meta.role}.
      <span>инструменты —</span> ${p.meta.tools}.
      ${(p.meta.time || p.year) ? `<span>${p.meta.time ? 'сроки —' : 'год —'}</span> ${p.meta.time || p.year}.` : ''}
    </p>
    ${action}
  </section>`;

/* ---------- 2. текст о проекте: слева тема, справа текст ---------- */

const chapterBody = c => {
  if (c.stats) return `<div class="c-stats">${c.stats.map(([n, l]) => `<div><b>${n}</b><span>${l}</span></div>`).join('')}</div>`;
  if (c.list) return `<ul class="c-list">${c.list.map(li => `<li>${li}</li>`).join('')}</ul>`;
  return `<p>${c.p}</p>`;
};

const about = `
  <section class="c-section c-text">
    <div class="c-row c-row--lead">
      <span class="c-label">о проекте</span>
      <p class="c-lead">${p.tldr.what}</p>
    </div>
    <div class="c-row">
      <span class="c-label">что сделала я</span>
      <p>${p.tldr.me}</p>
    </div>
    ${p.story.map(c => `
      <div class="c-row">
        <span class="c-label">${c.h}</span>
        <div>${chapterBody(c)}</div>
      </div>`).join('')}
  </section>`;

/* графика (листовки, презентации) показывается целиком, без окна браузера */
const isGraphic = p.type === 'графика';

/* ---------- 3. сайт целиком: экран встаёт на место, а макет листается обычным скроллом ---------- */

const viewer = `
  <section class="c-pin${isGraphic ? ' c-pin--gallery' : ''}" id="viewer">
    <div class="c-pin__sticky">
      <div class="c-pin__head">
        <h2 class="c-h2">${isGraphic ? 'макет' : 'сайт целиком'}</h2>
        <div class="tabs" id="tabs">
          ${pages.map((pg, i) => `<button class="tab" type="button" data-i="${i}">${pg.name}</button>`).join('')}
        </div>
      </div>
      <div class="c-stage">
        <div class="browser"><div class="browser__view" id="view"></div></div>
        <span class="c-stage__hint">листайте ↓</span>
      </div>
    </div>
  </section>`;

/* ---------- 4. мобильная версия — так же ---------- */

const mobileList = (p.mobile || []).map(m => typeof m === 'string' ? { name: '', img: m } : m);

const mobile = mobileList.length ? `
  <section class="c-pin c-pin--mobile" id="mobile">
    <div class="c-pin__sticky">
      <div class="c-pin__head"><h2 class="c-h2">мобильная версия</h2></div>
      <div class="c-stage c-stage--soft">
        <div class="phones">
          ${mobileList.map(m => `
            <figure class="phone-wrap">
              <div class="phone"><div class="phone__screen">
                <img class="pin-img" src="${m.img}" alt="Мобильная версия ${p.title}${m.name ? ', ' + m.name : ''}"
                     onerror="this.closest('.phone-wrap').remove(); checkPhones()">
              </div></div>
              ${m.name ? `<figcaption class="mono">${m.name}</figcaption>` : ''}
            </figure>`).join('')}
        </div>
        <span class="c-stage__hint">листайте ↓</span>
      </div>
    </div>
  </section>` : '';

/* ---------- 7. следующая работа ---------- */

const nextBlock = `
  <section class="c-section">
    <a class="c-next" href="case.html#${next.id}" style="--accent:${next.accent}; --accent-ink:${next.accentInk}">
      <span class="mono muted">следующая работа</span>
      <span class="c-next__row">
        <span class="c-next__title">${next.title}</span>
        <span class="c-next__arrow">→</span>
      </span>
    </a>
  </section>`;

document.getElementById('case').innerHTML = hero + about + viewer + mobile + nextBlock;

/* =========================================================
   ЗАКРЕПЛЁННЫЕ БЛОКИ
   Секция растягивается в высоту на длину макета, внутри неё
   «липкий» экран. Пока листаешь страницу — экран стоит,
   а макет внутри едет вверх. Долистал макет — страница идёт дальше.
   ========================================================= */

const barH = () => document.querySelector('.bar').offsetHeight;
const pinSections = () => [...document.querySelectorAll('.c-pin')];

/* на очень низких экранах (телефон боком) не закрепляем — макет листается внутри окна */
const lowScreen = () => innerHeight < 520;

function layoutPins() {
  pinSections().forEach(sec => {
    const sticky = sec.querySelector('.c-pin__sticky');
    sec.classList.toggle('no-pin', lowScreen());
    if (lowScreen()) {
      sec.style.height = ''; sticky.style.height = ''; sticky.style.top = '';
      sec.querySelectorAll('.pin-img').forEach(img => img.style.transform = '');
      sec._pairs = [];
      return;
    }
    sticky.style.top = barH() + 'px';
    sticky.style.height = (innerHeight - barH()) + 'px';
    let max = 0;
    sec._pairs = [...sec.querySelectorAll('.pin-img')].map(img => {
      const box = img.parentElement;
      const dist = Math.max(0, img.offsetHeight - box.clientHeight);
      max = Math.max(max, dist);
      return { img, dist };
    });
    sec.style.height = (sticky.offsetHeight + max) + 'px';
  });
  onScroll();
}

function onScroll() {
  pinSections().forEach(sec => {
    const sticky = sec.querySelector('.c-pin__sticky');
    const total = sec.offsetHeight - sticky.offsetHeight;
    const passed = barH() - sec.getBoundingClientRect().top;
    const k = total > 0 ? Math.min(1, Math.max(0, passed / total)) : 0;
    (sec._pairs || []).forEach(({ img, dist }) => { img.style.transform = `translateY(${-k * dist}px)`; });
    sec.classList.toggle('is-started', k > 0.02);
  });
}

window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', layoutPins);

/* вкладки страниц */
const view = document.getElementById('view');
const tabs = [...document.querySelectorAll('.tab')];
const EMPTY = `<div class="browser__empty mono">тут будет скриншот страницы<br>положи его в img/ — имя файла смотри в projects.js</div>`;

function showPage(i) {
  const pg = pages[i];
  tabs.forEach((t, k) => t.classList.toggle('is-active', k === i));
  view.innerHTML = pg.img ? `<img class="pin-img" src="${pg.img}" alt="${p.title}: ${pg.name}">` : EMPTY;
  const img = view.querySelector('img');
  if (img) {
    img.addEventListener('error', () => { view.innerHTML = EMPTY; layoutPins(); });
    img.addEventListener('load', layoutPins);
  }
  layoutPins();
  // при смене вкладки — встаём в начало блока
  const sec = document.getElementById('viewer');
  if (scrollY > sec.offsetTop) window.scrollTo({ top: sec.offsetTop - barH() + 1 });
}

tabs.forEach(t => t.addEventListener('click', () => showPage(+t.dataset.i)));
showPage(0);

document.querySelectorAll('#mobile .pin-img').forEach(img => img.addEventListener('load', layoutPins));
window.addEventListener('load', layoutPins);

/* вкладки без скриншота прячем — появятся сами, когда положишь файл */
pages.forEach((pg, i) => {
  if (i === 0) return;
  const probe = new Image();
  probe.onerror = () => { tabs[i].hidden = true; updateTabs(); };
  probe.src = pg.img || 'img/__none__';
});
function updateTabs() {
  document.getElementById('tabs').classList.toggle('tabs--single', tabs.filter(t => !t.hidden).length < 2);
}
updateTabs();

/* если ни одного мобильного скрина нет — убираем блок целиком */
function checkPhones() {
  const wrap = document.getElementById('mobile');
  if (wrap && !wrap.querySelector('.phone-wrap')) { wrap.remove(); layoutPins(); }
}

/* переход на следующий кейс меняет только #хвост адреса — перерисуем страницу */
window.addEventListener('hashchange', () => {
  if (projects.some(x => x.id === location.hash.slice(1))) { window.scrollTo(0, 0); location.reload(); }
});
