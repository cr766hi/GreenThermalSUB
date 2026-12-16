/* ============================================================
   Green-Thermal Monitoring Surabaya Timur — latar.js
   Scrollytelling halaman "Latar Belakang":
   reveal, hitung angka, gunung es, batang perbandingan,
   dan kartu akar masalah yang bisa dibalik.
   ============================================================ */
(function () {
  'use strict';

  const page = document.getElementById('m0');
  if (!page) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const supportsIO = 'IntersectionObserver' in window;

  /* ---------- Format angka Indonesia ---------- */
  function formatAngka(value) {
    return Math.round(value).toLocaleString('id-ID');
  }

  /* ---------- Reveal elemen saat masuk layar ---------- */
  const revealEls = Array.prototype.slice.call(page.querySelectorAll('[data-lb-reveal]'));

  function revealAll() {
    revealEls.forEach(function (el) { el.classList.add('is-revealed'); });
  }

  if (supportsIO && !reduceMotion) {
    const revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-revealed');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

    revealEls.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealAll();
  }

  /* ---------- Angka menghitung naik saat terlihat ---------- */
  const counters = Array.prototype.slice.call(page.querySelectorAll('[data-lb-count]'));

  function animateCounter(el) {
    const target = parseFloat(el.dataset.lbCount);
    if (isNaN(target)) return;
    if (reduceMotion) {
      el.textContent = formatAngka(target);
      return;
    }

    const duration = 1200;
    const start = performance.now();

    function frame(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = formatAngka(target * eased);
      if (progress < 1) requestAnimationFrame(frame);
      else el.textContent = formatAngka(target);
    }

    requestAnimationFrame(frame);
  }

  if (counters.length) {
    if (supportsIO && !reduceMotion) {
      counters.forEach(function (el) { el.textContent = '0'; });

      const counterObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          animateCounter(entry.target);
          counterObserver.unobserve(entry.target);
        });
      }, { threshold: 0.5 });

      counters.forEach(function (el) { counterObserver.observe(el); });
    } else {
      counters.forEach(animateCounter);
    }
  }

  /* ---------- Gunung es: langkah mengikuti gulir ---------- */
  const scrolly = document.getElementById('lbIceScrolly');
  const stage = document.getElementById('lbIceStage');
  const steps = scrolly ? Array.prototype.slice.call(scrolly.querySelectorAll('[data-lb-step]')) : [];
  const iceCount = document.getElementById('lbIceCount');
  const iceProgress = document.getElementById('lbIceProgress');

  let activeStep = -1;

  function setActiveStep(index) {
    if (index === activeStep) return;
    activeStep = index;

    steps.forEach(function (step, i) {
      step.classList.toggle('is-active', i === index);
    });

    if (stage) {
      stage.classList.toggle('is-under', index >= 1);
      stage.classList.toggle('is-gap', index >= 2);
    }

    if (iceCount) {
      iceCount.textContent = '0' + (index + 1);
    }
  }

  function updateIce() {
    if (!scrolly || !stage) return;
    if (!page.classList.contains('is-active')) return;

    const vh = window.innerHeight || 900;
    const anchor = vh * 0.52;

    let index = 0;
    steps.forEach(function (step, i) {
      const rect = step.getBoundingClientRect();
      if (rect.top <= anchor) index = i;
    });

    setActiveStep(index);

    const rect = scrolly.getBoundingClientRect();
    const travel = rect.height - vh * 0.55;
    let progress = 0;
    if (travel > 0) {
      progress = (anchor - rect.top) / travel;
    }
    progress = Math.min(Math.max(progress, 0), 1);

    stage.style.setProperty('--ice', progress.toFixed(3));

    if (iceProgress) {
      iceProgress.style.width = (progress * 100).toFixed(2) + '%';
    }
  }

  let ticking = false;
  function requestIceUpdate() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      updateIce();
      ticking = false;
    });
  }

  if (scrolly && stage) {
    window.addEventListener('scroll', requestIceUpdate, { passive: true });
    window.addEventListener('resize', requestIceUpdate);

    document.addEventListener('gt:page', function (event) {
      if (event.detail && event.detail.page === 'm0') {
        requestAnimationFrame(updateIce);
      }
    });
  }

  /* ---------- Kartu akar masalah: balik ---------- */
  const flips = Array.prototype.slice.call(page.querySelectorAll('.lb-flip'));
  flips.forEach(function (card) {
    card.addEventListener('click', function () {
      const flipped = !card.classList.contains('is-flipped');
      card.classList.toggle('is-flipped', flipped);
      card.setAttribute('aria-pressed', flipped ? 'true' : 'false');
    });
  });

  /* ---------- Keadaan awal ---------- */
  updateIce();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { updateIce(); });
  }
})();
