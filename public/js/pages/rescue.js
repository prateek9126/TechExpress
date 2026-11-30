/* ==========================================================================
   PawRakshak AI Command Center — Rescue Dispatch, Distance & Approval
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  window.PawChrome.init('rescue');

  const ulbSelect = document.getElementById('res-ulb-filter');
  const map = L.map('res-dispatch-map', {
    center: [20.2961, 85.8245],
    zoom: 13,
    zoomControl: true
  });

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  const mapLayer = L.layerGroup().addTo(map);

  let complaints = [];
  let ops = [];
  let teams = [];
  let selectedComplaint = null;

  function haversineKm(lat1, lng1, lat2, lng2) {
    const toRad = (d) => (d * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return Number((2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
  }

  function pinIcon(color, sym) {
    return L.divIcon({
      className: 'res-pin',
      html: `<div style="width:24px;height:24px;border-radius:50%;background:${color};color:#fff;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 2px 5px rgba(0,0,0,0.35);">${sym}</div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12]
    });
  }

  function renderMapAndTeams() {
    mapLayer.clearLayers();
    const incLat = selectedComplaint?.lat || 20.2961;
    const incLng = selectedComplaint?.lng || 85.8245;

    if (selectedComplaint) {
      document.getElementById('res-selected-badge').textContent = selectedComplaint.ticketCode;
      document.getElementById('res-map-sub').textContent = `${selectedComplaint.ulb} • ${selectedComplaint.ward} (${incLat.toFixed(4)}, ${incLng.toFixed(4)})`;

      if (selectedComplaint.lat && selectedComplaint.lng) {
        L.marker([incLat, incLng], { icon: pinIcon('#dc2626', '!') })
          .bindPopup(`<strong>${selectedComplaint.ticketCode}</strong><br>${selectedComplaint.category}<br>${selectedComplaint.ward}`)
          .addTo(mapLayer)
          .openPopup();
        map.setView([incLat, incLng], 13);
      }
    }

    const teamsWithDist = teams
      .map((t) => ({
        ...t,
        distKm: haversineKm(incLat, incLng, t.lat, t.lng)
      }))
      .sort((a, b) => a.distKm - b.distKm);

    teamsWithDist.forEach((t) => {
      L.marker([t.lat, t.lng], { icon: pinIcon('#0d9488', 'R') })
        .bindPopup(`<strong>${t.name}</strong><br>${t.status}<br>Est. Distance: ${t.distKm} km`)
        .addTo(mapLayer);

      if (selectedComplaint && selectedComplaint.lat && selectedComplaint.lng && t.ulb === selectedComplaint.ulb) {
        L.polyline([[t.lat, t.lng], [incLat, incLng]], { color: '#0f2942', weight: 1.5, dashArray: '4 4', opacity: 0.65 }).addTo(mapLayer);
      }
    });

    document.getElementById('res-teams-tbody').innerHTML = teamsWithDist
      .map((t) => {
        const eta = Math.max(5, Math.round(t.distKm * 3.2));
        return `
          <tr>
            <td><strong>${t.name}</strong><div style="font-size:11px;color:var(--text-muted);">Crew: ${t.crew}</div></td>
            <td><strong>${t.ulb}</strong><div style="font-size:11px;color:var(--text-muted);">${t.status}</div></td>
            <td><strong>${t.distKm} km</strong><div style="font-size:11px;color:var(--text-muted);">~${eta} mins ETA</div></td>
            <td>
              <button type="button" class="btn btn-navy btn-xs assign-squad-btn"
                data-squad="${t.name}" data-blat="${t.lat}" data-blng="${t.lng}" data-eta="${eta}">
                Assign Squad
              </button>
            </td>
          </tr>
        `;
      })
      .join('');

    document.querySelectorAll('.assign-squad-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!selectedComplaint) {
          window.PawChrome.toast('Select Incident', 'Select a complaint row first to assign a rescue team.', 'warning');
          return;
        }
        try {
          const created = await window.PawAPI.post('/api/rescue-operations', {
            complaintId: selectedComplaint.id,
            ulb: selectedComplaint.ulb,
            location: selectedComplaint.ward,
            lat: selectedComplaint.lat || 20.2961,
            lng: selectedComplaint.lng || 85.8245,
            baseLat: btn.dataset.blat,
            baseLng: btn.dataset.blng,
            squadName: btn.dataset.squad,
            missionType: selectedComplaint.category,
            priority: selectedComplaint.severity,
            etaMinutes: Number(btn.dataset.eta)
          });
          window.PawChrome.toast('Squad Assigned', `${created.missionCode} (${created.approvalStatus}) logged to rescueOperations.json.`, 'success');
          await loadRescueData();
        } catch (err) {
          window.PawChrome.toast('Assignment Error', err.message, 'warning');
        }
      });
    });

    renderTimeline();
  }

  function renderTimeline() {
    const codeEl = document.getElementById('res-timeline-code');
    const bodyEl = document.getElementById('res-timeline-body');
    if (!selectedComplaint) {
      codeEl.textContent = '—';
      bodyEl.textContent = 'Select a complaint to view incident timeline.';
      return;
    }

    const linkedOp = ops.find((o) => o.complaintId === selectedComplaint.id);
    codeEl.textContent = linkedOp ? `${selectedComplaint.ticketCode} / ${linkedOp.missionCode}` : selectedComplaint.ticketCode;

    const events = [
      { time: selectedComplaint.createdAt, event: `Complaint filed (${selectedComplaint.category} • ${selectedComplaint.severity}) by ${selectedComplaint.reporterName}` },
      ...(linkedOp && Array.isArray(linkedOp.timeline) ? linkedOp.timeline : [])
    ];

    bodyEl.innerHTML = `
      <div style="margin-bottom:12px;font-size:12.5px;border-bottom:1px solid var(--border-light);padding-bottom:8px;">
        <strong style="color:var(--navy-900);">${selectedComplaint.ulb} &mdash; ${selectedComplaint.ward}</strong>
        <div style="color:var(--text-secondary);margin-top:3px;">${selectedComplaint.description}</div>
      </div>
      <div class="cc-timeline">
        ${events
          .map(
            (ev, idx) => `<div class="cc-timeline-item ${idx === 0 ? 'alert' : ''}">
                      <div style="font-family:var(--font-mono);font-size:11px;font-weight:700;color:var(--teal-700);margin-bottom:2px;">${window.PawChrome.formatIst(ev.time)}</div>
                      <div style="font-size:12.5px;color:var(--text-primary);">${ev.event}</div>
                    </div>`
          )
          .join('')}
      </div>
    `;
  }

  async function loadRescueData() {
    const ulb = ulbSelect?.value || 'ALL';
    try {
      const [cmpRes, opsRes, resources] = await Promise.all([
        window.PawAPI.get(`/api/complaints?ulb=${encodeURIComponent(ulb)}`),
        window.PawAPI.get(`/api/rescue-operations?ulb=${encodeURIComponent(ulb)}`),
        window.PawAPI.get('/api/gis/resources')
      ]);

      complaints = cmpRes;
      ops = opsRes;
      teams = resources.rescueTeams;

      const openCount = complaints.filter((c) => c.status !== 'Resolved').length;
      const critCount = complaints.filter((c) => c.severity === 'Critical' && c.status !== 'Resolved').length;
      const activeOps = ops.filter((o) => o.status !== 'Completed').length;
      const doneOps = ops.filter((o) => o.status === 'Completed').length;

      window.PawChrome.animateCounter(document.getElementById('res-kpi-open'), openCount);
      window.PawChrome.animateCounter(document.getElementById('res-kpi-crit'), critCount);
      window.PawChrome.animateCounter(document.getElementById('res-kpi-active'), activeOps);
      window.PawChrome.animateCounter(document.getElementById('res-kpi-done'), doneOps);

      if (!selectedComplaint || !complaints.some((c) => c.id === selectedComplaint.id)) {
        selectedComplaint = complaints[0] || null;
      } else {
        selectedComplaint = complaints.find((c) => c.id === selectedComplaint.id);
      }

      document.getElementById('cmp-count').textContent = complaints.length;
      document.getElementById('ops-count').textContent = `${ops.length} Missions`;

      document.getElementById('res-complaints-tbody').innerHTML = complaints
        .map((c) => {
          const sevCls = c.severity === 'Critical' ? 'status-red' : c.severity === 'High' ? 'status-orange' : 'status-blue';
          const stCls = c.status === 'Resolved' ? 'status-green' : 'status-orange';
          const isSel = selectedComplaint?.id === c.id;
          return `
            <tr style="${isSel ? 'background:#eff6ff;' : ''}">
              <td><strong>${c.ticketCode}</strong><div style="font-size:10.5px;color:var(--text-muted);">${window.PawChrome.formatIst(c.createdAt)}</div></td>
              <td><strong>${c.ulb}</strong><div style="font-size:11px;color:var(--text-muted);">${c.ward}</div></td>
              <td>${c.category}</td>
              <td><span class="status-badge ${sevCls}">${c.severity}</span></td>
              <td><span class="status-badge ${stCls}">${c.status}</span></td>
              <td><button type="button" class="btn btn-xs ${isSel ? 'btn-navy' : ''} sel-cmp-btn" data-id="${c.id}">Select</button></td>
            </tr>
          `;
        })
        .join('');

      document.querySelectorAll('.sel-cmp-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedComplaint = complaints.find((c) => c.id === btn.dataset.id) || null;
          loadRescueData();
        });
      });

      document.getElementById('res-ops-tbody').innerHTML = ops
        .map((op) => {
          const stCls = op.status === 'Completed' ? 'status-green' : op.status === 'Pending Approval' ? 'status-orange' : 'status-navy';
          const appCls = op.approvalStatus === 'Approved' ? 'status-green' : 'status-orange';
          const pCls = op.priority === 'Critical' ? 'status-red' : op.priority === 'High' ? 'status-orange' : 'status-blue';
          const needsApproval = op.approvalStatus !== 'Approved';

          return `
            <tr>
              <td><strong>${op.missionCode}</strong><div style="font-size:11px;color:var(--text-muted);">${op.missionType}</div></td>
              <td><strong>${op.squadName}</strong><div style="font-size:11px;color:var(--text-muted);">${op.ulb} • ${op.location}</div></td>
              <td><span class="status-badge ${pCls}">${op.priority}</span></td>
              <td>
                <span class="status-badge ${appCls}">${op.approvalStatus || 'Approved'}</span>
                ${op.approvedBy ? `<div style="font-size:10.5px;color:var(--text-muted);">${op.approvedBy}</div>` : ''}
              </td>
              <td><span class="status-badge ${stCls}">${op.status}</span></td>
              <td>
                <div style="display:flex;gap:4px;flex-wrap:wrap;">
                  ${needsApproval ? `<button type="button" class="btn btn-navy btn-xs approve-op-btn" data-id="${op.id}">Approve (Municipal)</button>` : ''}
                  ${op.status !== 'Completed' && !needsApproval ? `<button type="button" class="btn btn-xs onsite-op-btn" data-id="${op.id}">On Site</button>` : ''}
                  ${op.status !== 'Completed' ? `<button type="button" class="btn btn-green btn-xs complete-op-btn" data-id="${op.id}">Complete</button>` : '<span style="color:var(--status-green);font-weight:700;font-size:11px;">Closed</span>'}
                </div>
              </td>
            </tr>
          `;
        })
        .join('');

      document.querySelectorAll('.approve-op-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            await window.PawAPI.patch(`/api/rescue-operations/${btn.dataset.id}/approve`, {});
            window.PawChrome.toast('Assignment Approved', 'Municipal Officer approved dispatch in rescueOperations.json.', 'success');
            loadRescueData();
          } catch (err) {
            window.PawChrome.toast('Municipal Auth Required', err.message, 'warning');
          }
        });
      });

      document.querySelectorAll('.onsite-op-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            await window.PawAPI.patch(`/api/rescue-operations/${btn.dataset.id}`, { status: 'On Site', etaMinutes: 0 });
            window.PawChrome.toast('Status Updated', 'Squad marked On Site.', 'info');
            loadRescueData();
          } catch (err) {
            window.PawChrome.toast('Update Failed', err.message, 'warning');
          }
        });
      });

      document.querySelectorAll('.complete-op-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            await window.PawAPI.patch(`/api/rescue-operations/${btn.dataset.id}`, { status: 'Completed', etaMinutes: 0 });
            window.PawChrome.toast('Mission Completed', 'Updated rescueOperations.json & linked complaint status.', 'success');
            loadRescueData();
          } catch (err) {
            window.PawChrome.toast('Update Failed', err.message, 'warning');
          }
        });
      });

      renderMapAndTeams();
    } catch (err) {
      window.PawChrome.toast('Load Error', err.message, 'error');
    }
  }

  ulbSelect?.addEventListener('change', loadRescueData);
  loadRescueData();
});
