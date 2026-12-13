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

  /* ---------- Swipers (vingervriendelijk) ---------- */
  if (window.Swiper) {
    new Swiper('.project-swiper', {
      slidesPerView: 1.15, spaceBetween: 16, grabCursor: true,
      pagination: { el: '.project-swiper .swiper-pagination', clickable: true },
      navigation: { nextEl: '.sw-next', prevEl: '.sw-prev' },
      breakpoints: { 640: { slidesPerView: 2.1, spaceBetween: 20 }, 1000: { slidesPerView: 3, spaceBetween: 24 } },
    });
    new Swiper('.review-swiper', {
      slidesPerView: 1.08, spaceBetween: 16, grabCursor: true, autoHeight: false,
      pagination: { el: '.review-swiper .swiper-pagination', clickable: true },
      breakpoints: { 820: { slidesPerView: 2, spaceBetween: 24 } },
    });
  }

  /* ---------- Duim-balk verbergen bij omlaag scrollen ---------- */
  const bar = document.querySelector('.thumb-bar');
  let lastY = window.scrollY;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    bar.classList.toggle('hide', y > lastY && y > 300);
    lastY = y;
  }, { passive: true });

  /* ---------- Tellers ---------- */
  const counters = document.querySelectorAll('.count');
  const setFinal = () => counters.forEach((c) => { c.textContent = c.dataset.to; });

  if (reduce || !window.gsap) { setFinal(); return; }

  /* ---------- Lenis smooth scroll ---------- */
  gsap.registerPlugin(ScrollTrigger);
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
    start: 'top 90%',
    onEnter: (els) => gsap.from(els, { y: 60, opacity: 0, rotateX: -12, transformOrigin: 'top center', duration: 0.9, stagger: 0.08, ease: 'power3.out' }),
    once: true,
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

  gsap.from('.contact-form', { y: 60, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.contact', start: 'top 75%' } });

  /* ---------- 3D tilt op kaarten (desktop) ---------- */
  if (!isMobile()) {
    document.querySelectorAll('.service-card, .stat-card').forEach((card) => {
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
