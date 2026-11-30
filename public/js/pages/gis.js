/* ==========================================================================
   PawRakshak AI Command Center — GIS Surveillance, Search, Clustering & Heatmap
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  window.PawChrome.init('gis');

  const CITY_CENTERS = {
    Bhubaneswar: { lat: 20.2961, lng: 85.8245, zoom: 14 },
    Cuttack: { lat: 20.4625, lng: 85.8830, zoom: 14 },
    Puri: { lat: 19.8135, lng: 85.8312, zoom: 14 },
    Sambalpur: { lat: 21.4669, lng: 83.9812, zoom: 14 },
    Rourkela: { lat: 22.2604, lng: 84.8536, zoom: 14 },
    ALL: { lat: 20.2961, lng: 85.8245, zoom: 14 }
  };

  const map = L.map('gis-leaflet-map', {
    center: [20.2961, 85.8245],
    zoom: 14,
    zoomControl: true
  });

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  const clusterGroup = typeof L.markerClusterGroup === 'function'
    ? L.markerClusterGroup({ maxClusterRadius: 40, showCoverageOnHover: false })
    : L.layerGroup();
  const rescueLayer = L.layerGroup();
  const vetLayer = L.layerGroup();
  const heatZoneLayer = L.layerGroup();
  let heatLayer = null;

  let showHeatmap = false;
  let showRescueTeams = true;
  let showVetCentres = true;

  let state = {
    animals: [],
    complaints: [],
    wards: [],
    riskReports: [],
    analytics: null,
    vetCentres: [],
    rescueTeams: []
  };

  const searchInput = document.getElementById('gis-search');
  const citySelect = document.getElementById('gis-city');
  const wardSelect = document.getElementById('gis-ward');
  const catSelect = document.getElementById('gis-category');
  const vaxSelect = document.getElementById('gis-vax-status');
  const heatmapBtn = document.getElementById('btn-toggle-heatmap');
  const rescueBtn = document.getElementById('btn-toggle-rescue');
  const vetsBtn = document.getElementById('btn-toggle-vets');
  const fullscreenBtn = document.getElementById('btn-fullscreen-map');
  const mapShell = document.getElementById('gis-map-shell');

  const MARKER_SVGS = {
    paw: '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="8" r="2"/><circle cx="15" cy="8" r="2"/><circle cx="6.5" cy="12" r="1.8"/><circle cx="17.5" cy="12" r="1.8"/><path d="M8 17.5c0-2 1.8-3.5 4-3.5s4 1.5 4 3.5c0 1.4-1.1 2.5-2.5 2.5h-3C9.1 20 8 18.9 8 17.5z"/></svg>',
    bite: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>',
    disease: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="12" cy="12" r="5"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/></svg>',
    vet: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8"><path d="M12 5v14M5 12h14"/></svg>',
    rescue: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>'
  };

  function updateHeaderMeta() {
    const c = map.getCenter();
    document.getElementById('meta-city').textContent = citySelect.value === 'ALL' ? 'All Odisha ULBs' : citySelect.value;
    document.getElementById('meta-ward').textContent = wardSelect.value === 'ALL' ? 'All Wards' : wardSelect.options[wardSelect.selectedIndex]?.text || wardSelect.value;
    document.getElementById('meta-coords').textContent = `${c.lat.toFixed(4)}° N, ${c.lng.toFixed(4)}° E (Zoom ${map.getZoom()})`;
    document.getElementById('meta-updated').textContent = new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour12: false }) + ' IST';
  }

  map.on('moveend zoomend', updateHeaderMeta);

  function makePinIcon(bg, svgHtml, size = 28) {
    return L.divIcon({
      className: 'paw-gis-pin',
      html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${bg};color:#fff;display:flex;align-items:center;justify-content:center;border:2px solid #ffffff;box-shadow:0 2px 6px rgba(11,34,57,0.38);">${svgHtml}</div>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
      popupAnchor: [0, -(size / 2)]
    });
  }

  function populateWardDropdowns() {
    const city = citySelect.value;
    const filteredWards = city === 'ALL' ? state.wards : state.wards.filter((w) => w.ulb === city);
    wardSelect.innerHTML = `<option value="ALL">All Wards (${filteredWards.length})</option>` +
      filteredWards.map((w) => `<option value="Ward ${w.wardNumber}">Ward ${w.wardNumber} — ${w.name}</option>`).join('');

    const campWardSel = document.getElementById('camp-ward-id');
    if (campWardSel) {
      campWardSel.innerHTML = state.wards
        .map((w) => `<option value="${w.id}">${w.ulb} &bull; Ward ${w.wardNumber} — ${w.name}</option>`)
        .join('');
    }
  }

  function renderMapLayers() {
    clusterGroup.clearLayers();
    rescueLayer.clearLayers();
    vetLayer.clearLayers();
    heatZoneLayer.clearLayers();
    if (heatLayer) {
      map.removeLayer(heatLayer);
      heatLayer = null;
    }

    const city = citySelect.value;
    const ward = wardSelect.value;
    const category = catSelect.value;
    const vaxFilter = vaxSelect.value;
    const q = (searchInput?.value || '').trim().toLowerCase();

    const matchCityWard = (itemCity, itemWard) => {
      const okCity = city === 'ALL' || itemCity === city;
      const okWard = ward === 'ALL' || (itemWard || '').toLowerCase().includes(ward.toLowerCase());
      return okCity && okWard;
    };

    // 1. Animal markers
    const filteredAnimals = state.animals.filter((a) => {
      if (!matchCityWard(a.ulb, a.ward)) return false;
      if (category !== 'ALL' && (a.species || 'Canine') !== category) return false;
      if (vaxFilter === 'Vaccinated' && a.arvStatus !== 'Vaccinated') return false;
      if (vaxFilter === 'Due' && !['Due Soon', 'Unvaccinated'].includes(a.arvStatus)) return false;
      if (vaxFilter === 'Unknown' && a.arvStatus !== 'Unknown') return false;
      if (q) {
        const hay = `${a.tagId} ${a.name} ${a.ward} ${a.breed || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const animalMarkers = [];
    filteredAnimals.forEach((a) => {
      const color =
        a.arvStatus === 'Vaccinated' ? '#15803d'
        : a.arvStatus === 'Unknown' ? '#64748b'
        : '#d97706';
      const loc = a.lastReportedLocation || {};
      const lat = loc.lat || a.lat;
      const lng = loc.lng || a.lng;

      const badgeBg = a.arvStatus === 'Vaccinated' ? '#dcfce7' : a.arvStatus === 'Unknown' ? '#f1f5f9' : '#ffedd5';
      const popupHtml = `
        <div style="font-family:'Plus Jakarta Sans',Inter,sans-serif;width:240px;font-size:12px;">
          <img src="${a.photoUrl}" alt="${a.tagId}" style="width:100%;height:115px;object-fit:cover;border-radius:6px;border:1px solid #e2e8f0;margin-bottom:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <strong style="color:#0b2239;font-size:13px;">${a.tagId}</strong>
            <span style="padding:2px 7px;border-radius:99px;background:${badgeBg};color:${color};font-weight:700;font-size:10.5px;">${a.arvStatus}</span>
          </div>
          <div style="font-weight:700;color:#334155;margin:2px 0 4px;">${a.name} (${a.species || 'Canine'})</div>
          <div style="font-size:11.5px;color:#475569;"><strong>Sterilization:</strong> ${a.abcStatus} ${a.earNotchVerified ? '(V-Notch)' : ''}</div>
          <div style="font-size:11px;color:#64748b;margin-top:3px;"><strong>Last Sighting:</strong> ${loc.address || a.ward} (${window.PawChrome.formatIst(loc.reportedAt || a.createdAt)})</div>
          <a href="passport.html?tag=${encodeURIComponent(a.tagId)}" style="display:inline-block;margin-top:8px;padding:6px 11px;background:#0b2239;color:#fff;font-weight:700;font-size:11px;border-radius:5px;width:100%;text-align:center;">View Digital Passport</a>
        </div>
      `;

      const m = L.marker([lat, lng], { icon: makePinIcon(color, MARKER_SVGS.paw) }).bindPopup(popupHtml);
      m.addTo(clusterGroup);
      animalMarkers.push({ marker: m, lat, lng });
    });

    // 2. Bite incidents & Suspected disease reports
    const filteredComplaints = state.complaints.filter((c) => {
      if (!c.lat || !c.lng || !matchCityWard(c.ulb, c.ward)) return false;
      if (q) {
        const hay = `${c.ticketCode} ${c.category} ${c.ward} ${c.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    filteredComplaints.forEach((c) => {
      const catLow = c.category.toLowerCase();
      const isDisease = catLow.includes('sick') || catLow.includes('rabies') || catLow.includes('disease');
      const isBite = catLow.includes('bite');
      const color = isDisease ? '#7c3aed' : isBite ? '#dc2626' : '#d97706';
      const svg = isDisease ? MARKER_SVGS.disease : MARKER_SVGS.bite;

      L.marker([c.lat, c.lng], { icon: makePinIcon(color, svg) })
        .bindPopup(`
          <div style="font-family:'Plus Jakarta Sans',Inter,sans-serif;min-width:215px;font-size:12px;">
            <div style="font-weight:800;color:${color};">${c.ticketCode} &bull; ${c.category}</div>
            <div style="color:#334155;margin:3px 0;">${c.ulb} &bull; ${c.ward}</div>
            <div><strong>Severity:</strong> ${c.severity} | <strong>Status:</strong> ${c.status}</div>
            <div style="margin-top:4px;font-size:11px;color:#475569;">${c.description}</div>
            <a href="rescue.html" style="display:inline-block;margin-top:7px;padding:5px 10px;background:#0b2239;color:#fff;font-weight:700;font-size:11px;border-radius:4px;">Open Rescue Dispatch</a>
          </div>
        `)
        .addTo(clusterGroup);
    });

    // 3. Veterinary Centres
    state.vetCentres
      .filter((v) => city === 'ALL' || v.ulb === city)
      .forEach((v) => {
        L.marker([v.lat, v.lng], { icon: makePinIcon('#1d4ed8', MARKER_SVGS.vet) })
          .bindPopup(`
            <div style="font-family:'Plus Jakarta Sans',Inter,sans-serif;min-width:210px;font-size:12px;">
              <div style="font-weight:800;color:#1d4ed8;font-size:10.5px;text-transform:uppercase;">Veterinary Centre</div>
              <div style="font-weight:700;color:#0b2239;margin:3px 0;">${v.name}</div>
              <div><strong>Capacity:</strong> ${v.capacity}</div>
              <div><strong>Helpline:</strong> ${v.contact}</div>
            </div>
          `)
          .addTo(vetLayer);
      });

    // 4. Rescue Teams
    state.rescueTeams
      .filter((r) => city === 'ALL' || r.ulb === city)
      .forEach((r) => {
        L.marker([r.lat, r.lng], { icon: makePinIcon('#0d9488', MARKER_SVGS.rescue) })
          .bindPopup(`
            <div style="font-family:'Plus Jakarta Sans',Inter,sans-serif;min-width:210px;font-size:12px;">
              <div style="font-weight:800;color:#0d9488;font-size:10.5px;text-transform:uppercase;">Rescue Team Unit</div>
              <div style="font-weight:700;color:#0b2239;margin:3px 0;">${r.name}</div>
              <div><strong>Status:</strong> ${r.status}</div>
              <div><strong>Crew:</strong> ${r.crew} Personnel</div>
            </div>
          `)
          .addTo(rescueLayer);
      });

    // Toggle Marker Cluster vs Leaflet.heat Layer
    if (showHeatmap) {
      map.removeLayer(clusterGroup);
      const heatPoints = [];
      state.wards
        .filter((w) => city === 'ALL' || w.ulb === city)
        .forEach((w) => {
          const intensity = Math.max(0.25, Math.min(1, w.riskScore / 100));
          heatPoints.push([w.lat, w.lng, intensity]);
          heatPoints.push([w.lat + 0.004, w.lng - 0.003, intensity * 0.8]);
          heatPoints.push([w.lat - 0.003, w.lng + 0.004, intensity * 0.75]);

          const ringCol = w.riskScore >= 65 ? '#dc2626' : w.riskScore >= 40 ? '#d97706' : '#15803d';
          L.circle([w.lat, w.lng], {
            radius: 520,
            color: ringCol,
            weight: 1.5,
            dashArray: '4 4',
            fillColor: ringCol,
            fillOpacity: 0.08
          })
            .bindPopup(`<strong>Ward ${w.wardNumber} &mdash; ${w.name}</strong><br>Risk Score: <strong>${w.riskScore}/100</strong><br>ARV Coverage: ${w.vaccinationCoveragePct || Math.round((w.vaccinated / Math.max(1, w.estimatedStrays)) * 100)}%`)
            .addTo(heatZoneLayer);
        });
      filteredComplaints.forEach((c) => {
        heatPoints.push([c.lat, c.lng, c.severity === 'Critical' ? 1.0 : 0.75]);
      });

      if (typeof L.heatLayer === 'function') {
        heatLayer = L.heatLayer(heatPoints, {
          radius: 40,
          blur: 26,
          maxZoom: 16,
          minOpacity: 0.35,
          gradient: { 0.25: '#16a34a', 0.55: '#eab308', 0.85: '#dc2626', 1.0: '#991b1b' }
        }).addTo(map);
      }
      if (!map.hasLayer(heatZoneLayer)) map.addLayer(heatZoneLayer);
      document.getElementById('gis-layer-status').textContent =
        'Disease Risk Heatmap & Ward Risk Zones active (Green: Low • Yellow: Moderate • Red: High)';
    } else {
      map.removeLayer(heatZoneLayer);
      if (!map.hasLayer(clusterGroup)) map.addLayer(clusterGroup);
      document.getElementById('gis-layer-status').textContent =
        `Clustered Markers Active: ${filteredAnimals.length} Animals • ${filteredComplaints.length} Incidents • Vet & Rescue Layers`;
    }

    if (showRescueTeams) {
      if (!map.hasLayer(rescueLayer)) map.addLayer(rescueLayer);
    } else {
      map.removeLayer(rescueLayer);
    }

    if (showVetCentres) {
      if (!map.hasLayer(vetLayer)) map.addLayer(vetLayer);
    } else {
      map.removeLayer(vetLayer);
    }

    if (q && animalMarkers.length === 1 && !showHeatmap) {
      const target = animalMarkers[0];
      map.setView([target.lat, target.lng], 16);
      setTimeout(() => target.marker.openPopup(), 250);
    }

    updateHeaderMeta();
  }

  function renderPriorityAndCampaigns() {
    const city = citySelect.value;
    const rows = (state.analytics?.wardRiskAnalysis || []).filter((w) => city === 'ALL' || w.ulb === city);
    document.getElementById('gis-priority-count').textContent = `${rows.length} Wards`;

    const tbody = document.getElementById('gis-priority-tbody');
    tbody.innerHTML = rows
      .map((w) => {
        const cls = w.classification === 'High' ? 'status-red' : w.classification === 'Moderate' ? 'status-orange' : 'status-green';
        const rec =
          w.classification === 'High'
            ? 'Immediate ring ARV + ABC catch squad'
            : w.classification === 'Moderate'
            ? 'Schedule mobile vaccination van'
            : 'Routine QR tag verification';
        const wardObj = state.wards.find((x) => x.id === w.wardId);
        return `
          <tr>
            <td><strong>Ward ${w.wardNumber}</strong><div style="font-size:11px;color:var(--text-muted);">${w.name}</div></td>
            <td>${w.ulb}</td>
            <td><strong>${w.vaccinationCoveragePct}%</strong></td>
            <td>${w.totalBites30d}</td>
            <td><span class="status-badge ${cls}">${w.classification.toUpperCase()} (${w.totalScore})</span></td>
            <td style="font-size:11.5px;">${rec}</td>
            <td><button type="button" class="btn btn-xs gis-zoom-ward-btn" data-lat="${wardObj?.lat || 20.2961}" data-lng="${wardObj?.lng || 85.8245}">Focus</button></td>
          </tr>
        `;
      })
      .join('');

    tbody.querySelectorAll('.gis-zoom-ward-btn').forEach((b) => {
      b.addEventListener('click', () => {
        map.setView([Number(b.dataset.lat), Number(b.dataset.lng)], 15);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    const campList = document.getElementById('gis-campaigns-list');
    const allCamps = state.wards.flatMap((w) => (w.campaigns || []).map((c) => ({ ...c, ulb: w.ulb, wardName: `Ward ${w.wardNumber}` })));
    campList.innerHTML = allCamps.length
      ? allCamps
          .slice(0, 5)
          .map((c) => `<div style="padding:6px 0;border-bottom:1px solid var(--border-light);"><strong>${c.ulb} ${c.wardName}</strong>: ${c.campaignType} (${c.targetDoses} doses) &bull; <span style="color:var(--teal-700);font-weight:600;">${c.scheduledDate}</span></div>`)
          .join('')
      : 'No campaigns scheduled yet. Use the planner above to schedule a drive.';
  }

  async function initData() {
    try {
      const [animals, complaints, wards, riskReports, analytics, resources] = await Promise.all([
        window.PawAPI.get('/api/animals'),
        window.PawAPI.get('/api/complaints'),
        window.PawAPI.get('/api/wards'),
        window.PawAPI.get('/api/risk-reports'),
        window.PawAPI.get('/api/analytics'),
        window.PawAPI.get('/api/gis/resources')
      ]);

      state = {
        animals,
        complaints,
        wards,
        riskReports,
        analytics,
        vetCentres: resources.vetCentres,
        rescueTeams: resources.rescueTeams
      };

      populateWardDropdowns();
      renderMapLayers();
      renderPriorityAndCampaigns();
    } catch (err) {
      window.PawChrome.toast('GIS Load Error', err.message, 'error');
    }
  }

  searchInput?.addEventListener('input', renderMapLayers);
  citySelect?.addEventListener('change', () => {
    populateWardDropdowns();
    const target = CITY_CENTERS[citySelect.value] || CITY_CENTERS.Bhubaneswar;
    map.setView([target.lat, target.lng], target.zoom);
    renderMapLayers();
    renderPriorityAndCampaigns();
  });

  wardSelect?.addEventListener('change', () => {
    const val = wardSelect.value;
    if (val !== 'ALL') {
      const wNum = Number(val.replace(/\D/g, ''));
      const wObj = state.wards.find((w) => w.wardNumber === wNum && (citySelect.value === 'ALL' || w.ulb === citySelect.value));
      if (wObj) map.setView([wObj.lat, wObj.lng], 15);
    }
    renderMapLayers();
  });

  catSelect?.addEventListener('change', renderMapLayers);
  vaxSelect?.addEventListener('change', renderMapLayers);

  heatmapBtn?.addEventListener('click', () => {
    showHeatmap = !showHeatmap;
    heatmapBtn.classList.toggle('btn-active-toggle', showHeatmap);
    heatmapBtn.innerHTML = showHeatmap
      ? '<i data-lucide="map-pin"></i> Map Markers'
      : '<i data-lucide="flame"></i> Risk Heatmap';
    window.PawChrome.refreshIcons();
    renderMapLayers();
  });

  rescueBtn?.addEventListener('click', () => {
    showRescueTeams = !showRescueTeams;
    rescueBtn.classList.toggle('btn-active-toggle', showRescueTeams);
    renderMapLayers();
  });

  vetsBtn?.addEventListener('click', () => {
    showVetCentres = !showVetCentres;
    vetsBtn.classList.toggle('btn-active-toggle', showVetCentres);
    renderMapLayers();
  });

  const exitFullscreenBtn = document.getElementById('btn-exit-fullscreen-map');

  function setMapFullscreen(enable) {
    const isFs = Boolean(enable);
    mapShell.classList.toggle('fullscreen', isFs);
    fullscreenBtn.classList.toggle('btn-active-toggle', isFs);
    fullscreenBtn.innerHTML = isFs
      ? '<i data-lucide="minimize"></i> Exit Fullscreen'
      : '<i data-lucide="maximize"></i> Fullscreen';
    if (exitFullscreenBtn) {
      exitFullscreenBtn.style.display = isFs ? 'inline-flex' : 'none';
    }
    window.PawChrome.refreshIcons();
    setTimeout(() => map.invalidateSize(), 180);
  }

  fullscreenBtn?.addEventListener('click', () => {
    setMapFullscreen(!mapShell.classList.contains('fullscreen'));
  });

  exitFullscreenBtn?.addEventListener('click', () => setMapFullscreen(false));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mapShell.classList.contains('fullscreen')) {
      setMapFullscreen(false);
    }
  });

  document.getElementById('btn-reset-map')?.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    citySelect.value = 'Bhubaneswar';
    populateWardDropdowns();
    wardSelect.value = 'ALL';
    catSelect.value = 'ALL';
    vaxSelect.value = 'ALL';
    showHeatmap = false;
    showRescueTeams = true;
    showVetCentres = true;
    heatmapBtn.classList.remove('btn-active-toggle');
    heatmapBtn.innerHTML = '<i data-lucide="flame"></i> Risk Heatmap';
    rescueBtn.classList.add('btn-active-toggle');
    vetsBtn.classList.add('btn-active-toggle');
    setMapFullscreen(false);
    map.setView([20.2961, 85.8245], 14);
    setTimeout(() => map.invalidateSize(), 120);
    renderMapLayers();
    renderPriorityAndCampaigns();
  });

  document.getElementById('camp-date').value = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  document.getElementById('gis-campaign-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const wardId = document.getElementById('camp-ward-id').value;
      await window.PawAPI.post(`/api/wards/${wardId}/campaigns`, {
        campaignType: document.getElementById('camp-type').value,
        targetDoses: document.getElementById('camp-doses').value,
        scheduledDate: document.getElementById('camp-date').value
      });
      window.PawChrome.toast('Campaign Scheduled', 'Saved vaccination/sterilization campaign to wards.json.', 'success');
      state.wards = await window.PawAPI.get('/api/wards');
      renderPriorityAndCampaigns();
    } catch (err) {
      window.PawChrome.toast('Schedule Failed', err.message, 'error');
    }
  });

  initData();
});
