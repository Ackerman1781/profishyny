// ПрофіШини: форма запису через Telegram, шапка, мобільна панель, анімації (motion.dev)
const TG_USER = 'nezexirr';
const OPEN_H = 8, CLOSE_H = 20; // графік 8:00–20:00
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- дата і час ---------- */
const dateEl = $('#f-date');
const timeEl = $('#f-time');
const pad = (n) => String(n).padStart(2, '0');
const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = new Date();
dateEl.min = isoDay(today);
dateEl.value = isoDay(today);

function fillTimes() {
  const now = new Date();
  const isToday = dateEl.value === isoDay(now);
  const prev = timeEl.value;
  timeEl.innerHTML = '';
  for (let h = OPEN_H; h < CLOSE_H; h++) {
    for (const m of [0, 30]) {
      if (isToday && (h < now.getHours() || (h === now.getHours() && m <= now.getMinutes()))) continue;
      const v = `${pad(h)}:${pad(m)}`;
      timeEl.add(new Option(v, v));
    }
  }
  if (!timeEl.options.length) {
    // сьогодні вже зачинено: переносимо на завтра
    const t = new Date(now); t.setDate(t.getDate() + 1);
    dateEl.value = isoDay(t);
    return fillTimes();
  }
  if ([...timeEl.options].some((o) => o.value === prev)) timeEl.value = prev;
}
fillTimes();
dateEl.addEventListener('change', fillTimes);

// «Завтра, пн 30 листопада» — як людина пише дату
function humanDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const day = new Date(y, m - 1, d);
  const now = new Date();
  const diff = Math.round((day - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  const wd = day.toLocaleDateString('uk-UA', { weekday: 'short' }).replace('.', '');
  const dm = day.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
  const rel = diff === 0 ? 'Сьогодні, ' : diff === 1 ? 'Завтра, ' : '';
  const s = `${rel}${wd} ${dm}`;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/* ---------- телефон: м'яка маска +380 ---------- */
const phoneEl = $('#f-phone');
phoneEl.addEventListener('input', () => {
  let d = phoneEl.value.replace(/\D/g, '');
  if (d.startsWith('0')) d = '38' + d;
  if (d && !d.startsWith('380')) d = '380' + d.replace(/^3?8?0?/, '');
  d = d.slice(0, 12);
  const p = [d.slice(0, 3), d.slice(3, 5), d.slice(5, 8), d.slice(8, 10), d.slice(10, 12)].filter(Boolean);
  phoneEl.value = p.length ? '+' + p.join(' ') : '';
});

/* ---------- відправка в Telegram ---------- */
const form = $('#book');
const toast = $('#toast');
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(showToast.t);
  showToast.t = setTimeout(() => toast.classList.remove('show'), 5000);
}

function check(field, ok) {
  field.closest('.field').classList.toggle('invalid', !ok);
  return ok;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = new FormData(form);
  const name = data.get('name').trim();
  const phone = data.get('phone').trim();
  const okName = check($('#f-name'), name.length > 1);
  const okPhone = check(phoneEl, phone.replace(/\D/g, '').length >= 10);
  if (!okName || !okPhone) {
    (okName ? phoneEl : $('#f-name')).focus();
    return;
  }
  const size = data.get('size');
  const text = [
    'Добрий день! Хочу записатися на шиномонтаж 👇',
    '',
    `🔧 ${data.get('service')}`,
    `📅 ${humanDate(data.get('date'))} о ${data.get('time')}`,
    size && `🛞 Диски ${size}`,
    `👤 ${name}`,
    `📞 ${phone}`,
    '',
    '— заявка з сайту ПрофіШини',
  ].filter((l) => l !== false && l !== null && l !== undefined).join('\n');

  // Офіційне посилання Telegram з чернеткою: https://core.telegram.org/api/links#public-username-links
  // Відкриває чат майстра (застосунок або веб) з уже вставленим текстом.
  // Про запас копіюємо текст у буфер, якщо стара версія Telegram чернетку не підставить.
  try { await navigator.clipboard.writeText(text); } catch {}
  showToast('Відкриваємо Telegram… Якщо тексту немає в полі, вставте його: він уже скопійований.');
  setTimeout(() => { location.href = `https://t.me/${TG_USER}?text=${encodeURIComponent(text)}`; }, 400);
});
$$('.input', form).forEach((el) => el.addEventListener('input', () => el.closest('.field').classList.remove('invalid')));

/* ---------- плашка демо ---------- */
const demoBar = $('#demo-bar');
$('.demo-close', demoBar).addEventListener('click', () => demoBar.classList.add('is-closed'));

/* ---------- шапка, меню, активний пункт ---------- */
const header = $('#header');
const burger = $('.burger');
const mnav = $('#mnav');
let lastY = scrollY;
addEventListener('scroll', () => {
  const y = scrollY;
  header.classList.toggle('is-solid', y > 40);
  const goingDown = y > lastY && y > innerHeight * 0.8;
  header.classList.toggle('is-hidden', goingDown && mnav.hidden);
  lastY = y;
}, { passive: true });

burger.addEventListener('click', () => {
  const open = burger.getAttribute('aria-expanded') !== 'true';
  burger.setAttribute('aria-expanded', String(open));
  mnav.hidden = !open;
  header.classList.add('is-solid');
});
$$('a', mnav).forEach((a) => a.addEventListener('click', () => { burger.setAttribute('aria-expanded', 'false'); mnav.hidden = true; }));

const navLinks = $$('.nav a');
const spy = new IntersectionObserver((es) => {
  es.forEach((e) => {
    if (!e.isIntersecting) return;
    const id = e.target.id === 'top' ? 'top' : e.target.id;
    navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + id));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
['top', 'services', 'reviews', 'contact'].forEach((id) => spy.observe(document.getElementById(id)));

/* кнопки «Записатися» ведуть до форми і ставлять курсор в ім'я */
$$('[data-book]').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  form.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
  setTimeout(() => $('#f-name').focus({ preventScroll: true }), reduced ? 0 : 600);
}));

/* ---------- мобільна панель: видно, коли форма пішла з екрана ---------- */
const mbar = $('#mbar');
const seen = { form: true, contact: false };
const barIO = new IntersectionObserver((es) => {
  es.forEach((e) => { seen[e.target === form ? 'form' : 'contact'] = e.isIntersecting; });
  const show = !seen.form && !seen.contact;
  mbar.classList.toggle('show', show);
  mbar.setAttribute('aria-hidden', String(!show));
  $$('a', mbar).forEach((a) => (a.tabIndex = show ? 0 : -1));
});
barIO.observe(form);
barIO.observe($('#contact'));

/* ---------- анімації ---------- */
function startMotion() {
  const M = window.Motion;
  if (!M || reduced) return;
  const { animate, scroll, inView, stagger } = M;
  const ease = [0.22, 1, 0.36, 1];
  const mobile = matchMedia('(max-width: 760px)').matches;
  document.documentElement.classList.add('anim-ready');

  // перший екран
  const bg = $('.hero-bg img');
  animate(bg, { scale: [1.08, 1] }, { duration: 1.8, ease });
  animate('.header', { opacity: [0, 1], y: [-12, 0] }, { duration: 0.6, ease });
  animate('.hero .rating', { opacity: [0, 1], y: [12, 0] }, { duration: 0.6, delay: 0.15, ease });
  animate('.hero h1 .line', { opacity: [0, 1], y: [28, 0] }, { duration: 0.8, delay: stagger(0.08, { startDelay: 0.25 }), ease });
  animate('.hero-sub, .facts', { opacity: [0, 1], y: [16, 0] }, { duration: 0.7, delay: stagger(0.08, { startDelay: 0.5 }), ease });
  animate(form, mobile ? { opacity: [0, 1], y: [40, 0], scale: [0.96, 1] } : { opacity: [0, 1], x: [60, 0], scale: [0.96, 1] }, { duration: 0.9, delay: 0.35, ease });

  // паралакс фото при скролі
  scroll(animate(bg, { y: ['0%', '12%'] }, { ease: 'linear' }), { target: $('.hero'), offset: ['start start', 'end start'] });

  // заголовки секцій
  $$('[data-anim="head"]').forEach((el) => {
    inView(el, () => { animate([...el.children], { opacity: [0, 1], y: [24, 0] }, { duration: 0.7, delay: stagger(0.08), ease }); }, { amount: 0.4 });
  });

  // картки по черзі в межах секції
  $$('.block').forEach((sec) => {
    const cards = $$('[data-anim="card"]', sec);
    if (!cards.length) return;
    inView(sec.querySelector('.services, .reviews, .contact') || sec, () => {
      animate(cards, { opacity: [0, 1], y: [24, 0] }, { duration: 0.7, delay: stagger(0.07), ease });
    }, { amount: 0.15 });
  });

  // фото послуг: масштаб при скролі
  const svcImg = $('.svc-photo img');
  scroll(animate(svcImg, { scale: [1.1, 1] }, { ease: 'linear' }), { target: $('.svc-photo'), offset: ['start end', 'end start'] });

  // рейтинг рахується, зірки загоряються
  const num = $('#score-num');
  const stars = $$('.score .st span');
  stars.forEach((s) => (s.style.opacity = 0.25));
  inView($('.score'), () => {
    animate(0, 4.6, { duration: 1.4, ease, onUpdate: (v) => (num.textContent = v.toFixed(1).replace('.', ',')) });
    animate(stars, { opacity: [0.25, 1], scale: [0.6, 1] }, { duration: 0.4, delay: stagger(0.12, { startDelay: 0.3 }) });
  }, { amount: 0.5 });

  // мітка на карті падає з відскоком
  const pin = $('.pin');
  pin.style.opacity = 0;
  inView($('.map'), () => {
    animate(pin, { opacity: [0, 1], y: [-60, 0] }, { type: 'spring', stiffness: 380, damping: 14, delay: 0.3 });
  }, { amount: 0.5 });
}
if (window.Motion) startMotion();
else document.querySelector('script[src*="motion"]')?.addEventListener('load', startMotion);
