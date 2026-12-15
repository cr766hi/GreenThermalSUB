/* ============================================================
   Halaman Simulasi — "Jadi Operator DLH"
   Tiga ronde: Pasang Gateway, Atur Ambang Peringatan,
   Tentukan Prioritas RTH. Skor total maksimal 100.
   ============================================================ */
(function () {
  'use strict';

  /* ============================================================
     1. KONSTANTA DATA (konsisten dengan halaman lain)
     ============================================================ */
  const DATA = {
    kecamatan: {
      gubeng: { nama: 'Gubeng', humidex: 43.02, kepadatan: 16757, rth: 6 },
      tambaksari: { nama: 'Tambaksari', humidex: 42.13, kepadatan: 25309, rth: 4 },
      mulyorejo: { nama: 'Mulyorejo', humidex: 41.83, kepadatan: 5079, rth: 9 }
    },
    urutanSistem: ['tambaksari', 'gubeng', 'mulyorejo'],
    aturan: {
      humidex: 41,
      durasiJam: 3,
      ekstrem: 42.5,
      rthMin: 20,
      offlineMenit: 45,
      bateraiPersen: 30
    },
    bobot: { r1: 35, r2: 35, r3: 30 },
    gateway: { min: 3, maks: 4, jangkauan: 185, penaltiZona: 26, ambangKualitas: 11 },
    kurva: {
      mulaiJam: 6,
      selesaiJam: 18,
      langkahMenit: 15,
      /* Jangkar kurva harian Gubeng; puncak 43,02 pukul 14.00. */
      anchors: [
        [6, 29.8], [7, 31.6], [8, 34.2], [9, 37.3], [10, 39.9], [11, 41.2],
        [12, 42.15], [13, 42.75], [14, 43.02], [15, 42.35], [16, 40.5], [17, 37.6], [18, 33.8]
      ]
    }
  };

  /* 30 titik node pada peta skematik: 10 per kecamatan. */
  const NODES = [
    [95, 105], [140, 90], [200, 95], [245, 125], [120, 150], [175, 155], [230, 180], [95, 195], [150, 210], [210, 220],
    [345, 85], [400, 65], [460, 60], [525, 75], [570, 115], [345, 150], [400, 135], [475, 130], [545, 170], [430, 200],
    [225, 290], [280, 270], [335, 290], [390, 265], [450, 280], [510, 300], [250, 335], [320, 340], [390, 335], [475, 345]
  ];

  /* Zona penghalang bangunan (persegi panjang berotasi). */
  const ZONA = [
    { cx: 172, cy: 160, w: 112, h: 64, rot: -8 },
    { cx: 468, cy: 136, w: 122, h: 80, rot: 6 },
    { cx: 350, cy: 315, w: 112, h: 64, rot: -5 }
  ];

  const PETA = {
    lebar: 640,
    tinggi: 400,
    wilayah: [
      { id: 'gubeng', nama: 'Gubeng', blob: 'M54 130 C58 78 118 50 184 58 C244 66 292 98 288 154 C284 210 234 246 166 242 C102 238 48 192 54 130 Z', fill: '#cbe7d8', pill: [48, 54, 88] },
      { id: 'tambaksari', nama: 'Tambaksari', blob: 'M312 104 C318 54 388 24 462 32 C534 40 608 82 600 146 C592 204 522 232 444 226 C370 220 304 164 312 104 Z', fill: '#bfe1cf', pill: [314, 28, 112] },
      { id: 'mulyorejo', nama: 'Mulyorejo', blob: 'M186 300 C206 250 282 232 370 238 C452 244 548 260 558 310 C566 350 490 374 388 374 C290 374 170 350 186 300 Z', fill: '#d8eee2', pill: [460, 240, 98] }
    ]
  };

  const ICON = {
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8.3 12.2 2.5 2.5 4.9-5.2"/></svg>',
    warn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 3.5 19h17L12 3Z"/><path d="M12 9v4M12 16.5h.01"/></svg>',
    gateway: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 18 20H6L12 4Z"/><path d="M12 10v10M8 10a6 6 0 0 1 8 0"/></svg>',
    sliders: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h9M19 6h1M4 12h2M12 12h8M4 18h6M16 18h4"/><circle cx="16" cy="6" r="2.2"/><circle cx="9" cy="12" r="2.2"/><circle cx="13" cy="18" r="2.2"/></svg>',
    leaf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19C7 9 13 5 20 4c0 8-4 14-13 14"/><path d="M5 19c2-5 5-8 9-10"/></svg>'
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = function (value, decimals) {
    return Number(value).toLocaleString('id-ID', {
      minimumFractionDigits: decimals || 0,
      maximumFractionDigits: decimals || 0
    });
  };

  /* ============================================================
     2. STATE PERMAINAN
     ============================================================ */
  const state = {
    round: 0,
    gateways: [],
    selectedGw: null,
    r1: null,
    r2: null,
    r3: { order: ['gubeng', 'tambaksari', 'mulyorejo'] },
    scores: { r1: 0, r2: 0, r3: 0 }
  };

  /* ============================================================
     3. RONDE 1 — PASANG GATEWAY
     ============================================================ */
  const gwSvg = document.getElementById('gwMap');
  const r1 = {
    nodesLayer: null,
    gwLayer: null,
    drag: null,
    suppressClickUntil: 0
  };

  /* --- Geometri: rotasi persegi panjang & uji irisan segmen --- */
  function keLokal(p, z) {
    const a = -z.rot * Math.PI / 180;
    const dx = p.x - z.cx;
    const dy = p.y - z.cy;
    return { x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a) };
  }
  function titikDiZona(p, z) {
    const q = keLokal(p, z);
    return Math.abs(q.x) < z.w / 2 && Math.abs(q.y) < z.h / 2;
  }
  function segmenMemotongZona(a, b, z) {
    const A = keLokal(a, z);
    const B = keLokal(b, z);
    const hw = z.w / 2, hh = z.h / 2;
    let t0 = 0, t1 = 1;
    const dx = B.x - A.x, dy = B.y - A.y;
    function clip(p, q) {
      if (p === 0) return q >= 0;
      const r = q / p;
      if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
      else { if (r < t0) return false; if (r < t1) t1 = r; }
      return true;
    }
    return clip(-dx, A.x + hw) && clip(dx, hw - A.x) && clip(-dy, A.y + hh) && clip(dy, hh - A.y);
  }
  function jumlahZonaTertutup(g, n) {
    let count = 0;
    for (let i = 0; i < ZONA.length; i++) {
      const z = ZONA[i];
      if (titikDiZona(g, z) && titikDiZona(n, z)) continue; // keduanya di dalam zona yang sama
      if (segmenMemotongZona(g, n, z)) count++;
    }
    return count;
  }

  /* --- Model sinyal sederhana: jarak + zona penghalang --- */
  function hitungKualitas(g, n) {
    const titikNode = { x: n[0], y: n[1] };
    const dx = titikNode.x - g.x, dy = titikNode.y - g.y;
    const jarak = Math.sqrt(dx * dx + dy * dy);
    const zona = jumlahZonaTertutup(g, titikNode);
    return 100 - (jarak / DATA.gateway.jangkauan) * 100 - DATA.gateway.penaltiZona * zona;
  }
  function evaluasiJaringan(gateways) {
    const hasil = [];
    let connected = 0, weak = 0, lost = 0;
    for (let i = 0; i < NODES.length; i++) {
      const n = NODES[i];
      let terbaik = -Infinity;
      for (let j = 0; j < gateways.length; j++) {
        const q = hitungKualitas(gateways[j], n);
        if (q > terbaik) terbaik = q;
      }
      let status = 'lost';
      if (gateways.length > 0 && terbaik >= DATA.gateway.ambangKualitas) { status = 'ok'; connected++; }
      else if (gateways.length > 0 && terbaik >= 0) { status = 'weak'; weak++; }
      else { lost++; }
      hasil.push({ x: n[0], y: n[1], quality: terbaik, status: status });
    }
    const pdr = (connected / NODES.length) * 100;
    return { nodes: hasil, connected: connected, weak: weak, lost: lost, pdr: pdr };
  }
  function skorRonde1(pdr, jumlahGateway) {
    const penempatan = jumlahGateway >= DATA.gateway.min && jumlahGateway <= DATA.gateway.maks ? 15 : 0;
    let kinerja = 0;
    if (pdr >= 95) kinerja = 20;
    else if (pdr >= 90) kinerja = 12;
    else if (pdr >= 80) kinerja = 6;
    return { total: penempatan + kinerja, penempatan: penempatan, kinerja: kinerja, targetMet: pdr >= 95 };
  }

  /* --- Bangun peta statis (latar, blok kecamatan, zona) --- */
  function bangunPetaGateway() {
    const w = PETA.wilayah;
    let html = '';
    html += '<defs>';
    html += '<radialGradient id="simBg" cx="28%" cy="18%" r="95%"><stop offset="0" stop-color="#f4faf6"/><stop offset=".62" stop-color="#eaf4ee"/><stop offset="1" stop-color="#e0efe6"/></radialGradient>';
    html += '<pattern id="simDots" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.05" fill="#b9d5c5" opacity=".55"/></pattern>';
    html += '<pattern id="simHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="8" height="8" fill="#fff4ef" fill-opacity=".72"/><line x1="0" y1="0" x2="0" y2="8" stroke="#b93a2c" stroke-opacity=".42" stroke-width="2.2"/></pattern>';
    html += '<filter id="simBlobShadow" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="7" stdDeviation="7" flood-color="#0b2a20" flood-opacity=".13"/></filter>';
    html += '</defs>';
    html += '<rect width="640" height="400" fill="url(#simBg)"/><rect width="640" height="400" fill="url(#simDots)"/>';
    html += '<g fill="none" stroke="#c5ddd0" stroke-width="1.4" opacity=".7">';
    html += '<path d="M-10 46 C70 18 150 66 238 42 S410 8 510 36 S620 50 660 28"/>';
    html += '<path d="M-10 70 C82 42 156 88 246 64 S416 32 516 58 S622 72 660 52"/>';
    html += '<path d="M-10 358 C80 334 164 374 254 352 S420 326 520 350 S624 364 660 344"/>';
    html += '</g>';
    html += '<g filter="url(#simBlobShadow)">';
    w.forEach(function (wil) {
      html += '<path d="' + wil.blob + '" fill="' + wil.fill + '" stroke="#ffffff" stroke-width="3"/>';
    });
    html += '</g>';
    /* Label wilayah berbentuk pil putih agar tetap terbaca di atas node. */
    w.forEach(function (wil) {
      html += '<g><rect x="' + wil.pill[0] + '" y="' + wil.pill[1] + '" width="' + wil.pill[2] + '" height="28" rx="10" fill="#fffefa" fill-opacity=".93" stroke="#b9d8c7"/>';
      html += '<text x="' + (wil.pill[0] + 11) + '" y="' + (wil.pill[1] + 19) + '" class="sim-district-label">' + wil.nama + '</text></g>';
    });
    /* Zona penghalang bangunan */
    ZONA.forEach(function (z) {
      html += '<g transform="translate(' + z.cx + ' ' + z.cy + ') rotate(' + z.rot + ')">';
      html += '<rect x="' + (-z.w / 2) + '" y="' + (-z.h / 2) + '" width="' + z.w + '" height="' + z.h + '" rx="16" fill="url(#simHatch)" stroke="#a9483a" stroke-width="1.6" stroke-dasharray="5 4"/>';
      html += '</g>';
    });
    html += '<g id="simNodesLayer"></g><g id="simGwLayer"></g>';
    gwSvg.innerHTML = html;
    r1.nodesLayer = gwSvg.querySelector('#simNodesLayer');
    r1.gwLayer = gwSvg.querySelector('#simGwLayer');
  }

  function titikSVG(evt) {
    const pt = gwSvg.createSVGPoint();
    pt.x = evt.clientX; pt.y = evt.clientY;
    const ctm = gwSvg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const p = pt.matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  }
  function clampGateway(p) {
    return { x: Math.max(22, Math.min(618, p.x)), y: Math.max(22, Math.min(378, p.y)) };
  }

  function renderNodeGateway(evalResult) {
    if (!r1.nodesLayer) return;
    let html = '';
    for (let i = 0; i < evalResult.nodes.length; i++) {
      const n = evalResult.nodes[i];
      const cls = 'sim-node is-' + n.status + (n.status !== 'ok' ? ' is-pulse' : '');
      html += '<g class="' + cls + '" transform="translate(' + n.x + ' ' + n.y + ')"><circle class="node-halo" r="8.6"/><circle class="node-core" r="4.1"/></g>';
    }
    r1.nodesLayer.innerHTML = html;
  }

  function renderGatewayLayer(draggingIndex) {
    if (!r1.gwLayer) return;
    let html = '';
    for (let i = 0; i < state.gateways.length; i++) {
      const g = state.gateways[i];
      const cls = 'gw-group' + (state.selectedGw === i ? ' is-selected' : '') + (draggingIndex === i ? ' is-dragging' : '');
      html += '<g class="' + cls + '" data-gw="' + i + '" transform="translate(' + g.x.toFixed(1) + ' ' + g.y.toFixed(1) + ')">';
      html += '<circle class="gw-hit" r="25"/>';
      html += '<circle class="gw-halo" r="20"/>';
      html += '<circle class="gw-body" r="14.5"/>';
      html += '<path class="gw-icon" d="M0 -7.5 5.4 6.5H-5.4L0 -7.5Z M0 -3v9.5 M-8 1a11 11 0 0 1 16 0"/>';
      html += '<circle class="gw-num-bg" cx="12" cy="-12" r="7.4"/>';
      html += '<text class="gw-num" x="12" y="-8.8">' + (i + 1) + '</text>';
      html += '</g>';
    }
    r1.gwLayer.innerHTML = html;
  }

  function renderDaftarGateway() {
    const list = document.getElementById('gwList');
    const pips = document.querySelectorAll('#gwPips i');
    if (!list) return;
    if (state.gateways.length === 0) {
      list.innerHTML = '<span class="gw-empty">Belum ada gateway. Klik area peta untuk mulai.</span>';
    } else {
      list.innerHTML = state.gateways.map(function (g, i) {
        return '<span class="gw-chip' + (state.selectedGw === i ? ' is-selected' : '') + '" data-chip="' + i + '" role="button" tabindex="0" aria-label="Pilih gateway ' + (i + 1) + '">Gateway ' + (i + 1) + '<button type="button" data-remove="' + i + '" aria-label="Hapus gateway ' + (i + 1) + '">&times;</button></span>';
      }).join('');
    }
    pips.forEach(function (pip, i) { pip.classList.toggle('is-on', i < state.gateways.length); });
  }

  /* Perbarui seluruh tampilan Ronde 1 setelah gateway berubah. */
  function perbaruiRonde1(draggingIndex) {
    const hasil = evaluasiJaringan(state.gateways);
    const jumlah = state.gateways.length;
    const pdr = hasil.pdr;
    const pct = pdr.toFixed(1);

    renderNodeGateway(hasil);
    renderGatewayLayer(draggingIndex);
    renderDaftarGateway();

    /* Gauge PDR */
    const gauge = document.getElementById('pdrGauge');
    const ring = document.getElementById('pdrRing');
    const pdrValue = document.getElementById('pdrValue');
    const pdrCount = document.getElementById('pdrCount');
    const targetBadge = document.getElementById('pdrTarget');
    const C = 2 * Math.PI * 50;
    if (ring) {
      ring.style.strokeDasharray = C.toFixed(2);
      ring.style.strokeDashoffset = (C * (1 - pdr / 100)).toFixed(2);
    }
    if (pdrValue) pdrValue.textContent = fmt(pdr, 1) + '%';
    if (pdrCount) pdrCount.textContent = hasil.connected + ' dari 30 node terhubung' + (hasil.weak ? ' · ' + hasil.weak + ' sinyal lemah' : '');
    if (gauge) gauge.classList.toggle('is-met', pdr >= 95);
    if (targetBadge) {
      targetBadge.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/></svg>Target ≥ 95%' + (pdr >= 95 ? ' tercapai' : '');
    }

    /* Jumlah gateway & tombol lanjut */
    const gwCount = document.getElementById('gwCount');
    const hint = document.getElementById('gwHint');
    const nextBtn = document.getElementById('r1NextBtn');
    if (gwCount) gwCount.textContent = jumlah + ' / ' + DATA.gateway.maks;
    if (hint) {
      hint.classList.toggle('is-warn', jumlah < DATA.gateway.min);
      if (jumlah === 0) hint.textContent = 'Minimal 3 gateway untuk melanjutkan.';
      else if (jumlah === 1) hint.textContent = 'Kurang 2 gateway lagi. Geser gateway untuk mengatur posisi.';
      else if (jumlah === 2) hint.textContent = 'Kurang 1 gateway lagi untuk membuka tombol lanjut.';
      else if (jumlah === 3) hint.textContent = 'Sudah bisa lanjut, atau tambah 1 gateway lagi (maksimal 4).';
      else hint.textContent = 'Gateway maksimal terpasang. Geser untuk mengoptimalkan PDR.';
    }
    if (nextBtn) nextBtn.disabled = jumlah < DATA.gateway.min;
  }

  function pilihGateway(index) {
    state.selectedGw = index;
    perbaruiRonde1(r1.drag && r1.drag.moved ? r1.drag.index : undefined);
  }
  function hapusGateway(index) {
    if (index < 0 || index >= state.gateways.length) return;
    state.gateways.splice(index, 1);
    if (state.selectedGw === index) state.selectedGw = state.gateways.length ? Math.min(index, state.gateways.length - 1) : null;
    else if (state.selectedGw !== null && state.selectedGw > index) state.selectedGw--;
    perbaruiRonde1();
  }

  function inisialisasiRonde1() {
    bangunPetaGateway();

    gwSvg.addEventListener('click', function (evt) {
      if (performance.now() < r1.suppressClickUntil) return;
      if (evt.target.closest && evt.target.closest('.gw-group')) return;
      if (state.gateways.length >= DATA.gateway.maks) {
        if (window.GT) window.GT.showToast('Maksimal 4 gateway. Geser gateway yang ada atau hapus salah satunya.', 'info');
        return;
      }
      const p = clampGateway(titikSVG(evt));
      state.gateways.push(p);
      state.selectedGw = state.gateways.length - 1;
      perbaruiRonde1();
    });

    gwSvg.addEventListener('pointerdown', function (evt) {
      const group = evt.target.closest ? evt.target.closest('.gw-group') : null;
      if (!group) return;
      evt.preventDefault();
      const index = parseInt(group.dataset.gw, 10);
      state.selectedGw = index;
      r1.drag = { index: index, pointerId: evt.pointerId, startX: evt.clientX, startY: evt.clientY, moved: false };
      try { gwSvg.setPointerCapture(evt.pointerId); } catch (err) { /* abaikan */ }
      perbaruiRonde1();
    });

    gwSvg.addEventListener('pointermove', function (evt) {
      if (!r1.drag || evt.pointerId !== r1.drag.pointerId) return;
      const dx = evt.clientX - r1.drag.startX;
      const dy = evt.clientY - r1.drag.startY;
      if (!r1.drag.moved && Math.sqrt(dx * dx + dy * dy) < 3) return;
      r1.drag.moved = true;
      evt.preventDefault();
      const p = clampGateway(titikSVG(evt));
      state.gateways[r1.drag.index] = p;
      perbaruiRonde1(r1.drag.index);
    });

    function selesaiDrag(evt) {
      if (!r1.drag || evt.pointerId !== r1.drag.pointerId) return;
      const sudahPindah = r1.drag.moved;
      try { if (gwSvg.hasPointerCapture(evt.pointerId)) gwSvg.releasePointerCapture(evt.pointerId); } catch (err) { /* abaikan */ }
      r1.drag = null;
      if (sudahPindah) r1.suppressClickUntil = performance.now() + 140;
      perbaruiRonde1();
    }
    gwSvg.addEventListener('pointerup', selesaiDrag);
    gwSvg.addEventListener('pointercancel', selesaiDrag);

    /* Daftar gateway: pilih, hapus, atau fokus keyboard */
    const list = document.getElementById('gwList');
    list.addEventListener('click', function (evt) {
      const removeBtn = evt.target.closest('[data-remove]');
      if (removeBtn) {
        evt.stopPropagation();
        hapusGateway(parseInt(removeBtn.dataset.remove, 10));
        return;
      }
      const chip = evt.target.closest('[data-chip]');
      if (chip) pilihGateway(parseInt(chip.dataset.chip, 10));
    });
    list.addEventListener('keydown', function (evt) {
      const chip = evt.target.closest('[data-chip]');
      if (chip && (evt.key === 'Enter' || evt.key === ' ')) {
        evt.preventDefault();
        pilihGateway(parseInt(chip.dataset.chip, 10));
      }
    });

    /* Alternatif keyboard pada peta: Enter menaruh, panah menggeser, Delete menghapus. */
    gwSvg.addEventListener('keydown', function (evt) {
      const posisiAwal = [{ x: 150, y: 130 }, { x: 505, y: 100 }, { x: 390, y: 248 }, { x: 530, y: 170 }];
      if (evt.key === 'Enter' || evt.key === ' ') {
        evt.preventDefault();
        if (state.gateways.length >= DATA.gateway.maks) return;
        state.gateways.push(posisiAwal[state.gateways.length]);
        state.selectedGw = state.gateways.length - 1;
        perbaruiRonde1();
        return;
      }
      if (evt.key === 'Delete' || evt.key === 'Backspace') {
        if (state.selectedGw !== null) { evt.preventDefault(); hapusGateway(state.selectedGw); }
        return;
      }
      const arah = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[evt.key];
      if (!arah || state.gateways.length === 0) return;
      evt.preventDefault();
      const idx = state.selectedGw !== null ? state.selectedGw : state.gateways.length - 1;
      const langkah = evt.shiftKey ? 16 : 6;
      const g = state.gateways[idx];
      state.gateways[idx] = clampGateway({ x: g.x + arah[0] * langkah, y: g.y + arah[1] * langkah });
      state.selectedGw = idx;
      perbaruiRonde1();
    });

    /* Tombol kunci Ronde 1 */
    document.getElementById('r1NextBtn').addEventListener('click', function () {
      if (state.gateways.length < DATA.gateway.min) return;
      const hasil = evaluasiJaringan(state.gateways);
      const skor = skorRonde1(hasil.pdr, state.gateways.length);
      state.r1 = {
        pdr: hasil.pdr,
        connected: hasil.connected,
        weak: hasil.weak,
        lost: hasil.lost,
        gateways: state.gateways.length,
        score: skor.total,
        targetMet: skor.targetMet,
        penempatan: skor.penempatan,
        kinerja: skor.kinerja
      };
      state.scores.r1 = skor.total;
      perbaruiSkor();
      bukaHasilRonde1();
    });
  }

  function bukaHasilRonde1() {
    const r = state.r1;
    const pdrTeks = fmt(r.pdr, 1) + '%';
    const ikon = r.targetMet ? 'result-ico--ok' : 'result-ico--warn';
    const judul = r.targetMet ? 'Jaringan andal!' : 'Jaringan belum andal';
    let lead;
    if (r.targetMet) {
      lead = 'PDR total ' + pdrTeks + ' melampaui target ≥ 95%. ' + r.connected + ' dari 30 node terhubung' + (r.weak ? ', ' + r.weak + ' node masih bersinyal lemah.' : '.');
    } else {
      lead = 'PDR total ' + pdrTeks + ' masih di bawah target ≥ 95%. Zona bangunan padat meredam sinyal LoRa; dekatkan gateway ke area padat atau tambahkan gateway keempat.';
    }
    const html =
      '<div class="result">' +
        '<div class="result-top">' +
          '<span class="result-ico ' + ikon + '" aria-hidden="true">' + (r.targetMet ? ICON.check : ICON.warn) + '</span>' +
          '<div><small>Ronde 1 selesai</small><h3 id="simModalTitle">' + judul + '</h3></div>' +
          '<span class="result-score"><b>' + r.score + '</b><span>/ ' + DATA.bobot.r1 + '</span></span>' +
        '</div>' +
        '<p class="result-lead">' + lead + '</p>' +
        '<div class="result-stats">' +
          '<div><small>PDR total</small><b>' + pdrTeks + '</b><span class="' + (r.targetMet ? 'is-ok' : 'is-bad') + '">Target ≥ 95% ' + (r.targetMet ? 'tercapai' : 'belum tercapai') + '</span></div>' +
          '<div><small>Gateway terpasang</small><b>' + r.gateways + ' / 4</b><span>' + (r.gateways === 4 ? 'Termasuk gateway cadangan' : 'Satu ruang gateway masih tersedia') + '</span></div>' +
          '<div><small>Node terhubung</small><b>' + r.connected + ' / 30</b><span>' + (r.lost ? r.lost + ' node tidak terhubung' : (r.weak ? r.weak + ' node bersinyal lemah' : 'Semua node terhubung')) + '</span></div>' +
        '</div>' +
        '<div class="result-note"><b>Skor Ronde 1:</b> ' + r.penempatan + ' poin penempatan gateway + ' + r.kinerja + ' poin kinerja PDR. Gateway yang dekat dengan permukiman padat dan tidak terhalang bangunan menjaga packet delivery ratio tetap tinggi.</div>' +
        '<div class="result-actions"><button class="btn-game btn-game--primary" type="button" data-modal-next>Lanjut ke Ronde 2<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>' +
      '</div>';
    bukaModal(html, function () { tutupModal(); masukRonde(2); });
  }

  /* ============================================================
     4. RONDE 2 — ATUR AMBANG PERINGATAN
     ============================================================ */
  const SERI_HARIAN = buatSeriHarian();

  /* Kurva 15-menitan 06.00–18.00 dengan interpolasi kosinus antarjangkar. */
  function buatSeriHarian() {
    const anchors = DATA.kurva.anchors;
    const langkah = DATA.kurva.langkahMenit / 60;
    const jumlah = Math.round((DATA.kurva.selesaiJam - DATA.kurva.mulaiJam) / langkah);
    const out = [];
    for (let i = 0; i <= jumlah; i++) {
      const t = DATA.kurva.mulaiJam + i * langkah;
      let k = 0;
      while (k < anchors.length - 2 && t > anchors[k + 1][0]) k++;
      const t0 = anchors[k][0], v0 = anchors[k][1];
      const t1 = anchors[k + 1][0], v1 = anchors[k + 1][1];
      const u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
      const h = v0 + (v1 - v0) * (0.5 - 0.5 * Math.cos(Math.PI * u));
      out.push({ t: t, h: Math.round(h * 100) / 100 });
    }
    const puncak = out.findIndex(function (s) { return Math.abs(s.t - 14) < 0.001; });
    if (puncak >= 0) out[puncak].h = DATA.kecamatan.gubeng.humidex; // 43,02
    return out;
  }

  /* Model peringatan: aktif bila Humidex > ambang selama `durasi` jam
     berturut-turut; pesan dikirim tiap 15 menit selama status aktif. */
  function simulasiPeringatan(threshold, durasiJam) {
    const seri = SERI_HARIAN;
    const n = durasiJam * 4;
    const active = new Array(seri.length).fill(false);
    let alerts = 0;
    for (let i = 0; i < seri.length; i++) {
      let kondisi = false;
      if (i >= n - 1) {
        kondisi = true;
        for (let j = i - n + 1; j <= i; j++) {
          if (!(seri[j].h > threshold)) { kondisi = false; break; }
        }
      }
      active[i] = kondisi;
      if (kondisi) alerts++;
    }

    /* Jendela peringatan aktif (indeks sampel menyatu). */
    const windows = [];
    let w = null;
    for (let i = 0; i < seri.length; i++) {
      if (active[i]) { if (!w) { w = { a: i, b: i }; windows.push(w); } else w.b = i; }
      else w = null;
    }

    /* Episode panas ekstrem: rentang kontigu Humidex > 42,5. */
    const episodes = [];
    let ep = null;
    for (let i = 0; i < seri.length; i++) {
      if (seri[i].h > DATA.aturan.ekstrem) {
        if (!ep) { ep = { a: i, b: i, caught: false }; episodes.push(ep); }
        else ep.b = i;
        if (active[i]) ep.caught = true;
      } else ep = null;
    }
    let missed = 0;
    episodes.forEach(function (e) { if (!e.caught) missed++; });

    const fatigue = alerts <= 6 ? 'Rendah' : (alerts <= 14 ? 'Sedang' : 'Tinggi');
    const safety = missed === 0 ? 20 : 0;
    const efficiency = missed === 0 ? (fatigue === 'Rendah' ? 15 : (fatigue === 'Sedang' ? 8 : 0)) : 0;

    return {
      threshold: threshold, duration: durasiJam, alerts: alerts, active: active,
      windows: windows, episodes: episodes, missed: missed, fatigue: fatigue,
      safety: safety, efficiency: efficiency, score: safety + efficiency
    };
  }

  function renderGrafikR2(sim) {
    const svg = document.getElementById('r2Chart');
    if (!svg) return;
    const W = 620, x0 = 46, x1 = 602, y0 = 24, y1 = 286, baseY = 308;
    const xOfT = function (t) { return x0 + ((t - 6) / 12) * (x1 - x0); };
    const yOfH = function (h) { return y1 - ((h - 30) / 15) * (y1 - y0); };
    const pt = function (t, h) { return xOfT(t).toFixed(1) + ',' + yOfH(h).toFixed(1); };

    const titikKurva = SERI_HARIAN.map(function (s) { return pt(s.t, s.h); }).join(' ');
    let area = 'M ' + x0 + ' ' + y1 + ' L ' + SERI_HARIAN.map(function (s) { return pt(s.t, s.h); }).join(' L ') + ' L ' + x1 + ' ' + y1 + ' Z';

    const tinggiEkstrem = yOfH(DATA.aturan.ekstrem);
    let h = '';
    h += '<defs>';
    h += '<linearGradient id="r2AreaGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b93a2c" stop-opacity=".2"/><stop offset=".5" stop-color="#cf8a24" stop-opacity=".08"/><stop offset="1" stop-color="#d2951b" stop-opacity=".02"/></linearGradient>';
    h += '<linearGradient id="r2StrokeGrad" gradientUnits="userSpaceOnUse" x1="0" y1="' + yOfH(39).toFixed(1) + '" x2="0" y2="' + yOfH(43.2).toFixed(1) + '"><stop offset="0" stop-color="#d2951b"/><stop offset=".45" stop-color="#c7791f"/><stop offset=".75" stop-color="#b93a2c"/><stop offset="1" stop-color="#9c2b1f"/></linearGradient>';
    h += '<pattern id="r2Hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="7" height="7" fill="#b93a2c" fill-opacity=".16"/><line x1="0" y1="0" x2="0" y2="7" stroke="#b93a2c" stroke-opacity=".55" stroke-width="2"/></pattern>';
    h += '</defs>';

    h += '<rect width="' + W + '" height="330" fill="#fffefa"/>';
    /* Pita panas ekstrem > 42,5 */
    h += '<rect x="' + x0 + '" y="' + y0 + '" width="' + (x1 - x0) + '" height="' + (tinggiEkstrem - y0).toFixed(1) + '" fill="#fbe5e1" opacity=".72"/>';
    h += '<text x="' + (x0 + 8) + '" y="' + (y0 + 13) + '" font-size="9.2" font-weight="700" fill="#94281d">Panas ekstrem &gt; 42,5</text>';

    /* Jendela peringatan aktif (hijau = status sistem) */
    sim.windows.forEach(function (win) {
      const tA = Math.max(6, 6 + (win.a - 0.5) * 0.25);
      const tB = Math.min(18, 6 + (win.b + 0.5) * 0.25);
      const xa = xOfT(tA), xb = xOfT(tB);
      h += '<rect x="' + xa.toFixed(1) + '" y="' + y0 + '" width="' + (xb - xa).toFixed(1) + '" height="' + (y1 - y0) + '" fill="#227a58" opacity=".10"/>';
      h += '<rect x="' + xa.toFixed(1) + '" y="' + (y1 - 5) + '" width="' + (xb - xa).toFixed(1) + '" height="5" rx="2.5" fill="#2b916a"/>';
    });

    /* Garis bantu horizontal */
    [[45, '#dbe7e0', '#586f65', '45'], [42.5, '#e9b4ac', '#94281d', '42,5'], [40, '#e0eae4', '#586f65', '40'], [35, '#e0eae4', '#586f65', '35'], [30, '#cfdcd3', '#586f65', '30']].forEach(function (g) {
      const y = yOfH(g[0]);
      h += '<line x1="' + x0 + '" y1="' + y.toFixed(1) + '" x2="' + x1 + '" y2="' + y.toFixed(1) + '" stroke="' + g[1] + '" stroke-width="1"' + (g[0] === 42.5 ? ' stroke-dasharray="3 3"' : '') + '/>';
      h += '<text x="' + (x0 - 8) + '" y="' + (y + 3.2).toFixed(1) + '" font-size="9.6" font-weight="600" fill="' + g[2] + '" text-anchor="end">' + g[3] + '</text>';
    });

    /* Area & kurva Humidex */
    h += '<path d="' + area + '" fill="url(#r2AreaGrad)"/>';
    h += '<polyline points="' + titikKurva + '" fill="none" stroke="url(#r2StrokeGrad)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>';

    /* Penanda jam & puncak */
    for (let i = 0; i <= 48; i += 4) {
      const s = SERI_HARIAN[i];
      h += '<circle cx="' + xOfT(s.t).toFixed(1) + '" cy="' + yOfH(s.h).toFixed(1) + '" r="2.9" fill="#fffefa" stroke="#a9621a" stroke-width="1.8"/>';
    }
    const puncak = SERI_HARIAN[32];
    h += '<circle cx="' + xOfT(puncak.t).toFixed(1) + '" cy="' + yOfH(puncak.h).toFixed(1) + '" r="8" fill="#b93a2c" opacity=".16"/>';
    h += '<circle cx="' + xOfT(puncak.t).toFixed(1) + '" cy="' + yOfH(puncak.h).toFixed(1) + '" r="4.2" fill="#fffefa" stroke="#b93a2c" stroke-width="2.6"/>';

    /* Episode panas ekstrem yang terlewat */
    sim.episodes.forEach(function (e) {
      if (e.caught) return;
      const tA = Math.max(6, 6 + (e.a - 0.5) * 0.25);
      const tB = Math.min(18, 6 + (e.b + 0.5) * 0.25);
      const xa = xOfT(tA), xb = xOfT(tB);
      h += '<rect x="' + xa.toFixed(1) + '" y="' + y0 + '" width="' + (xb - xa).toFixed(1) + '" height="' + (tinggiEkstrem - y0).toFixed(1) + '" fill="url(#r2Hatch)" stroke="#b93a2c" stroke-width="1.2" stroke-dasharray="4 3"/>';
      h += '<text x="' + ((xa + xb) / 2).toFixed(1) + '" y="' + (y0 + 28) + '" font-size="8.4" font-weight="800" fill="#8f241b" text-anchor="middle" letter-spacing=".06em">TERLEWAT</text>';
    });

    /* Garis ambang pilihan pemain */
    const thrY = yOfH(sim.threshold);
    h += '<line x1="' + x0 + '" y1="' + thrY.toFixed(1) + '" x2="' + x1 + '" y2="' + thrY.toFixed(1) + '" stroke="#0b2a20" stroke-width="1.8" stroke-dasharray="6 4"/>';
    const chipW = 94, chipH = 20;
    const chipX = x1 - chipW, chipY = (thrY - 23 < 6) ? thrY + 7 : thrY - 23;
    h += '<rect x="' + chipX + '" y="' + chipY.toFixed(1) + '" width="' + chipW + '" height="' + chipH + '" rx="9" fill="#0b2a20"/>';
    h += '<text x="' + (chipX + chipW / 2) + '" y="' + (chipY + 13.6).toFixed(1) + '" font-size="9.8" font-weight="700" fill="#ffffff" text-anchor="middle">Ambang ' + fmt(sim.threshold, 1) + '</text>';

    /* Sumbu waktu */
    for (let t = 6; t <= 18; t += 2) {
      const x = xOfT(t);
      h += '<line x1="' + x.toFixed(1) + '" y1="' + y1 + '" x2="' + x.toFixed(1) + '" y2="' + (y1 + 4) + '" stroke="#b9cbc0" stroke-width="1.4"/>';
      h += '<text x="' + x.toFixed(1) + '" y="' + baseY + '" font-size="9.8" font-weight="600" fill="#586f65" text-anchor="middle">' + String(t).padStart(2, '0') + '.00</text>';
    }
    svg.innerHTML = h;
  }

  function perbaruiRonde2() {
    const thrInput = document.getElementById('r2Threshold');
    const durInput = document.getElementById('r2Duration');
    if (!thrInput || !durInput) return;
    const threshold = parseFloat(thrInput.value);
    const duration = parseInt(durInput.value, 10);

    /* Isi track slider mengikuti nilai */
    thrInput.style.setProperty('--fill', ((threshold - 38) / (45 - 38) * 100).toFixed(1) + '%');
    durInput.style.setProperty('--fill', ((duration - 1) / (5 - 1) * 100).toFixed(1) + '%');

    document.getElementById('r2ThresholdOut').textContent = fmt(threshold, 1);
    document.getElementById('r2DurationOut').textContent = duration + ' jam';

    const sim = simulasiPeringatan(threshold, duration);
    state.r2 = sim;

    document.getElementById('r2Alerts').textContent = sim.alerts;
    document.getElementById('r2Missed').textContent = sim.missed;

    const fatigueEl = document.getElementById('r2Fatigue');
    const meter = document.querySelector('.fatigue-meter');
    const note = document.getElementById('r2FatigueNote');
    const level = sim.fatigue === 'Rendah' ? 'low' : (sim.fatigue === 'Sedang' ? 'mid' : 'high');
    fatigueEl.textContent = sim.fatigue;
    fatigueEl.className = 'fatigue-badge is-' + level;
    meter.className = 'fatigue-meter is-' + level;
    if (sim.fatigue === 'Rendah') note.textContent = sim.alerts === 0 ? 'Tidak ada peringatan aktif' : 'Peringatan aktif singkat';
    else if (sim.fatigue === 'Sedang') note.textContent = 'Mulai mengganggu perhatian';
    else note.textContent = 'Terlalu sering — berisiko diabaikan';

    renderGrafikR2(sim);
  }

  function inisialisasiRonde2() {
    ['r2Threshold', 'r2Duration'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', perbaruiRonde2);
    });
    document.getElementById('r2NextBtn').addEventListener('click', function () {
      if (!state.r2) return;
      state.scores.r2 = state.r2.score;
      perbaruiSkor();
      bukaHasilRonde2();
    });
  }

  function bukaHasilRonde2() {
    const s = state.r2;
    let ikon, judul, lead;
    if (s.missed === 0 && s.fatigue === 'Rendah') {
      ikon = 'result-ico--ok'; judul = 'Kalibrasi tepat!';
      lead = 'Peringatan menangkap seluruh kejadian panas ekstrem tanpa membanjiri petugas dengan pesan berulang.';
    } else if (s.missed === 0) {
      ikon = 'result-ico--ok'; judul = 'Panas ekstrem tertangkap';
      lead = 'Tidak ada kejadian panas ekstrem yang terlewat, tetapi peringatan masih cukup sering sehingga berisiko menimbulkan kelelahan peringatan.';
    } else {
      ikon = 'result-ico--bad'; judul = 'Ada panas ekstrem yang terlewat';
      lead = 'Ambang atau durasi terlalu tinggi sehingga sistem tidak sempat mengirim peringatan saat episode panas ekstrem berlangsung.';
    }
    const fatigueClass = s.fatigue === 'Rendah' ? 'is-low' : (s.fatigue === 'Sedang' ? 'is-mid' : 'is-high');
    const alertNote = s.alerts === 0 ? 'Tidak ada peringatan aktif sepanjang hari' : 'Dikirim saat kondisi terpenuhi, lalu tiap 15 menit selama aktif';
    const html =
      '<div class="result">' +
        '<div class="result-top">' +
          '<span class="result-ico ' + ikon + '" aria-hidden="true">' + (s.missed === 0 ? ICON.check : ICON.warn) + '</span>' +
          '<div><small>Ronde 2 selesai</small><h3 id="simModalTitle">' + judul + '</h3></div>' +
          '<span class="result-score"><b>' + s.score + '</b><span>/ ' + DATA.bobot.r2 + '</span></span>' +
        '</div>' +
        '<p class="result-lead">' + lead + '</p>' +
        '<div class="result-stats">' +
          '<div><small>Peringatan terkirim</small><b>' + s.alerts + ' pesan</b><span>' + alertNote + '</span></div>' +
          '<div><small>Panas ekstrem terlewat</small><b>' + s.missed + ' dari ' + s.episodes.length + '</b><span class="' + (s.missed === 0 ? 'is-ok' : 'is-bad') + '">' + (s.missed === 0 ? 'Tertangkap oleh peringatan' : 'Tanpa peringatan aktif') + '</span></div>' +
          '<div><small>Kelelahan peringatan</small><b><span class="fatigue-badge ' + fatigueClass + '">' + s.fatigue + '</span></b><span>Ambang ' + fmt(s.threshold, 1) + ' · ' + s.duration + ' jam berturut-turut</span></div>' +
        '</div>' +
        '<div class="result-note result-note--warm"><b>Catatan evaluasi:</b> ambang 41 berpotensi aktif hampir setiap hari sehingga perlu ambang bertingkat saat evaluasi. Skor Ronde 2 = ' + s.safety + ' poin keselamatan (panas ekstrem tertangkap) + ' + s.efficiency + ' poin efisiensi peringatan.</div>' +
        '<div class="result-actions"><button class="btn-game btn-game--primary" type="button" data-modal-next>Lanjut ke Ronde 3<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>' +
      '</div>';
    bukaModal(html, function () { tutupModal(); masukRonde(3); });
  }

  /* ============================================================
     5. RONDE 3 — TENTUKAN PRIORITAS RTH
     ============================================================ */
  let r3DragIndex = null;

  function kartuRonde3(id, index) {
    const k = DATA.kecamatan[id];
    const rank = index + 1;
    const kekurangan = DATA.aturan.rthMin - k.rth;
    const barWidth = Math.max(4, Math.min(100, (k.rth / DATA.aturan.rthMin) * 100));
    const naikNonaktif = index === 0 ? ' disabled' : '';
    const turunNonaktif = index === 2 ? ' disabled' : '';
    return (
      '<article class="r3-card" draggable="true" data-kec="' + id + '">' +
        '<div class="r3-card-top">' +
          '<span class="rank-pill rank-pill--' + rank + '"><i>' + rank + '</i>Prioritas ' + rank + '</span>' +
          '<span class="drag-handle" title="Geser kartu untuk memindahkan" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg></span>' +
        '</div>' +
        '<h3 class="r3-name">' + k.nama + '</h3>' +
        '<p class="r3-sub">Memenuhi kriteria penandaan</p>' +
        '<dl class="r3-stats">' +
          '<div><dt>Kepadatan</dt><dd>' + fmt(k.kepadatan, 0) + ' <small>jiwa/km²</small></dd></div>' +
          '<div><dt>Humidex siang</dt><dd class="is-hot">' + fmt(k.humidex, 2) + '</dd></div>' +
          '<div><dt>RTH publik <em>(ilustrasi)</em></dt><dd>' + k.rth + '%</dd></div>' +
        '</dl>' +
        '<div class="rth-block">' +
          '<div class="rth-top"><span>RTH publik terhadap acuan 20%</span><b>Kurang ' + kekurangan + ' poin</b></div>' +
          '<div class="rth-track" aria-hidden="true"><i style="width:' + barWidth.toFixed(1) + '%"></i></div>' +
        '</div>' +
        '<div class="r3-checks">' +
          '<span class="crit-check"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.2 4.2L19 6.8"/></svg>RTH &lt; 20%</span>' +
          '<span class="crit-check"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.2 4.2L19 6.8"/></svg>Humidex &gt; 41</span>' +
        '</div>' +
        '<div class="r3-controls">' +
          '<button class="icon-btn" type="button" data-move="up" data-id="' + id + '" aria-label="Naikkan ' + k.nama + '"' + naikNonaktif + '><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 14 6-6 6 6"/></svg>Naik</button>' +
          '<button class="icon-btn" type="button" data-move="down" data-id="' + id + '" aria-label="Turunkan ' + k.nama + '"' + turunNonaktif + '><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 10 6 6 6-6"/></svg>Turun</button>' +
        '</div>' +
      '</article>'
    );
  }

  function renderRonde3() {
    const wrap = document.getElementById('r3Cards');
    if (!wrap) return;
    wrap.innerHTML = state.r3.order.map(function (id, index) { return kartuRonde3(id, index); }).join('');
  }

  function pindahUrutan(id, arah) {
    const from = state.r3.order.indexOf(id);
    const to = from + arah;
    if (from < 0 || to < 0 || to >= state.r3.order.length) return;
    state.r3.order.splice(from, 1);
    state.r3.order.splice(to, 0, id);
    renderRonde3();
    const target = document.querySelector('.r3-card[data-kec="' + id + '"] [data-move="' + (arah < 0 ? 'up' : 'down') + '"]');
    if (target && !target.disabled) target.focus();
    else {
      const other = document.querySelector('.r3-card[data-kec="' + id + '"] [data-move="' + (arah < 0 ? 'down' : 'up') + '"]');
      if (other) other.focus();
    }
  }

  function inisialisasiRonde3() {
    const wrap = document.getElementById('r3Cards');
    if (!wrap) return;

    wrap.addEventListener('click', function (evt) {
      const btn = evt.target.closest('[data-move]');
      if (!btn) return;
      pindahUrutan(btn.dataset.id, btn.dataset.move === 'up' ? -1 : 1);
    });

    wrap.addEventListener('dragstart', function (evt) {
      const card = evt.target.closest('.r3-card');
      if (!card) return;
      r3DragIndex = state.r3.order.indexOf(card.dataset.kec);
      evt.dataTransfer.effectAllowed = 'move';
      try { evt.dataTransfer.setData('text/plain', card.dataset.kec); } catch (err) { /* abaikan */ }
      requestAnimationFrame(function () { card.classList.add('is-dragging'); });
    });
    wrap.addEventListener('dragover', function (evt) {
      if (r3DragIndex === null) return;
      evt.preventDefault();
      evt.dataTransfer.dropEffect = 'move';
      const over = evt.target.closest('.r3-card');
      Array.prototype.forEach.call(wrap.children, function (c) {
        c.classList.toggle('is-drag-over', c === over && state.r3.order.indexOf(c.dataset.kec) !== r3DragIndex);
      });
    });
    wrap.addEventListener('dragleave', function (evt) {
      if (!wrap.contains(evt.relatedTarget)) {
        Array.prototype.forEach.call(wrap.children, function (c) { c.classList.remove('is-drag-over'); });
      }
    });
    wrap.addEventListener('drop', function (evt) {
      if (r3DragIndex === null) return;
      evt.preventDefault();
      const over = evt.target.closest('.r3-card');
      if (over) {
        const from = r3DragIndex;
        const to = state.r3.order.indexOf(over.dataset.kec);
        if (to >= 0 && from !== to) {
          const moved = state.r3.order.splice(from, 1)[0];
          state.r3.order.splice(to, 0, moved);
        }
      }
      r3DragIndex = null;
      renderRonde3();
    });
    wrap.addEventListener('dragend', function () {
      r3DragIndex = null;
      Array.prototype.forEach.call(wrap.children, function (c) { c.classList.remove('is-dragging', 'is-drag-over'); });
    });

    document.getElementById('r3NextBtn').addEventListener('click', function () {
      const order = state.r3.order.slice();
      let correct = 0;
      order.forEach(function (id, i) { if (id === DATA.urutanSistem[i]) correct++; });
      state.r3.result = { order: order, correct: correct, score: correct * 10 };
      state.scores.r3 = correct * 10;
      perbaruiSkor();
      bukaHasilRonde3();
    });
  }

  function bukaHasilRonde3() {
    const res = state.r3.result;
    const names = function (id) { return DATA.kecamatan[id].nama; };
    const pillsSendiri = res.order.map(function (id, i) {
      const ok = id === DATA.urutanSistem[i];
      return '<span class="order-pill ' + (ok ? 'ok' : 'bad') + '"><i>' + (i + 1) + '</i>' + names(id) + '</span>';
    }).join('');
    const pillsSistem = DATA.urutanSistem.map(function (id, i) {
      return '<span class="order-pill ok"><i>' + (i + 1) + '</i>' + names(id) + '</span>';
    }).join('');

    let ikon, judul, lead;
    if (res.score === 30) { ikon = 'result-ico--ok'; judul = 'Urutan prioritas tepat!'; lead = 'Ketiga kecamatan sudah berada di posisi yang sesuai dengan aturan penandaan.'; }
    else if (res.score === 20) { ikon = 'result-ico--warn'; judul = 'Hampir tepat!'; lead = 'Dua dari tiga posisi sudah benar. Periksa kembali peran kepadatan dan kekurangan RTH.'; }
    else if (res.score === 10) { ikon = 'result-ico--warn'; judul = 'Masih ada yang tertukar'; lead = 'Baru satu posisi yang tepat. Ingat, Humidex hanya ambang kriteria, bukan dasar peringkat.'; }
    else { ikon = 'result-ico--bad'; judul = 'Urutan prioritas terbalik'; lead = 'Humidex tertinggi bukan berarti prioritas pertama. Urutan ditentukan oleh kepadatan dan besarnya kekurangan RTH.'; }

    const alasan = [
      ['Tambaksari', 'Prioritas 1', 'kepadatan tertinggi (25.309 jiwa/km²) dan RTH publik terendah (4%, kekurangan 16 poin dari 20%).'],
      ['Gubeng', 'Prioritas 2', 'kepadatan 16.757 jiwa/km² dan RTH publik 6% (kekurangan 14 poin), meski Humidex siangnya tertinggi (43,02).'],
      ['Mulyorejo', 'Prioritas 3', 'kepadatan terendah (5.079 jiwa/km²) dan RTH publik 9% (kekurangan 11 poin).']
    ];
    const htmlAlasan = alasan.map(function (a, i) {
      return '<li><span class="reason-rank">' + (i + 1) + '</span><p><b>' + a[0] + ' — ' + a[1] + ':</b> ' + a[2] + '</p></li>';
    }).join('');

    const html =
      '<div class="result">' +
        '<div class="result-top">' +
          '<span class="result-ico ' + ikon + '" aria-hidden="true">' + (res.score === 30 ? ICON.check : ICON.warn) + '</span>' +
          '<div><small>Ronde 3 selesai</small><h3 id="simModalTitle">' + judul + '</h3></div>' +
          '<span class="result-score"><b>' + res.score + '</b><span>/ ' + DATA.bobot.r3 + '</span></span>' +
        '</div>' +
        '<p class="result-lead">' + lead + ' (' + res.correct + ' dari 3 posisi tepat, masing-masing 10 poin.)</p>' +
        '<div class="compare">' +
          '<div><small>Urutanmu</small><div class="order-line">' + pillsSendiri + '</div></div>' +
          '<div><small>Urutan sistem</small><div class="order-line">' + pillsSistem + '</div></div>' +
        '</div>' +
        '<ul class="reason-list">' + htmlAlasan + '</ul>' +
        '<div class="result-note"><b>Aturan penandaan:</b> ketiganya memenuhi RTH publik &lt; 20% dan Humidex &gt; 41. Urutan ditentukan oleh kepadatan dan besarnya kekurangan RTH; Humidex hanya ambang, bukan dasar peringkat. Skor Ronde 3 murni berdasarkan aturan penandaan, bukan perkiraan penurunan Humidex akibat penambahan RTH.</div>' +
        '<div class="result-actions"><button class="btn-game btn-game--primary" type="button" data-modal-next>Lihat skor total<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>' +
      '</div>';
    bukaModal(html, function () { tutupModal(); tampilkanLayarAkhir(); });
  }

  /* ============================================================
     6. LAYAR AKHIR & RINGKASAN
     ============================================================ */
  function kartuRingkasan(ikon, ronde, judul, skor, maks, baris) {
    return (
      '<article class="sum-card">' +
        '<div class="sum-head">' +
          '<span class="sum-ico" aria-hidden="true">' + ikon + '</span>' +
          '<div><small>Ronde ' + ronde + '</small><h3>' + judul + '</h3></div>' +
          '<b class="sum-score">' + skor + '<span>/' + maks + '</span></b>' +
        '</div>' +
        '<ul class="sum-list">' + baris.map(function (b) { return '<li>' + b + '</li>'; }).join('') + '</ul>' +
      '</article>'
    );
  }

  function tampilkanLayarAkhir() {
    const total = state.scores.r1 + state.scores.r2 + state.scores.r3;
    const r1s = state.r1, r2s = state.r2, r3s = state.r3.result;
    const pdrTeks = fmt(r1s.pdr, 1) + '%';

    document.getElementById('gamePlay').hidden = true;
    const finalEl = document.getElementById('gameFinal');
    finalEl.hidden = false;

    /* Judul & narasi sesuai capaian */
    let judul = 'Calon Operator DLH', lead = 'Setiap keputusan punya pelajaran. Coba lagi untuk mempertajam insting operatormu.';
    if (total >= 85) { judul = 'Operator DLH Handal'; lead = 'Keputusanmu menjaga jaringan tetap andal, peringatan tetap tajam, dan prioritas RTH tepat sasaran.'; }
    else if (total >= 65) { judul = 'Operator DLH Sigap'; lead = 'Kerja bagus! Masih ada ruang untuk mempertajam keputusan di ronde berikutnya.'; }
    document.getElementById('finalTitle').textContent = judul;
    document.getElementById('finalLead').textContent = lead;

    /* Ringkasan tiga ronde */
    const ringkasan =
      kartuRingkasan(ICON.gateway, 1, 'Pasang Gateway', state.scores.r1, DATA.bobot.r1, [
        '<b>' + r1s.gateways + ' gateway</b> terpasang untuk 30 node sensor.',
        'PDR total <b>' + pdrTeks + '</b> — target ≥ 95% ' + (r1s.targetMet ? 'tercapai' : 'belum tercapai') + '.',
        'Keterhubungan: <b>' + r1s.connected + ' / 30 node</b>' + (r1s.weak ? ' · ' + r1s.weak + ' sinyal lemah' : '') + '.'
      ]) +
      kartuRingkasan(ICON.sliders, 2, 'Atur Ambang Peringatan', state.scores.r2, DATA.bobot.r2, [
        'Ambang <b>' + fmt(r2s.threshold, 1) + '</b> selama <b>' + r2s.duration + ' jam</b> berturut-turut.',
        '<b>' + r2s.alerts + ' peringatan</b> terkirim · <b>' + r2s.missed + '</b> panas ekstrem terlewat.',
        'Kelelahan peringatan: <b>' + r2s.fatigue + '</b>.'
      ]) +
      kartuRingkasan(ICON.leaf, 3, 'Tentukan Prioritas RTH', state.scores.r3, DATA.bobot.r3, [
        'Urutanmu: <b>' + r3s.order.map(function (id) { return DATA.kecamatan[id].nama; }).join(', ') + '</b>.',
        'Urutan sistem: <b>Tambaksari, Gubeng, Mulyorejo</b>.',
        '<b>' + r3s.correct + ' dari 3 posisi</b> tepat sesuai aturan penandaan.'
      ]);
    document.getElementById('finalSummary').innerHTML = ringkasan;

    /* Animasi skor total + cincin */
    const scoreEl = document.getElementById('finalScore');
    const ring = document.getElementById('finalRing');
    const C = 2 * Math.PI * 58;
    if (ring) {
      ring.style.strokeDasharray = C.toFixed(2);
      ring.style.strokeDashoffset = C.toFixed(2);
    }
    function setRing(val) {
      if (ring) ring.style.strokeDashoffset = (C * (1 - val / 100)).toFixed(2);
    }
    if (reduceMotion) {
      scoreEl.textContent = total;
      setRing(total);
    } else {
      const durasi = 950, mulai = performance.now();
      requestAnimationFrame(function langkah(now) {
        const p = Math.min((now - mulai) / durasi, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        scoreEl.textContent = Math.round(total * eased);
        setRing(total * eased);
        if (p < 1) requestAnimationFrame(langkah);
        else { scoreEl.textContent = total; setRing(total); }
      });
    }
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  /* ============================================================
     7. MODAL, NAVIGASI RONDE, RESET, DAN INISIALISASI
     ============================================================ */
  const modalEl = document.getElementById('simModal');
  const modalCard = modalEl ? modalEl.querySelector('.sim-modal-card') : null;
  const modalContent = document.getElementById('simModalContent');
  let aksiModal = null;

  function bukaModal(html, onNext) {
    if (!modalEl) return;
    modalContent.innerHTML = html;
    modalEl.hidden = false;
    aksiModal = onNext || null;
    document.body.style.overflow = 'hidden';
    const btn = modalContent.querySelector('[data-modal-next]');
    if (btn) btn.addEventListener('click', function () {
      const aksi = aksiModal;
      if (aksi) aksi();
    });
    requestAnimationFrame(function () {
      const fokus = modalContent.querySelector('[data-modal-next]') || modalCard;
      if (fokus) fokus.focus();
    });
  }
  function tutupModal() {
    if (!modalEl) return;
    modalEl.hidden = true;
    modalContent.innerHTML = '';
    aksiModal = null;
    document.body.style.overflow = '';
  }
  /* Perangkap fokus sederhana selama modal hasil terbuka. */
  document.addEventListener('keydown', function (evt) {
    if (modalEl.hidden || evt.key !== 'Tab') return;
    const fokusable = modalCard.querySelectorAll('button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (!fokusable.length) return;
    const pertama = fokusable[0], terakhir = fokusable[fokusable.length - 1];
    if (evt.shiftKey && document.activeElement === pertama) { evt.preventDefault(); terakhir.focus(); }
    else if (!evt.shiftKey && document.activeElement === terakhir) { evt.preventDefault(); pertama.focus(); }
  });

  function perbaruiSkor() {
    const total = state.scores.r1 + state.scores.r2 + state.scores.r3;
    const el = document.getElementById('gameScore');
    if (el) el.textContent = total;
  }

  function perbaruiProgres(ronde) {
    document.querySelectorAll('.gp-step').forEach(function (step) {
      const n = parseInt(step.dataset.step, 10);
      step.classList.toggle('is-active', n === ronde);
      step.classList.toggle('is-done', n < ronde);
    });
    document.querySelectorAll('.gp-line').forEach(function (line, i) {
      line.classList.toggle('is-done', i < ronde - 1);
    });
  }

  function masukRonde(ronde) {
    state.round = ronde;
    document.getElementById('gameStart').hidden = true;
    document.getElementById('gameFinal').hidden = true;
    document.getElementById('gamePlay').hidden = false;
    document.querySelectorAll('.round-panel').forEach(function (panel) {
      panel.hidden = panel.id !== 'round' + ronde;
    });
    perbaruiProgres(ronde);
    perbaruiSkor();
    if (ronde === 1) perbaruiRonde1();
    if (ronde === 2) perbaruiRonde2();
    if (ronde === 3) renderRonde3();
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  function resetState() {
    state.round = 0;
    state.gateways = [];
    state.selectedGw = null;
    state.r1 = null;
    state.r2 = null;
    state.r3 = { order: ['gubeng', 'tambaksari', 'mulyorejo'] };
    state.scores = { r1: 0, r2: 0, r3: 0 };
    r1.drag = null;
    r1.suppressClickUntil = 0;
    r3DragIndex = null;
    const thr = document.getElementById('r2Threshold');
    const dur = document.getElementById('r2Duration');
    if (thr) thr.value = String(DATA.aturan.humidex);
    if (dur) dur.value = String(DATA.aturan.durasiJam);
    perbaruiSkor();
    perbaruiProgres(0);
  }

  function mulaiPermainan() {
    resetState();
    masukRonde(1);
  }

  function inisialisasi() {
    inisialisasiRonde1();
    inisialisasiRonde2();
    inisialisasiRonde3();
    resetState();
    perbaruiRonde1();
    perbaruiRonde2();
    renderRonde3();

    document.getElementById('gameStartBtn').addEventListener('click', mulaiPermainan);
    document.getElementById('gameResetBtn').addEventListener('click', function () {
      mulaiPermainan();
      if (window.GT) window.GT.showToast('Permainan diulang dari Ronde 1.', 'info');
    });
    document.getElementById('gameAgainBtn').addEventListener('click', function () {
      mulaiPermainan();
      if (window.GT) window.GT.showToast('Simulasi baru dimulai. Selamat bertugas!', 'ok');
    });
    document.getElementById('finalDashboardBtn').addEventListener('click', function () {
      if (window.GT) window.GT.goToPage('m1');
    });

    /* Bila pengguna berpindah halaman saat modal terbuka, tutup modal. */
    document.addEventListener('gt:page', function (evt) {
      if (evt.detail && evt.detail.page !== 'm6' && !modalEl.hidden) tutupModal();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inisialisasi);
  else inisialisasi();
})();
