/* ============================================================
   Green-Thermal Monitoring Surabaya Timur — peta.js
   Dua peta Leaflet untuk halaman "Peta & Sensor":
   (1) lokasi Humidex per kecamatan,
   (2) sebaran node sensor + ringkasan & tabel per kecamatan.
   Batas kecamatan: surabaya-district-boundaries.js (Satu Data
   Surabaya 2026). Semua nilai titik/node masih ilustrasi.
   ============================================================ */
(function () {
  'use strict';

  const humidexContainer = document.getElementById('humidexMap');
  const sensorContainer = document.getElementById('sensorMap');
  if (!humidexContainer && !sensorContainer) return;

  function formatHumidex(value) {
    return Number(value).toLocaleString('id-ID', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1
    });
  }

  /* ---------------- Data ilustrasi ---------------- */

  const places = [
    { name: 'Gubeng', value: 43.0, lat: -7.274, lng: 112.748, color: '#b93a2c', ink: '#ffffff' },
    { name: 'Tambaksari', value: 42.1, lat: -7.246, lng: 112.769, color: '#b95414', ink: '#ffffff' },
    { name: 'Mulyorejo', value: 41.8, lat: -7.266, lng: 112.783, color: '#e2a92b', ink: '#3a2a05' }
  ];

  const byName = {};
  places.forEach(function (place) { byName[place.name] = place; });

  const sensorNodes = {
    Gubeng: [
      { id: 'G-01', location: 'Taman', humidex: 41.7, battery: 86, status: 'online', lat: -7.275, lng: 112.752 },
      { id: 'G-03', location: 'Tiang jalan', humidex: 43.0, battery: 71, status: 'alarm', lat: -7.281, lng: 112.755 },
      { id: 'G-06', location: 'Tiang jalan', humidex: 41.9, battery: 82, status: 'online', lat: -7.268, lng: 112.771 }
    ],
    Tambaksari: [
      { id: 'T-01', location: 'Taman', humidex: 41.7, battery: 88, status: 'online', lat: -7.246, lng: 112.769 },
      { id: 'T-02', location: 'Tiang jalan', humidex: 42.0, battery: 74, status: 'online', lat: -7.252, lng: 112.758 },
      { id: 'T-03', location: 'Tiang jalan', humidex: 41.9, battery: 91, status: 'online', lat: -7.244, lng: 112.777 },
      { id: 'T-07', location: 'Taman', humidex: 43.2, battery: 62, status: 'alarm', lat: -7.258, lng: 112.756 },
      { id: 'T-09', location: 'Tiang jalan', humidex: 40.8, battery: 28, status: 'battery-low', lat: -7.240, lng: 112.777 }
    ],
    Mulyorejo: [
      { id: 'M-02', location: 'Taman', humidex: 41.5, battery: 70, status: 'online', lat: -7.273, lng: 112.792 },
      { id: 'M-05', location: 'Tiang jalan', humidex: 41.8, battery: 28, status: 'battery-low', lat: -7.275, lng: 112.800 },
      { id: 'M-08', location: 'Tiang jalan', humidex: 41.2, battery: 84, status: 'online', lat: -7.255, lng: 112.823 }
    ]
  };

  const statusMeta = {
    online: {
      color: '#1f7a4d',
      pill: 'p-g',
      label: 'Online',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8.3 12.2 2.5 2.5 4.9-5.2"/></svg>'
    },
    alarm: {
      color: '#b3261e',
      pill: 'p-r',
      label: 'Alarm',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 3.5 19h17L12 3Z"/><path d="M12 9v4M12 16.5h.01"/></svg>'
    },
    'battery-low': {
      color: '#a8620a',
      pill: 'p-a',
      label: 'Baterai rendah',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="7" width="16.5" height="10" rx="2.5"/><path d="M22 10.5v3M6 10.5v3"/></svg>'
    }
  };

  /* ---------------- Utilitas ---------------- */

  function baseTiles(map) {
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
    }).addTo(map);
  }

  function districtPopup(name) {
    const place = byName[name];
    return '<b>Kecamatan ' + name + '</b>' +
      (place ? 'Humidex ' + formatHumidex(place.value) + ' (ilustrasi)<br>' : '') +
      'Batas: Satu Data Surabaya (2026)';
  }

  /* ---------------- Peta 1: lokasi Humidex ---------------- */

  let humidexMap = null;
  let humidexMarkers = null;
  let humidexAreas = null;

  function buildHumidexMarkers() {
    places.forEach(function (place) {
      const icon = L.divIcon({
        className: 'geo-pin-wrap',
        html:
          '<span class="geo-pin">' +
            '<span class="geo-pin__val" style="background:' + place.color + ';color:' + place.ink + '">' +
              formatHumidex(place.value) +
            '</span>' +
          '</span>',
        iconSize: [44, 44],
        iconAnchor: [22, 22]
      });

      const marker = L.marker([place.lat, place.lng], {
        icon: icon,
        title: 'Kecamatan ' + place.name + ' — Humidex ' + formatHumidex(place.value)
      });

      marker.bindTooltip('Kec. ' + place.name + ' · Humidex ' + formatHumidex(place.value), {
        direction: 'top',
        offset: [0, -18]
      });
      marker.bindPopup(districtPopup(place.name));
      humidexMarkers.addLayer(marker);
    });
  }

  function buildHumidexAreas() {
    const data = window.surabayaDistrictBoundaries;
    if (!data) return null;

    return L.geoJSON(data, {
      style: function (feature) {
        const place = byName[feature.properties.name];
        return {
          color: place ? place.color : '#6b8579',
          weight: 2.2,
          opacity: 0.9,
          fillColor: place ? place.color : '#6b8579',
          fillOpacity: 0.3
        };
      },
      onEachFeature: function (feature, layer) {
        layer.bindTooltip(feature.properties.name, { direction: 'center' });
        layer.bindPopup(districtPopup(feature.properties.name));
        layer.on('mouseover', function () { layer.setStyle({ fillOpacity: 0.42, weight: 3 }); });
        layer.on('mouseout', function () { layer.setStyle({ fillOpacity: 0.3, weight: 2.2 }); });
      }
    });
  }

  function initHumidexMap() {
    humidexMap = L.map(humidexContainer, {
      center: [-7.263, 112.766],
      zoom: 13,
      zoomControl: true,
      scrollWheelZoom: false
    });

    baseTiles(humidexMap);

    humidexAreas = L.layerGroup();
    humidexMarkers = L.layerGroup();

    const areaLayer = buildHumidexAreas();
    if (areaLayer) {
      humidexAreas.addLayer(areaLayer);
      humidexMap.fitBounds(areaLayer.getBounds(), { padding: [28, 28], animate: false });
    }

    buildHumidexMarkers();
    humidexAreas.addTo(humidexMap);
    humidexMarkers.addTo(humidexMap);

    L.control.scale({ metric: true, imperial: false, position: 'bottomleft' }).addTo(humidexMap);

    bindLayerToggle('geoLokasi', humidexMarkers, humidexMap);
    bindLayerToggle('geoArea', humidexAreas, humidexMap);

    window.setTimeout(function () { humidexMap.invalidateSize(); }, 80);
  }

  /* ---------------- Peta 2: node sensor ---------------- */

  let sensorMap = null;
  let sensorMarkers = null;
  let sensorAreas = null;
  let sensorDistrictLayers = {};
  let activeDistrict = 'Tambaksari';

  function renderSensorMarkers(district) {
    sensorMarkers.clearLayers();
    const nodes = sensorNodes[district] || [];

    nodes.forEach(function (node) {
      const meta = statusMeta[node.status] || statusMeta.online;
      const marker = L.circleMarker([node.lat, node.lng], {
        radius: 9,
        color: '#ffffff',
        weight: 2.5,
        fillColor: meta.color,
        fillOpacity: 0.96
      });

      marker.bindTooltip(node.id, { direction: 'top', offset: [0, -8] });
      marker.bindPopup(
        '<b>' + node.id + ' — ' + node.location + '</b>' +
        'Humidex ' + formatHumidex(node.humidex) + ' (ilustrasi)<br>' +
        'Baterai ' + node.battery + '% · ' + meta.label
      );

      sensorMarkers.addLayer(marker);
    });
  }

  function renderSensorTable(district) {
    const nodes = sensorNodes[district] || [];
    const tbody = document.getElementById('nodeTableBody');
    const districtName = document.getElementById('sensorDistrictName');
    const tableDistrict = document.getElementById('nodeTableDistrict');
    const tableCount = document.getElementById('nodeTableCount');
    const headCount = document.getElementById('sensorNodeCount');
    const online = nodes.filter(function (node) { return node.status !== 'offline'; }).length;
    const alerts = nodes.filter(function (node) {
      return node.status === 'alarm' || node.status === 'battery-low';
    }).length;

    if (tbody) {
      tbody.innerHTML = nodes.map(function (node) {
        const meta = statusMeta[node.status] || statusMeta.online;
        const battClass = node.status === 'battery-low' ? 'batt batt--low' : 'batt';
        return '<tr>' +
          '<td><span class="node-id">' + node.id + '</span></td>' +
          '<td>' + node.location + '</td>' +
          '<td><span class="' + battClass + '"><span>' + node.battery + '%</span>' +
            '<i><b style="width:' + node.battery + '%"></b></i></span></td>' +
          '<td><span class="pill ' + meta.pill + '">' + meta.icon + meta.label + '</span></td>' +
        '</tr>';
      }).join('');
    }

    if (districtName) districtName.textContent = district;
    if (tableDistrict) tableDistrict.textContent = district;
    if (tableCount) tableCount.textContent = nodes.length + ' node';
    if (headCount) headCount.textContent = nodes.length + ' node';

    const humidexEl = document.getElementById('statHumidex');
    const onlineEl = document.getElementById('statOnline');
    const alertsEl = document.getElementById('statAlerts');
    const place = byName[district];

    if (humidexEl) humidexEl.textContent = place ? formatHumidex(place.value) : '—';
    if (onlineEl) onlineEl.textContent = online + ' / ' + nodes.length;
    if (alertsEl) alertsEl.textContent = String(alerts);
  }

  function applyDistrictStyle() {
    Object.keys(sensorDistrictLayers).forEach(function (name) {
      const layer = sensorDistrictLayers[name];
      const place = byName[name];
      const selected = name === activeDistrict;
      layer.setStyle({
        color: place ? place.color : '#6b8579',
        weight: selected ? 3 : 2,
        opacity: selected ? 0.95 : 0.8,
        fillColor: place ? place.color : '#6b8579',
        fillOpacity: selected ? 0.3 : 0.12
      });
      if (selected && layer.bringToFront) layer.bringToFront();
    });
  }

  function focusDistrict(district) {
    activeDistrict = district;
    applyDistrictStyle();
    renderSensorMarkers(district);
    renderSensorTable(district);

    const layer = sensorDistrictLayers[district];
    if (layer && sensorMap) {
      const bounds = layer.getBounds();
      (sensorNodes[district] || []).forEach(function (node) {
        if (!bounds.contains([node.lat, node.lng])) bounds.extend([node.lat, node.lng]);
      });
      sensorMap.fitBounds(bounds, { padding: [26, 26], animate: false });
    }
  }

  function buildSensorAreas() {
    const data = window.surabayaDistrictBoundaries;
    if (!data) return null;

    return L.geoJSON(data, {
      onEachFeature: function (feature, layer) {
        const name = feature.properties.name;
        sensorDistrictLayers[name] = layer;

        layer.bindTooltip(name, { direction: 'center' });
        layer.bindPopup(districtPopup(name));
        layer.on('click', function () {
          const select = document.getElementById('districtFilter');
          if (select) select.value = name;
          focusDistrict(name);
        });
        layer.on('mouseover', function () {
          if (name !== activeDistrict) layer.setStyle({ fillOpacity: 0.22, weight: 2.6 });
        });
        layer.on('mouseout', function () {
          if (name !== activeDistrict) layer.setStyle({ fillOpacity: 0.12, weight: 2 });
        });
      }
    });
  }

  function initSensorMap() {
    sensorMap = L.map(sensorContainer, {
      center: [-7.268, 112.79],
      zoom: 13,
      zoomControl: true,
      scrollWheelZoom: false
    });

    baseTiles(sensorMap);

    sensorAreas = L.layerGroup();
    sensorMarkers = L.layerGroup();

    const areaLayer = buildSensorAreas();
    if (areaLayer) sensorAreas.addLayer(areaLayer);

    sensorAreas.addTo(sensorMap);
    sensorMarkers.addTo(sensorMap);

    L.control.scale({ metric: true, imperial: false, position: 'bottomleft' }).addTo(sensorMap);

    bindLayerToggle('sensorNodeToggle', sensorMarkers, sensorMap);
    bindLayerToggle('sensorAreaToggle', sensorAreas, sensorMap);

    const select = document.getElementById('districtFilter');
    if (select) {
      activeDistrict = select.value || activeDistrict;
      select.addEventListener('change', function () { focusDistrict(select.value); });
    }

    focusDistrict(activeDistrict);
    window.setTimeout(function () { sensorMap.invalidateSize(); }, 80);
  }

  /* ---------------- Kontrol bersama ---------------- */

  function bindLayerToggle(id, layerGroup, map) {
    const input = document.getElementById(id);
    if (!input) return;
    input.addEventListener('change', function () {
      if (input.checked) layerGroup.addTo(map);
      else map.removeLayer(layerGroup);
    });
  }

  function ensureMaps() {
    if (humidexContainer) {
      if (!humidexMap) initHumidexMap();
      else humidexMap.invalidateSize();
    }
    if (sensorContainer) {
      if (!sensorMap) initSensorMap();
      else sensorMap.invalidateSize();
    }
  }

  document.addEventListener('gt:page', function (event) {
    if (event.detail && event.detail.page === 'm2') ensureMaps();
  });

  const m2 = document.getElementById('m2');
  if (m2 && m2.classList.contains('is-active')) ensureMaps();

  window.addEventListener('resize', function () {
    if (humidexMap) humidexMap.invalidateSize();
    if (sensorMap) sensorMap.invalidateSize();
  });

  if (typeof window.L === 'undefined') {
    const message = 'Peta interaktif gagal dimuat (perpustakaan peta tidak tersedia). Nilai Humidex ilustrasi: Gubeng 43,0; Tambaksari 42,1; Mulyorejo 41,8.';
    [humidexContainer, sensorContainer].forEach(function (el) {
      if (!el) return;
      el.style.height = '380px';
      el.innerHTML = '<p class="geo-noscript">' + message + '</p>';
    });
  }
})();
