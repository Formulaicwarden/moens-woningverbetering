(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = () => window.matchMedia('(max-width: 820px)').matches;

  /* ---------- Mockup-labels aan/uit ---------- */
  const toggle = document.querySelector('.mockup-toggle');
  document.addEventListener('keydown', (e) => {
    if (e.key === 'l' && document.body.classList.contains('clean')) {
      document.body.classList.remove('clean');
      toggle.setAttribute('aria-pressed', 'true');
    }
  });
  toggle.addEventListener('click', () => {
    document.body.classList.add('clean');
    toggle.setAttribute('aria-pressed', 'false');
  });

  /* ---------- Mobiel menu ---------- */
  const menuBtn = document.querySelector('.menu-btn');
  const menu = document.getElementById('mobile-menu');
  const setMenu = (open) => {
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Menu sluiten' : 'Menu openen');
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
    if (open && !reduce && window.gsap) {
      gsap.fromTo(menu.querySelectorAll('nav a, .btn'), { y: 40, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.06, duration: 0.5, ease: 'power3.out' });
    }
    if (open) menu.querySelector('a').focus();
  };
  menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });

  /* ---------- Projecten-swiper + sleepbare tijdlijn ---------- */
  if (window.Swiper) {
    const sw = new Swiper('.project-swiper', {
      slidesPerView: 1.15, spaceBetween: 16, grabCursor: true, speed: 500,
      breakpoints: { 640: { slidesPerView: 2.1, spaceBetween: 20 }, 1000: { slidesPerView: 3, spaceBetween: 24 } },
    });
    const scrub = document.querySelector('.scrub');
    const track = scrub.querySelector('.scrub-track');
    const fill = scrub.querySelector('.scrub-fill');
    const cur = scrub.querySelector('.scrub-cur');
    const total = sw.slides.length;
    scrub.querySelector('.scrub-total').textContent = String(total).padStart(2, '0');
    const pad = (n) => String(n).padStart(2, '0');
    const render = (p) => {
      p = Math.min(1, Math.max(0, p || 0));
      fill.style.width = (p * 100) + '%';
      scrub.setAttribute('aria-valuenow', Math.round(p * 100));
      cur.textContent = pad(Math.min(total, Math.round(p * (total - 1)) + 1));
    };
    render(0);
    sw.on('progress', (_, p) => render(p));
    sw.on('setTranslate', () => render(sw.progress));

    const toProgress = (x) => {
      const r = track.getBoundingClientRect();
      return Math.min(1, Math.max(0, (x - r.left) / r.width));
    };
    let dragging = false;
    scrub.addEventListener('pointerdown', (e) => {
      dragging = true; scrub.classList.add('dragging'); scrub.setPointerCapture(e.pointerId);
      sw.setProgress(toProgress(e.clientX), 300);
    });
    scrub.addEventListener('pointermove', (e) => { if (dragging) sw.setProgress(toProgress(e.clientX), 0); });
    const end = () => {
      if (!dragging) return;
      dragging = false; scrub.classList.remove('dragging');
      // snap naar dichtstbijzijnde project
      sw.slideTo(Math.round(sw.progress * (sw.snapGrid.length - 1)), 400);
    };
    scrub.addEventListener('pointerup', end);
    scrub.addEventListener('pointercancel', end);
    scrub.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { sw.slideNext(); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { sw.slidePrev(); e.preventDefault(); }
    });
  }

  /* ---------- Dienstkaarten: zachte gloed volgt muis/vinger, vult in ~4 s; klik = offerte ---------- */
  const typeSelect = document.getElementById('f-type');
  const FILL_MS = 4000;
  const touchMode = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  const FILL_MS_TOUCH = 2200;
  // vingerpositie blijven volgen, ook tijdens het scrollen (passief, dus scrollen hapert niet)
  let finger = null;
  if (touchMode) {
    const track = (e) => {
      const t = e.touches[0]; if (!t) return;
      finger = { x: t.clientX, y: t.clientY };
    };
    addEventListener('touchstart', track, { passive: true });
    addEventListener('touchmove', track, { passive: true });
    addEventListener('touchend', () => { finger = null; }, { passive: true });
    addEventListener('touchcancel', () => { finger = null; }, { passive: true });
  }
  document.querySelectorAll('.service-card').forEach((card) => {
    const st = { x: 0, y: 0, tx: 0, ty: 0, r: 0, t: 0, on: false, raf: 0, last: 0, scroll: false };
    const local = (e) => { const b = card.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const tick = (now) => {
      const dt = Math.min(64, now - (st.last || now)); st.last = now;
      const b = card.getBoundingClientRect();
      if (st.scroll) {
        const fx = finger ? finger.x : b.left + b.width * 0.5;
        const fy = finger ? finger.y : innerHeight * 0.5;
        st.tx = Math.min(b.width, Math.max(0, fx - b.left));
        st.ty = Math.min(b.height, Math.max(0, fy - b.top));
      }
      const maxR = Math.hypot(b.width, b.height) * 2;
      // volgen met vertraging
      const k = 1 - Math.pow(0.0025, dt / 1000);
      st.x += (st.tx - st.x) * k; st.y += (st.ty - st.y) * k;
      // groeien terwijl je erop blijft, terugtrekken als je weggaat
      if (st.scroll) {
        // telefoon: vulling hangt af van hoe dicht de kaart bij het midden van het scherm is,
        // zodat de kleur tijdens het scrollen meeloopt
        const d = Math.abs(b.top + b.height / 2 - innerHeight / 2) / (innerHeight * 0.5);
        const target = st.on ? Math.min(1, Math.max(0, (0.55 - d) / 0.35)) : 0;
        st.t += (target - st.t) * (1 - Math.pow(0.04, dt / 1000));
        if (st.t < 0.002 && !st.on) st.t = 0;
      } else {
        st.t = st.on ? Math.min(1, st.t + dt / FILL_MS) : Math.max(0, st.t - dt / 700);
      }
      const e = Math.pow(st.t, 2.5); // begint rustig, versnelt pas later
      st.r = 70 * Math.min(1, st.t * 5) + e * maxR;
      if (!st.on && st.t === 0) st.r = 0;
      card.style.setProperty('--x', st.x + 'px');
      card.style.setProperty('--y', st.y + 'px');
      card.style.setProperty('--r', st.r + 'px');
      const tp = Math.min(1, Math.max(0, (st.t - 0.3) / 0.45));
      card.style.setProperty('--p', (tp * 100).toFixed(1) + '%');
      card.classList.toggle('fill', st.t > 0.8);
      if (st.on || st.t > 0) st.raf = requestAnimationFrame(tick); else { st.raf = 0; st.last = 0; }
    };
    const start = (e) => {
      const [x, y] = local(e);
      if (st.t === 0) { st.x = x; st.y = y; }
      st.tx = x; st.ty = y; st.on = true;
      if (!st.raf) st.raf = requestAnimationFrame(tick);
    };
    const move = (e) => { const [x, y] = local(e); st.tx = x; st.ty = y; };
    const stop = () => { st.on = false; if (!st.raf) st.raf = requestAnimationFrame(tick); };

    card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') start(e); });
    card.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') move(e); });
    card.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') stop(); });
    // telefoon: kaart kleurt mee tijdens het scrollen zodra hij midden in beeld komt (geen aanraking nodig)
    if (touchMode && 'IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          const b = card.getBoundingClientRect();
          st.scroll = true;
          start({ clientX: b.left + b.width / 2, clientY: innerHeight / 2 });
        } else stop();
      }, { rootMargin: '0px' }).observe(card);
    }
    card.addEventListener('contextmenu', (e) => e.preventDefault());
    card.addEventListener('click', () => {
      const opt = [...typeSelect.options].find((o) => o.text === card.dataset.type);
      if (opt) typeSelect.value = opt.value;
      typeSelect.classList.remove('flash'); void typeSelect.offsetWidth; typeSelect.classList.add('flash');
      stop();
    });
  });

  /* ---------- Duim-balk verbergen bij omlaag scrollen ---------- */
  const bar = document.querySelector('.thumb-bar');
  let lastY = window.scrollY;
  // alleen verbergen bij een duidelijke beweging omlaag, terug bij een duidelijke beweging omhoog (geen geflikker)
  let acc = 0;
  window.addEventListener('scroll', () => {
    const y = window.scrollY; const dy = y - lastY; lastY = y;
    acc = Math.sign(dy) === Math.sign(acc) ? acc + dy : dy;
    if (acc > 120 && y > 400) bar.classList.add('hide');
    else if (acc < -60 || y < 200) bar.classList.remove('hide');
  }, { passive: true });

  /* ---------- Tellers ---------- */
  const counters = document.querySelectorAll('.count');
  const setFinal = () => counters.forEach((c) => { c.textContent = c.dataset.to; });

  if (reduce || !window.gsap) { setFinal(); return; }

  /* ---------- Lenis smooth scroll ---------- */
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: -80 });
    });
  });

  /* ---------- Hero intro ---------- */
  const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
  tl.from('.hero-title .line > span', { yPercent: 110, duration: 1.1, stagger: 0.1 })
    .from('.hl::after', {}, 0)
    .from('.hero .reveal', { y: 24, opacity: 0, duration: 0.8, stagger: 0.08 }, '-=0.7')
    .from('.photo-hero', { clipPath: 'inset(100% 0 0 0 round 28px)', duration: 1.2, ease: 'expo.out' }, 0.2)
    .from('.stat-card', { y: 40, opacity: 0, scale: 0.9, duration: 0.8, stagger: 0.12, ease: 'back.out(1.6)' }, '-=0.6')
    .add(() => {
      counters.forEach((c) => {
        const obj = { v: 0 };
        gsap.to(obj, { v: +c.dataset.to, duration: 1.6, ease: 'power2.out', onUpdate: () => { c.textContent = Math.round(obj.v); } });
      });
    }, '-=0.6');

  // markeerstreep onder "vakkundig"
  const hl = document.querySelector('.hl');
  hl.style.setProperty('--s', 0);
  gsap.fromTo(hl, { '--s': 0 }, { '--s': 1, duration: 0.8, delay: 0.9, ease: 'power3.inOut' });
  const style = document.createElement('style');
  style.textContent = '.hl::after{transform:scaleX(var(--s,1))}';
  document.head.appendChild(style);

  /* ---------- Parallax op foto's ---------- */
  gsap.utils.toArray('[data-parallax]').forEach((el) => {
    gsap.to(el, { yPercent: -8, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ---------- Koppen en blokken laten opkomen ---------- */
  gsap.utils.toArray('section:not(.hero) .reveal').forEach((el) => {
    gsap.from(el, { y: 40, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
  });

  ScrollTrigger.batch('.service-card', {
    start: 'top 92%', once: true,
    onEnter: (els) => gsap.from(els, { y: 40, opacity: 0, duration: 0.8, stagger: 0.06, ease: 'power3.out', clearProps: 'transform,opacity' }),
  });

  gsap.from('.project', { x: 80, opacity: 0, duration: 1, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.projects', start: 'top 75%' } });

  /* ---------- Werkwijze: lijn tekent mee met scrollen (mobiel) ---------- */
  ScrollTrigger.matchMedia({
    '(max-width: 820px)': () => {
      const line = document.querySelector('.steps-line line');
      gsap.fromTo(line, { attr: { y2: 0 } }, { attr: { y2: 100 }, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 70%', end: 'bottom 70%', scrub: true } });
      gsap.utils.toArray('.step').forEach((s) => {
        gsap.from(s, { x: 30, opacity: 0, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: s, start: 'top 80%' } });
      });
    },
    '(min-width: 821px)': () => {
      gsap.from('.step', { y: 50, opacity: 0, duration: 0.8, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: '.steps', start: 'top 80%' } });
    },
  });

  /* ---------- Reviews: kaarten vallen schuin op hun plek ---------- */
  gsap.from('.score-big', { yPercent: 40, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.reviews', start: 'top 70%' } });
  gsap.utils.toArray('.review').forEach((el, i) => {
    gsap.from(el, { y: 120, rotate: i % 2 ? 8 : -8, opacity: 0, duration: 1.1, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 92%' } });
  });
  gsap.to('.quote-mark', { yPercent: -30, rotate: -8, ease: 'none', scrollTrigger: { trigger: '.reviews', start: 'top bottom', end: 'bottom top', scrub: true } });

  /* ---------- Footer: foto schuift mee, inhoud komt op ---------- */
  gsap.to('.footer-photo', { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.footer-card', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  gsap.from('.footer-cta > *', { y: 30, opacity: 0, stagger: 0.1, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.footer-cta', start: 'top 85%' } });
  gsap.from('.notch', { x: -30, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.footer-frame', start: 'top 90%' } });

  gsap.from('.contact-form', { y: 60, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.contact', start: 'top 75%' } });

  /* ---------- 3D tilt op kaarten (desktop) ---------- */
  if (!isMobile()) {
    document.querySelectorAll('.stat-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(card, { rotateY: x * 10, rotateX: -y * 10, transformPerspective: 700, duration: 0.4, ease: 'power2.out' });
      });
      card.addEventListener('pointerleave', () => gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.6, ease: 'power3.out' }));
    });
  }
})();
