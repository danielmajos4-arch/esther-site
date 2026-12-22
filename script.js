const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = (fn) => { try { return fn(); } catch (e) { return null; } };

document.getElementById('year').textContent = new Date().getFullYear();

// Preloader: counts to 100 once per session, skipped for reduced motion
const loader = document.querySelector('.loader');
const ready = () => root.classList.add('ready');
if (calm || store(() => sessionStorage.getItem('seen'))) {
  root.classList.add('no-loader');
  ready();
} else {
  const count = loader.querySelector('.loader__count');
  const start = performance.now();
  const tick = (now) => {
    const t = Math.min((now - start) / 1300, 1);
    count.textContent = Math.round(100 * (1 - Math.pow(1 - t, 3)));
    if (t < 1) return requestAnimationFrame(tick);
    loader.classList.add('is-done');
    setTimeout(ready, 250);
    setTimeout(() => root.classList.add('no-loader'), 1100);
    store(() => sessionStorage.setItem('seen', '1'));
  };
  requestAnimationFrame(tick);
}

// Mobile menu
const menuBtn = document.getElementById('menu');
const nav = document.getElementById('nav');
const setMenu = (open) => {
  nav.classList.toggle('is-open', open);
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
};
menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

// Split titles into masked lines at each <br>
document.querySelectorAll('[data-lines]').forEach((el) => {
  el.innerHTML = el.innerHTML.split(/<br\s*\/?>/i)
    .map((line) => `<span class="ln"><span>${line.trim()}</span></span>`).join('');
});

// Reveal on view
const seen = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add(entry.target.classList.contains('step') ? 'is-on' : 'is-in');
    seen.unobserve(entry.target);
  });
}, { rootMargin: '0px 0px -12% 0px' });
document.querySelectorAll('.reveal, .title, .draw-rule, .step').forEach((el) => seen.observe(el));

// Count-up stats
const counter = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    counter.unobserve(entry.target);
    if (calm) return;
    const el = entry.target;
    const end = +el.dataset.count;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min((now - start) / 1400, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(step);
    };
    el.textContent = '0';
    requestAnimationFrame(step);
  });
}, { threshold: .6 });
document.querySelectorAll('[data-count]').forEach((el) => counter.observe(el));

// Marquee rows drift in opposite directions and speed up while scrolling
const rows = [...document.querySelectorAll('.marquee')].map((row) => {
  const track = row.querySelector('.marquee__track');
  track.innerHTML += track.innerHTML; // second copy for a seamless loop
  track.querySelectorAll('.tile:nth-child(n+' + (track.children.length / 2 + 1) + ')').forEach((t) => t.setAttribute('aria-hidden', 'true'));
  return { track, dir: +row.dataset.dir, x: 0 };
});
const timeline = document.querySelector('.timeline');
let lastY = scrollY;
let boost = 0;
let prev = performance.now();
const frame = (now) => {
  const dt = Math.min(now - prev, 50) / 1000;
  prev = now;
  const dy = Math.abs(scrollY - lastY);
  lastY = scrollY;
  boost = Math.max(boost * 0.92, Math.min(dy * 8, 900));
  if (!calm) {
    rows.forEach((r) => {
      const half = r.track.scrollWidth / 2;
      r.x = (r.x - r.dir * (40 + boost) * dt) % half;
      if (r.x > 0) r.x -= half;
      r.track.style.transform = `translate3d(${r.x}px,0,0)`;
    });
  }
  // Timeline line fills as the list passes the middle of the screen
  const box = timeline.getBoundingClientRect();
  const p = Math.min(Math.max((innerHeight * 0.6 - box.top) / box.height, 0), 1);
  timeline.style.setProperty('--p', p.toFixed(3));
  requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
