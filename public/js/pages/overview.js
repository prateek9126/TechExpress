/* ==========================================================================
   PawRakshak AI Command Center — Overview Dashboard
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  window.PawChrome.init('overview');

  const ulbSelect = document.getElementById('ov-ulb-filter');
  const charts = {};

  const map = L.map('ov-leaflet-map', {
    center: [20.2961, 85.8245],
    zoom: 14,
    zoomControl: true
  });

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  const mapLayer = L.layerGroup().addTo(map);

  function pinIcon(bg, svgInner) {
    return L.divIcon({
      className: 'ov-pin',
      html: `<div style="width:26px;height:26px;border-radius:50%;background:${bg};color:#fff;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 2px 6px rgba(11,34,57,0.38);">${svgInner}</div>`,
      iconSize: [26, 26],
      iconAnchor: [13, 13],
      popupAnchor: [0, -13]
    });
  }

  const ICONS = {
    paw: '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="8" r="2"/><circle cx="15" cy="8" r="2"/><circle cx="6.5" cy="12" r="1.8"/><circle cx="17.5" cy="12" r="1.8"/><path d="M8 17.5c0-2 1.8-3.5 4-3.5s4 1.5 4 3.5c0 1.4-1.1 2.5-2.5 2.5h-3C9.1 20 8 18.9 8 17.5z"/></svg>',
    alert: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>',
    vet: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8"><path d="M12 5v14M5 12h14"/></svg>',
    rescue: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>'
  };

  function mountChart(key, canvasId, cfg) {
    if (charts[key]) charts[key].destroy();
    const ctx = document.getElementById(canvasId);
    if (ctx && typeof Chart !== 'undefined') charts[key] = new Chart(ctx, cfg);
  }

  // Tab switch for Incidents vs Rescue Missions
  document.querySelectorAll('.ov-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.ov-tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const target = btn.dataset.ovTab;
      document.getElementById('ov-tab-incidents').style.display = target === 'incidents' ? 'block' : 'none';
      document.getElementById('ov-tab-rescues').style.display = target === 'rescues' ? 'block' : 'none';
    });
  });

  async function loadOverview() {
    const ulb = ulbSelect?.value || 'ALL';
    try {
      const [analytics, animals, complaints, rescues, notifications, resources] = await Promise.all([
        window.PawAPI.get(`/api/analytics?ulb=${encodeURIComponent(ulb)}`),
        window.PawAPI.get(`/api/animals?ulb=${encodeURIComponent(ulb)}`),
        window.PawAPI.get(`/api/complaints?ulb=${encodeURIComponent(ulb)}`),
        window.PawAPI.get(`/api/rescue-operations?ulb=${encodeURIComponent(ulb)}`),
        window.PawAPI.get('/api/notifications'),
        window.PawAPI.get('/api/gis/resources')
      ]);

      const s = analytics.summary;
      const animate = window.PawChrome.animateCounter.bind(window.PawChrome);

      animate(document.getElementById('kpi-reg-total'), s.registeredPassports);
      animate(document.getElementById('kpi-arv-pct'), s.arvCoveragePct, { suffix: '%', decimals: 1 });
      document.getElementById('kpi-arv-sub').textContent = `${s.vaccinatedAnimals} vaccinated passports`;
      const arvBar = document.getElementById('kpi-arv-bar');
      if (arvBar) arvBar.style.width = `${Math.min(100, s.arvCoveragePct)}%`;

      animate(document.getElementById('kpi-unvax'), s.unvaccinatedAnimals);
      animate(document.getElementById('kpi-sterilized'), s.sterilizedAnimals);
      document.getElementById('kpi-abc-sub').textContent = `ULB ABC Rate: ${s.abcCoveragePct}%`;
      const abcBar = document.getElementById('kpi-abc-bar');
      if (abcBar) abcBar.style.width = `${Math.min(100, s.abcCoveragePct)}%`;

      animate(document.getElementById('kpi-upcoming-vax'), s.upcomingVaccinations);
      animate(document.getElementById('kpi-cmp-active'), s.openComplaints);
      animate(document.getElementById('kpi-cmp-resolved'), s.resolvedComplaints);
      animate(document.getElementById('kpi-high-wards'), s.highRiskWards);
      animate(document.getElementById('kpi-avail-teams'), Math.max(0, s.availableRescueTeams));
      document.getElementById('kpi-active-ops-sub').textContent = `Active Missions: ${s.activeRescues}`;
      animate(document.getElementById('kpi-ai-recent'), s.recentAiVerifications);

      // ULB Progress Bars Panel
      const ulbList = ulb === 'ALL'
        ? analytics.ulbBreakdown
        : analytics.ulbBreakdown.filter((u) => u.ulb === ulb);

      document.getElementById('ov-ulb-progress-list').innerHTML = ulbList
        .map((u) => {
          const arvPct = u.estimatedStrays ? Math.min(100, Math.round((u.vaccinated / u.estimatedStrays) * 100)) : 0;
          const abcPct = u.estimatedStrays ? Math.min(100, Math.round((u.sterilized / u.estimatedStrays) * 100)) : 0;
          const riskCls = u.avgRisk >= 65 ? 'status-red' : u.avgRisk >= 40 ? 'status-orange' : 'status-green';
          return `
            <div class="ov-ulb-row">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <strong style="color:var(--navy-900);font-size:13px;">${u.ulb}</strong>
                <span class="status-badge ${riskCls}">Avg Risk ${u.avgRisk}/100</span>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-secondary);margin-bottom:3px;">
                <span>ARV Vaccination (${u.vaccinated.toLocaleString('en-IN')} / ${u.estimatedStrays.toLocaleString('en-IN')})</span>
                <strong style="color:var(--status-green);">${arvPct}%</strong>
              </div>
              <div class="cc-progress" style="margin-bottom:6px;">
                <div class="cc-progress-fill green" style="width:${arvPct}%"></div>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-secondary);margin-bottom:3px;">
                <span>ABC Sterilization (${u.sterilized.toLocaleString('en-IN')})</span>
                <strong style="color:var(--teal-700);">${abcPct}%</strong>
              </div>
              <div class="cc-progress">
                <div class="cc-progress-fill teal" style="width:${abcPct}%"></div>
              </div>
            </div>
          `;
        })
        .join('');

      // Map markers
      mapLayer.clearLayers();
      animals.forEach((a) => {
        const loc = a.lastReportedLocation || {};
        const lat = loc.lat || a.lat;
        const lng = loc.lng || a.lng;
        const col = a.arvStatus === 'Vaccinated' ? '#15803d' : a.arvStatus === 'Unknown' ? '#64748b' : '#d97706';
        L.marker([lat, lng], { icon: pinIcon(col, ICONS.paw) })
          .bindPopup(`
            <div style="font-family:'Plus Jakarta Sans',Inter,sans-serif;width:210px;font-size:12px;">
              <img src="${a.photoUrl}" alt="${a.tagId}" style="width:100%;height:96px;object-fit:cover;border-radius:6px;border:1px solid #e2e8f0;margin-bottom:6px;">
              <div style="font-weight:800;color:#0b2239;font-size:13px;">${a.tagId} &mdash; ${a.name}</div>
              <div style="margin:3px 0;color:#334155;">ARV: <strong style="color:${col};">${a.arvStatus}</strong> &bull; ${a.abcStatus}</div>
              <a href="passport.html?tag=${encodeURIComponent(a.tagId)}" style="display:inline-block;margin-top:6px;padding:5px 10px;background:#0b2239;color:#fff;font-weight:700;font-size:11px;border-radius:4px;">Open Digital Passport</a>
            </div>
          `)
          .addTo(mapLayer);
      });

      complaints.filter((c) => c.lat && c.lng).forEach((c) => {
        const isDis = c.category.toLowerCase().includes('sick') || c.category.toLowerCase().includes('rabies');
        const col = isDis ? '#7c3aed' : '#dc2626';
        L.marker([c.lat, c.lng], { icon: pinIcon(col, ICONS.alert) })
          .bindPopup(`<strong>${c.ticketCode}</strong> (${c.severity})<br>${c.category} &bull; ${c.ward}`)
          .addTo(mapLayer);
      });

      resources.vetCentres.filter((v) => ulb === 'ALL' || v.ulb === ulb).forEach((v) => {
        L.marker([v.lat, v.lng], { icon: pinIcon('#1d4ed8', ICONS.vet) })
          .bindPopup(`<strong>${v.name}</strong><br>${v.capacity} &bull; ${v.contact}`)
          .addTo(mapLayer);
      });

      resources.rescueTeams.filter((r) => ulb === 'ALL' || r.ulb === ulb).forEach((r) => {
        L.marker([r.lat, r.lng], { icon: pinIcon('#0d9488', ICONS.rescue) })
          .bindPopup(`<strong>${r.name}</strong><br>${r.status}`)
          .addTo(mapLayer);
      });

      const cityFocus = { Bhubaneswar: [20.2961, 85.8245], Cuttack: [20.4625, 85.8830], Puri: [19.8135, 85.8312], Sambalpur: [21.4669, 83.9812], Rourkela: [22.2604, 84.8536] };
      if (cityFocus[ulb]) map.setView(cityFocus[ulb], 14);
      else map.setView([20.2961, 85.8245], 14);

      const tooltipOpts = {
        backgroundColor: '#0b2239',
        titleFont: { family: "'Plus Jakarta Sans', Inter, sans-serif", size: 12, weight: '700' },
        bodyFont: { family: "'Plus Jakarta Sans', Inter, sans-serif", size: 11.5 },
        padding: 10,
        cornerRadius: 6
      };

      // Chart 1: Vaccination & Sterilization Statistics
      mountChart('vax', 'ov-chart-vax', {
        type: 'bar',
        data: {
          labels: analytics.ulbBreakdown.map((u) => u.ulb),
          datasets: [
            { label: 'Vaccinated (ARV)', data: analytics.ulbBreakdown.map((u) => u.vaccinated), backgroundColor: '#15803d', borderRadius: 4 },
            { label: 'Sterilized (ABC)', data: analytics.ulbBreakdown.map((u) => u.sterilized), backgroundColor: '#0d9488', borderRadius: 4 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            tooltip: tooltipOpts,
            legend: { position: 'bottom', labels: { boxWidth: 11, usePointStyle: true, font: { size: 11 } } }
          },
          scales: {
            y: { grid: { color: '#e2e8f0' }, ticks: { font: { size: 10.5 } } },
            x: { grid: { display: false }, ticks: { font: { size: 10.5 } } }
          }
        }
      });

      // Chart 2: Population Forecast
      const fc = analytics.populationForecast;
      mountChart('forecast', 'ov-chart-forecast', {
        type: 'line',
        data: {
          labels: [...fc.historicalLabels, ...fc.forecastPoints.map((p) => p.horizon)],
          datasets: [
            { label: 'Historical (Sim.)', data: [...fc.historicalPopulation, null, null, null], borderColor: '#0b2239', backgroundColor: '#0b2239', borderWidth: 2.4, tension: 0.25 },
            { label: 'Baseline Forecast', data: [...new Array(fc.historicalPopulation.length - 1).fill(null), fc.historicalPopulation[fc.historicalPopulation.length - 1], ...fc.forecastPoints.map((p) => p.baselineEstimate)], borderColor: '#c2410c', borderDash: [5, 4], borderWidth: 2.2, tension: 0.25 },
            { label: 'Accelerated ABC', data: [...new Array(fc.historicalPopulation.length - 1).fill(null), fc.historicalPopulation[fc.historicalPopulation.length - 1], ...fc.forecastPoints.map((p) => p.acceleratedAbcEstimate)], borderColor: '#0d9488', borderDash: [5, 4], borderWidth: 2.2, tension: 0.25 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            tooltip: tooltipOpts,
            legend: { position: 'bottom', labels: { boxWidth: 11, usePointStyle: true, font: { size: 11 } } }
          },
          scales: {
            y: { grid: { color: '#e2e8f0' }, ticks: { font: { size: 10.5 } } },
            x: { grid: { display: false }, ticks: { font: { size: 10.5 } } }
          }
        }
      });

      // Chart 3: Ward Disease Risk Distribution
      const wards = analytics.wardRiskAnalysis || [];
      const highCnt = wards.filter((w) => w.classification === 'High').length;
      const modCnt = wards.filter((w) => w.classification === 'Moderate').length;
      const lowCnt = wards.filter((w) => w.classification === 'Low').length;
      document.getElementById('ov-risk-total-badge').textContent = `${wards.length} Wards`;

      mountChart('riskDist', 'ov-chart-risk-dist', {
        type: 'doughnut',
        data: {
          labels: ['High Risk (>=65)', 'Moderate (40-64)', 'Low Risk (0-39)'],
          datasets: [{
            data: [highCnt, modCnt, lowCnt],
            backgroundColor: ['#b91c1c', '#d97706', '#15803d'],
            borderWidth: 2,
            borderColor: '#ffffff'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '62%',
          plugins: {
            tooltip: tooltipOpts,
            legend: { position: 'bottom', labels: { boxWidth: 11, usePointStyle: true, font: { size: 11 } } }
          }
        }
      });

      // Recent Incidents Table
      document.getElementById('ov-incidents-tbody').innerHTML = complaints.length
        ? complaints
            .slice(0, 5)
            .map((c) => {
              const sevCls = c.severity === 'Critical' ? 'status-red' : c.severity === 'High' ? 'status-orange' : 'status-blue';
              const stCls = c.status === 'Resolved' ? 'status-green' : 'status-orange';
              return `<tr>
                        <td><strong>${c.ticketCode}</strong></td>
                        <td><strong>${c.ulb}</strong><div style="font-size:11px;color:var(--text-muted);">${c.ward}</div></td>
                        <td>${c.category}</td>
                        <td><span class="status-badge ${sevCls}">${c.severity}</span></td>
                        <td><span class="status-badge ${stCls}">${c.status}</span></td>
                      </tr>`;
            })
            .join('')
        : `<tr><td colspan="5" style="color:var(--text-muted);text-align:center;padding:14px;">No recent complaints in this ULB.</td></tr>`;

      // Recent Rescue Operations Table
      document.getElementById('ov-rescues-tbody').innerHTML = rescues.length
        ? rescues
            .slice(0, 5)
            .map((op) => {
              const pCls = op.priority === 'Critical' ? 'status-red' : op.priority === 'High' ? 'status-orange' : 'status-blue';
              const appCls = op.approvalStatus === 'Approved' ? 'status-green' : 'status-orange';
              const stCls = op.status === 'Completed' ? 'status-green' : 'status-navy';
              return `<tr>
                        <td><strong>${op.missionCode}</strong></td>
                        <td><strong>${op.squadName}</strong><div style="font-size:11px;color:var(--text-muted);">${op.ulb} &bull; ${op.location}</div></td>
                        <td><span class="status-badge ${pCls}">${op.priority}</span></td>
                        <td><span class="status-badge ${appCls}">${op.approvalStatus || 'Approved'}</span></td>
                        <td><span class="status-badge ${stCls}">${op.status}</span></td>
                      </tr>`;
            })
            .join('')
        : `<tr><td colspan="5" style="color:var(--text-muted);text-align:center;padding:14px;">No rescue missions recorded.</td></tr>`;

      // Operational Alerts
      const unread = notifications.filter((n) => !n.read).length;
      document.getElementById('ov-alerts-badge').textContent = `${unread} Unread`;
      document.getElementById('ov-alerts-list').innerHTML = notifications
        .slice(0, 4)
        .map((n) => {
          const border = n.level === 'critical' ? 'var(--status-red)' : n.level === 'warning' ? 'var(--status-orange)' : 'var(--teal-600)';
          return `<div style="border:1px solid var(--border-light);border-left:3px solid ${border};border-radius:var(--radius-sm);padding:9px 11px;background:var(--bg-subtle);margin-bottom:8px;font-size:12px;">
                    <div style="display:flex;justify-content:space-between;gap:8px;"><strong style="color:var(--navy-900);">${n.title}</strong><span style="color:var(--text-muted);font-size:11px;white-space:nowrap;">${window.PawChrome.formatIst(n.createdAt)}</span></div>
                    <div style="color:var(--text-secondary);margin-top:3px;">${n.message}</div>
                  </div>`;
        })
        .join('');

      // Upcoming Vaccination Schedules
      document.getElementById('ov-upcoming-tbody').innerHTML = analytics.upcomingVaccinationList.length
        ? analytics.upcomingVaccinationList
            .map(
              (a) => `<tr>
                        <td><a href="passport.html?tag=${encodeURIComponent(a.tagId)}" style="font-weight:700;color:var(--navy-900);text-decoration:underline;">${a.tagId}</a></td>
                        <td>${a.name} (${a.ulb})</td>
                        <td><strong>${a.arvExpiryDate}</strong></td>
                        <td><span class="status-badge status-orange">${a.arvStatus}</span></td>
                      </tr>`
            )
            .join('')
        : `<tr><td colspan="4" style="color:var(--text-muted);text-align:center;padding:14px;">No boosters due within 45 days.</td></tr>`;

      // Recent AI Verification Results
      document.getElementById('ov-ai-tbody').innerHTML = analytics.recentSightings
        .slice(0, 5)
        .map((sg) => {
          const cls = sg.aiStatus === 'Verified' ? 'status-green' : sg.aiStatus === 'Flagged' ? 'status-red' : 'status-orange';
          return `<tr>
                    <td><strong>${sg.tagId}</strong></td>
                    <td>${sg.ulb}<div style="font-size:11px;color:var(--text-muted);">${sg.ward}</div></td>
                    <td>${sg.detectedSpecies || 'Canine'} (${sg.aiConfidence ? sg.aiConfidence + '%' : '—'})</td>
                    <td><span class="status-badge ${cls}">${sg.aiStatus}</span></td>
                  </tr>`;
        })
        .join('');

      window.PawChrome.refreshIcons();
    } catch (err) {
      window.PawChrome.toast('Overview Load Error', err.message, 'error');
    }
  }

  ulbSelect?.addEventListener('change', loadOverview);
  loadOverview();
});
