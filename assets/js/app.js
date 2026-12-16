/* ============================================================
   Green-Thermal Monitoring Surabaya Timur — app.js
   Navigasi antarmuka, animasi angka KPI, dan interaksi mockup.
   ============================================================ */
(function () {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Util format angka Indonesia ---------- */
  function formatAngka(value, decimals) {
    return Number(value).toLocaleString('id-ID', {
      minimumFractionDigits: decimals || 0,
      maximumFractionDigits: decimals || 0
    });
  }

  /* ---------- Toast ---------- */
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  const toastIcons = {
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
    ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8.3 12.2 2.5 2.5 4.9-5.2"/></svg>',
    warn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 3.5 19h17L12 3Z"/><path d="M12 9v4M12 16.5h.01"/></svg>'
  };
  function showToast(message, type) {
    if (!toastEl) return;
    const kind = toastIcons[type] ? type : 'info';
    toastEl.innerHTML = toastIcons[kind] + '<span></span>';
    toastEl.querySelector('span').textContent = message;
    toastEl.classList.add('is-on');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove('is-on'); }, 3400);
  }

  /* ---------- Navigasi halaman ---------- */
  const navItems = Array.prototype.slice.call(document.querySelectorAll('.nav-item'));
  const pages = Array.prototype.slice.call(document.querySelectorAll('.page'));
  const pageTitle = document.getElementById('pageTitle');
  const pageKicker = document.getElementById('pageKicker');

  function goToPage(pageId) {
    if (!pageId) return;
    const trigger = navItems.find(function (item) { return item.dataset.page === pageId; });
    if (!trigger) return;

    navItems.forEach(function (item) {
      const active = item === trigger;
      item.classList.toggle('is-active', active);
      if (active) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    });

    pages.forEach(function (page) {
      const active = page.id === pageId;
      page.classList.toggle('is-active', active);
      page.setAttribute('aria-hidden', active ? 'false' : 'true');
    });

    if (pageTitle) pageTitle.textContent = trigger.dataset.title || trigger.textContent.trim();
    if (pageKicker) pageKicker.textContent = trigger.dataset.kicker || '';

    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    document.dispatchEvent(new CustomEvent('gt:page', { detail: { page: pageId } }));
  }

  navItems.forEach(function (item) {
    item.addEventListener('click', function () { goToPage(item.dataset.page); });
  });

  document.querySelectorAll('[data-nav]').forEach(function (link) {
    link.addEventListener('click', function (event) {
      event.preventDefault();
      goToPage(link.dataset.nav);
    });
  });

  /* ---------- Animasi angka KPI ---------- */
  function animateCounter(el) {
    const target = parseFloat(el.dataset.count);
    if (isNaN(target)) return;
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const suffix = el.dataset.suffix || '';
    const finalText = formatAngka(target, decimals) + suffix;

    if (reduceMotion) { el.textContent = finalText; return; }

    const duration = 1050;
    const start = performance.now();
    function frame(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = formatAngka(target * eased, decimals) + suffix;
      if (progress < 1) requestAnimationFrame(frame);
      else el.textContent = finalText;
    }
    requestAnimationFrame(frame);
  }
  document.querySelectorAll('[data-count]').forEach(animateCounter);

  /* ---------- Tab tren 24 jam (mockup) ---------- */
  const tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      if (tab.dataset.period === '24 jam') {
        tabs.forEach(function (t) {
          const on = t === tab;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        showToast('Menampilkan tren Humidex 24 jam (data ilustrasi).', 'info');
      } else {
        showToast('Mockup ini hanya memuat data ilustrasi tren 24 jam untuk periode ' + tab.dataset.period + '.', 'info');
      }
    });
  });

  /* ---------- Tombol unduh (mockup, tanpa berkas nyata) ---------- */
  document.querySelectorAll('[data-download]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      showToast('Mockup: berkas "' + btn.dataset.download + '" tidak diunduh karena data masih ilustrasi.', 'info');
    });
  });

  /* ---------- Salin contoh permintaan API ---------- */
  const copyBtn = document.querySelector('[data-copy-api]');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      const code = document.querySelector('.code-block code');
      if (!code) return;
      const text = code.textContent;
      function done(ok) { showToast(ok ? 'Contoh permintaan API disalin ke papan klip.' : 'Gagal menyalin. Silakan pilih teks secara manual.', ok ? 'ok' : 'warn'); }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); });
      } else {
        done(fallbackCopy(text));
      }
    });
  }
  function fallbackCopy(text) {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(area);
      return ok;
    } catch (err) { return false; }
  }

  /* ---------- Pengaturan: simpan sementara (mockup) ---------- */
  const saveBtn = document.getElementById('saveSettings');
  const saveHint = document.getElementById('saveHint');
  const settingInputs = document.querySelectorAll('[data-setting]');
  settingInputs.forEach(function (input) {
    input.addEventListener('input', function () {
      if (saveHint) {
        saveHint.textContent = 'Perubahan belum disimpan';
        saveHint.classList.remove('is-saved');
      }
    });
  });
  if (saveBtn) {
    saveBtn.addEventListener('click', function () {
      if (saveHint) {
        saveHint.textContent = 'Tersimpan sementara di mockup ini';
        saveHint.classList.add('is-saved');
      }
      showToast('Perubahan pengaturan disimpan sementara pada tampilan mockup ini.', 'ok');
    });
  }

  /* ---------- API kecil untuk skrip Simulasi ---------- */
  window.GT = {
    goToPage: goToPage,
    showToast: showToast,
    formatAngka: formatAngka,
    reduceMotion: reduceMotion
  };
})();
