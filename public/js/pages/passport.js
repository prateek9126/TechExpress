/* ==========================================================================
   PawRakshak AI Command Center — Digital Animal Healthcare Passport & QR
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  window.PawChrome.init('passport');

  const params = new URLSearchParams(window.location.search);
  let activeTag = params.get('tag') || 'OD-BMC-00001';
  let currentData = null;
  let allAnimals = [];
  let qrScanner = null;

  const map = L.map('pp-leaflet-map', {
    center: [20.2961, 85.8245],
    zoom: 14,
    zoomControl: true
  });

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  const markerLayer = L.layerGroup().addTo(map);

  function extractTagFromQrText(decodedText) {
    const raw = String(decodedText || '').trim();
    try {
      const url = new URL(raw);
      const t = url.searchParams.get('tag');
      if (t) return t.trim();
    } catch (_) {
      // Not a full URL
    }
    const m = raw.match(/(OD|PRK)-[A-Z]+-\d+/i);
    return m ? m[0].toUpperCase() : raw;
  }

  function renderLocationMap(animal) {
    markerLayer.clearLayers();
    const loc = animal.lastReportedLocation || {
      address: `${animal.ward}, ${animal.ulb}`,
      lat: animal.lat || 20.2961,
      lng: animal.lng || 85.8245,
      reportedAt: animal.createdAt,
      source: 'Registered Ward'
    };

    const color =
      animal.arvStatus === 'Vaccinated' ? '#15803d' : animal.arvStatus === 'Unvaccinated' ? '#b91c1c' : '#c2410c';

    const icon = L.divIcon({
      className: 'paw-passport-marker',
      html: `<div style="width:28px;height:28px;border-radius:50%;background:${color};color:#fff;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 2px 6px rgba(11,34,57,0.38);"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="8" r="2"/><circle cx="15" cy="8" r="2"/><circle cx="6.5" cy="12" r="1.8"/><circle cx="17.5" cy="12" r="1.8"/><path d="M8 17.5c0-2 1.8-3.5 4-3.5s4 1.5 4 3.5c0 1.4-1.1 2.5-2.5 2.5h-3C9.1 20 8 18.9 8 17.5z"/></svg></div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
      popupAnchor: [0, -14]
    });

    const marker = L.marker([loc.lat, loc.lng], { icon }).addTo(markerLayer);
    marker
      .bindPopup(`
        <div style="font-family:'Plus Jakarta Sans',Inter,sans-serif;min-width:220px;font-size:12px;">
          <div style="font-weight:800;color:#0b2239;">${animal.tagId} &mdash; ${animal.name}</div>
          <div style="margin:3px 0;color:#334155;">${loc.address}</div>
          <div><strong>ARV:</strong> ${animal.arvStatus} | <strong>ABC:</strong> ${animal.abcStatus}</div>
          <div style="margin-top:4px;font-size:11px;color:#64748b;">
            ${loc.source || 'Voluntary Sighting'} &bull; ${window.PawChrome.formatIst(loc.reportedAt)}
          </div>
        </div>
      `)
      .openPopup();

    map.setView([loc.lat, loc.lng], 14);
  }

  function computeReminderInfo(animal) {
    if (!animal.arvExpiryDate || !/^\d{4}-\d{2}-\d{2}$/.test(animal.arvExpiryDate)) {
      return {
        cls: animal.arvStatus === 'Unvaccinated' ? 'unvax' : 'due',
        title: 'Vaccination Schedule Pending',
        desc: 'No valid ARV booster due date recorded. Schedule immediate veterinary vaccination.'
      };
    }
    const exp = new Date(animal.arvExpiryDate);
    const diffDays = Math.ceil((exp.getTime() - Date.now()) / 86400000);
    if (diffDays < 0) {
      return {
        cls: 'unvax',
        title: `ARV Booster Overdue (${Math.abs(diffDays)} days ago)`,
        desc: `Due date was ${animal.arvExpiryDate}. Priority re-vaccination recommended.`
      };
    }
    if (diffDays <= 45) {
      return {
        cls: 'due',
        title: `Next Vaccination Due in ${diffDays} Days`,
        desc: `Scheduled ARV booster date: ${animal.arvExpiryDate}.`
      };
    }
    return {
      cls: '',
      title: `Immunization Active — Valid for ${diffDays} Days`,
      desc: `Next ARV booster reminder scheduled on ${animal.arvExpiryDate}.`
    };
  }

  async function loadPassport(tagOrId, updateUrl = true) {
    try {
      const res = await window.PawAPI.get(`/api/animals/${encodeURIComponent(tagOrId)}`);
      currentData = res;
      const { animal, qrDataUrl, passportUrl, replacedFrom, vaccinations, sterilizations } = res;
      activeTag = animal.tagId;

      if (updateUrl) {
        const nextUrl = `${window.location.pathname}?tag=${encodeURIComponent(animal.tagId)}`;
        window.history.replaceState({}, '', nextUrl);
      }

      document.getElementById('pp-search-input').value = animal.tagId;
      document.getElementById('pp-left-id').textContent = animal.tagId;

      const noticeEl = document.getElementById('pp-replaced-notice');
      if (replacedFrom) {
        noticeEl.innerHTML = `<div class="status-badge status-orange" style="padding:6px 10px;">Notice: Previous tag ${replacedFrom} was replaced. Active ID is now ${animal.tagId}.</div>`;
      } else {
        noticeEl.innerHTML = '';
      }

      const vaxCls =
        animal.arvStatus === 'Vaccinated' ? 'status-green' : animal.arvStatus === 'Unvaccinated' ? 'status-red' : 'status-orange';
      const abcCls = animal.abcStatus === 'Sterilized' ? 'status-green' : 'status-orange';
      const vetVer = animal.vetVerification || {};
      const vetCls = vetVer.verified ? 'status-green' : 'status-orange';

      // LEFT CARD: Healthcare Identity Card
      document.getElementById('pp-left-panel').innerHTML = `
        <div class="pp-photo-frame">
          <img src="${animal.photoUrl}" alt="${animal.name}">
          <div class="pp-photo-overlay">
            <span class="status-badge ${vaxCls}">ARV: ${animal.arvStatus.toUpperCase()}</span>
            <span class="status-badge ${abcCls}">${animal.abcStatus.toUpperCase()}</span>
          </div>
        </div>

        <div style="font-size:19px;font-weight:800;color:var(--navy-900);line-height:1.2;">${animal.name}</div>
        <div style="font-size:12.5px;font-weight:600;color:var(--text-muted);margin:3px 0 12px;">
          ${animal.species || 'Canine'} &bull; ${animal.breed || 'Indian Pariah'} &bull; ${animal.gender}
        </div>

        <div id="pp-collar-printable" style="border:1px solid var(--border-light);border-radius:var(--radius-md);background:var(--bg-subtle);padding:12px;margin-bottom:12px;">
          <div style="font-size:10px;font-weight:800;color:var(--teal-700);text-transform:uppercase;letter-spacing:0.06em;">
            OFFICIAL QR COLLAR TAG
          </div>
          <img src="${qrDataUrl}" alt="QR Code for ${animal.tagId}" style="width:168px;height:168px;margin:8px auto;display:block;border:1px solid var(--border-light);border-radius:var(--radius-sm);background:#fff;padding:4px;">
          <div style="font-size:13px;font-weight:800;color:var(--navy-900);font-family:var(--font-mono);">${animal.tagId}</div>
          <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">${animal.ulb} &bull; ${animal.ward}</div>
        </div>

        <div style="display:flex;flex-direction:column;gap:7px;">
          <a href="/api/animals/${encodeURIComponent(animal.tagId)}/qr.png" download="${animal.tagId}-qr.png" class="btn btn-navy"><i data-lucide="download"></i> Download QR Tag (PNG)</a>
          <button type="button" id="pp-print-collar-btn" class="btn"><i data-lucide="printer"></i> Print Physical Collar Tag</button>
          <button type="button" id="pp-replace-qr-btn" class="btn"><i data-lucide="refresh-cw"></i> Replace Lost / Damaged QR</button>
        </div>

        ${
          Array.isArray(animal.replacedTags) && animal.replacedTags.length
            ? `<div style="margin-top:12px;text-align:left;font-size:11px;border-top:1px solid var(--border-light);padding-top:8px;color:var(--text-secondary);">
                <strong>Replaced Tag History:</strong>
                ${animal.replacedTags.map((rt) => `<div>${rt.oldTagId} &rarr; ${rt.newTagId} (${rt.reason})</div>`).join('')}
              </div>`
            : ''
        }
      `;

      document.getElementById('pp-print-collar-btn')?.addEventListener('click', () => {
        const w = window.open('', '_blank', 'width=420,height=540');
        w.document.write(`
          <html><head><title>QR Collar Tag - ${animal.tagId}</title></head>
          <body style="font-family:Arial,sans-serif;text-align:center;padding:24px;">
            <div style="border:2px solid #0b2239;border-radius:10px;padding:18px;display:inline-block;">
              <div style="font-size:11px;font-weight:bold;color:#0d9488;">PAWRAKSHAK AI &bull; ODISHA ULB</div>
              <img src="${qrDataUrl}" style="width:200px;height:200px;display:block;margin:10px auto;">
              <div style="font-size:18px;font-weight:bold;color:#0b2239;">${animal.tagId}</div>
              <div style="font-size:12px;margin-top:4px;">${animal.name} (${animal.ulb})</div>
              <div style="font-size:11px;margin-top:4px;color:#475569;">Scan for Digital Healthcare Passport</div>
            </div>
            <script>window.onload=function(){window.print();}</script>
          </body></html>
        `);
        w.document.close();
      });

      document.getElementById('pp-replace-qr-btn')?.addEventListener('click', () => {
        document.getElementById('replace-qr-modal').classList.add('open');
      });

      // RIGHT PANEL: Reminder Banner + Clinical Grid + Vet Verification + Vax History + Medical Timeline
      const loc = animal.lastReportedLocation || {};
      const medHistory = Array.isArray(animal.medicalHistory) ? animal.medicalHistory : [];
      const reminder = computeReminderInfo(animal);

      const timelineItems = [
        ...medHistory.map((m) => ({
          date: m.date,
          title: m.type,
          notes: m.notes,
          actor: `${m.vetName || 'Vet Officer'} (${m.ovcBadgeId || 'OVC'})`,
          facility: m.facility || ''
        })),
        ...sterilizations.map((s) => ({
          date: s.surgeryDate,
          title: `ABC Sterilization: ${s.procedure}`,
          notes: `${s.earNotch} &bull; ${s.status}`,
          actor: s.surgeon,
          facility: s.center
        }))
      ].sort((a, b) => String(b.date).localeCompare(String(a.date)));

      document.getElementById('pp-right-panel').innerHTML = `
        <!-- Next Vaccination Reminder Banner -->
        <div class="pp-reminder-box ${reminder.cls}">
          <div style="display:flex;align-items:center;gap:10px;">
            <i data-lucide="calendar-clock" style="width:20px;height:20px;flex-shrink:0;"></i>
            <div>
              <div style="font-weight:800;font-size:13px;color:var(--navy-900);">${reminder.title}</div>
              <div style="font-size:12px;color:var(--text-secondary);">${reminder.desc}</div>
            </div>
          </div>
          <span class="status-badge ${vaxCls}">${animal.arvStatus.toUpperCase()}</span>
        </div>

        <!-- Veterinary Verification & Clinical Metadata Grid -->
        <div class="pp-meta-grid">
          <div class="pp-meta-cell">
            <div class="pp-meta-label">Veterinary Verification</div>
            <div class="pp-meta-val" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span class="status-badge ${vetCls}">${vetVer.verified ? 'VERIFIED BY VET' : 'PENDING VERIFICATION'}</span>
              <span style="font-size:12px;font-weight:600;color:var(--text-secondary);">${vetVer.officerName || animal.vetOfficer} (${vetVer.ovcBadgeId || 'OVC-OD'})</span>
            </div>
          </div>

          <div class="pp-meta-cell">
            <div class="pp-meta-label">Sterilization &amp; Ear-Notch</div>
            <div class="pp-meta-val" style="display:flex;align-items:center;gap:8px;">
              <span class="status-badge ${abcCls}">${animal.abcStatus}</span>
              <span style="font-size:12px;color:var(--text-secondary);font-weight:500;">${animal.earNotchVerified ? 'V-Notch Verified' : 'No Ear-Notch'}</span>
            </div>
          </div>

          <div class="pp-meta-cell">
            <div class="pp-meta-label">Physical Profile &amp; Microchip</div>
            <div class="pp-meta-val">${animal.coatColor} &bull; Est. Age: ${animal.approxAge}</div>
            <div style="font-size:11px;color:var(--text-muted);font-family:var(--font-mono);margin-top:2px;">Microchip: ${animal.microchipId || 'Not Implanted'}</div>
          </div>

          <div class="pp-meta-cell">
            <div class="pp-meta-label">Last Reported Location (Voluntary)</div>
            <div class="pp-meta-val" style="font-size:12.5px;">${loc.address || `${animal.ward}, ${animal.ulb}`}</div>
            <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">${loc.source || 'Voluntary Sighting'} &bull; ${window.PawChrome.formatIst(loc.reportedAt || animal.createdAt)}</div>
          </div>
        </div>

        <div style="font-size:11px;color:var(--text-muted);margin-bottom:14px;padding:7px 10px;background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:var(--radius-sm);font-family:var(--font-mono);word-break:break-all;">
          <strong>Public Passport URL:</strong> ${passportUrl}
        </div>

        <!-- Vaccination History -->
        <h3 style="font-size:12.5px;font-weight:800;color:var(--navy-900);text-transform:uppercase;letter-spacing:0.03em;margin-bottom:8px;display:flex;align-items:center;gap:6px;">
          <i data-lucide="syringe" style="width:14px;height:14px;color:var(--teal-600);"></i>
          Vaccination History (vaccinations.json)
        </h3>
        <div class="table-wrap" style="margin-bottom:16px;border:1px solid var(--border-light);border-radius:var(--radius-sm);">
          <table class="cc-table">
            <thead>
              <tr><th>Date</th><th>Vaccine</th><th>Batch #</th><th>Veterinarian &amp; Facility</th><th>Next Due</th><th>Status</th></tr>
            </thead>
            <tbody>
              ${
                vaccinations.length
                  ? vaccinations
                      .map(
                        (v) => `<tr>
                                  <td style="white-space:nowrap;">${v.dateAdministered}</td>
                                  <td><strong>${v.vaccineType}</strong></td>
                                  <td style="font-family:var(--font-mono);font-size:11.5px;">${v.batchNumber}</td>
                                  <td>${v.administeredBy} &bull; ${v.facility}</td>
                                  <td>${v.nextDueDate}</td>
                                  <td><span class="status-badge ${v.status === 'Valid' ? 'status-green' : 'status-orange'}">${v.status}</span></td>
                                </tr>`
                      )
                      .join('')
                  : `<tr><td colspan="6" style="color:var(--text-muted);text-align:center;">No vaccination doses logged yet.</td></tr>`
              }
            </tbody>
          </table>
        </div>

        <!-- Chronological Medical Timeline -->
        <h3 style="font-size:12.5px;font-weight:800;color:var(--navy-900);text-transform:uppercase;letter-spacing:0.03em;margin-bottom:10px;display:flex;align-items:center;gap:6px;">
          <i data-lucide="history" style="width:14px;height:14px;color:var(--teal-600);"></i>
          Medical &amp; Sterilization Timeline
        </h3>
        ${
          timelineItems.length
            ? `<div class="cc-timeline">
                ${timelineItems
                  .map(
                    (t) => `
                    <div class="cc-timeline-item">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:3px;">
                        <strong style="color:var(--navy-900);font-size:13px;">${t.title}</strong>
                        <span style="font-family:var(--font-mono);font-size:11px;font-weight:700;color:var(--teal-700);">${t.date}</span>
                      </div>
                      <div style="font-size:12px;color:var(--text-secondary);margin-bottom:4px;">${t.notes}</div>
                      <div style="font-size:11px;color:var(--text-muted);">${t.actor}${t.facility ? ` &bull; ${t.facility}` : ''}</div>
                    </div>`
                  )
                  .join('')}
              </div>`
            : `<div style="font-size:12px;color:var(--text-muted);padding:10px;border:1px solid var(--border-light);border-radius:var(--radius-sm);">No clinical history recorded yet.</div>`
        }
      `;

      renderLocationMap(animal);
      window.PawChrome.refreshIcons();
    } catch (err) {
      window.PawChrome.toast('Passport Lookup Failed', err.message, 'warning');
    }
  }

  async function initPresets() {
    try {
      allAnimals = await window.PawAPI.get('/api/animals');
      const wrap = document.getElementById('pp-presets');
      wrap.innerHTML = allAnimals
        .map((a) => `<button type="button" class="btn btn-xs pp-preset-btn" data-tag="${a.tagId}">${a.tagId} (${a.ulb.slice(0, 3).toUpperCase()})</button>`)
        .join('');
      wrap.querySelectorAll('.pp-preset-btn').forEach((b) => {
        b.addEventListener('click', () => loadPassport(b.dataset.tag));
      });
    } catch (_) {}
  }

  // HTML5-QRCode Camera & File Scanning
  const startCamBtn = document.getElementById('pp-start-cam-btn');
  const stopCamBtn = document.getElementById('pp-stop-cam-btn');

  async function stopScanner() {
    if (qrScanner) {
      try {
        await qrScanner.stop();
        await qrScanner.clear();
      } catch (_) {}
      qrScanner = null;
    }
    startCamBtn.style.display = 'inline-flex';
    stopCamBtn.style.display = 'none';
  }

  startCamBtn?.addEventListener('click', async () => {
    if (typeof Html5Qrcode === 'undefined') {
      window.PawChrome.toast('Scanner Library Unavailable', 'HTML5-QRCode script failed to load. Use Manual ID or Simulate Scan.', 'warning');
      return;
    }
    try {
      qrScanner = new Html5Qrcode('html5-qr-reader');
      startCamBtn.style.display = 'none';
      stopCamBtn.style.display = 'inline-flex';
      await qrScanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 190, height: 190 } },
        async (decodedText) => {
          const tag = extractTagFromQrText(decodedText);
          await stopScanner();
          window.PawChrome.toast('QR Code Scanned', `Opening passport for ${tag}...`, 'success');
          loadPassport(tag);
        }
      );
    } catch (err) {
      await stopScanner();
      window.PawChrome.toast('Camera Unavailable', 'Camera permission denied or no webcam found. Try "Scan QR Image File" or "Simulate Scan".', 'warning');
    }
  });

  stopCamBtn?.addEventListener('click', stopScanner);

  document.getElementById('pp-qr-file')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file || typeof Html5Qrcode === 'undefined') return;
    try {
      const fileScanner = new Html5Qrcode('html5-qr-reader');
      const decodedText = await fileScanner.scanFile(file, true);
      const tag = extractTagFromQrText(decodedText);
      window.PawChrome.toast('QR Image Decoded', `Opening passport for ${tag}...`, 'success');
      loadPassport(tag);
    } catch {
      window.PawChrome.toast('Decode Failed', 'Could not detect a valid PawRakshak QR code in that image.', 'error');
    }
  });

  document.getElementById('pp-sim-scan-btn')?.addEventListener('click', () => {
    if (!allAnimals.length) return;
    const pick = allAnimals[Math.floor(Math.random() * allAnimals.length)];
    window.PawChrome.toast('QR Simulated', `Decoded ${pick.tagId} — opening passport.`, 'success');
    loadPassport(pick.tagId);
  });

  document.getElementById('pp-search-btn')?.addEventListener('click', () => {
    const q = document.getElementById('pp-search-input').value.trim();
    if (q) loadPassport(q);
  });
  document.getElementById('pp-search-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const q = e.target.value.trim();
      if (q) loadPassport(q);
    }
  });

  // Update Medical Record Modal (Authorized Vet Only)
  const medModal = document.getElementById('med-modal');
  document.getElementById('pp-add-med-btn')?.addEventListener('click', () => {
    const user = window.PawAPI.getUser();
    const banner = document.getElementById('med-vet-banner');
    if (user && user.role === 'veterinarian') {
      banner.innerHTML = `<div class="status-badge status-green" style="padding:5px 10px;">Authorized Vet: ${user.name} (${user.badgeId || 'OVC'})</div>`;
    } else {
      banner.innerHTML = `<div class="status-badge status-red" style="padding:5px 10px;">Restricted: Only authorized Veterinarians can update medical records. <a href="login.html" style="text-decoration:underline;margin-left:6px;">Sign in as Vet</a></div>`;
    }
    medModal.classList.add('open');
  });
  document.getElementById('med-modal-close')?.addEventListener('click', () => medModal.classList.remove('open'));
  document.getElementById('med-modal-cancel')?.addEventListener('click', () => medModal.classList.remove('open'));

  document.getElementById('med-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentData?.animal) return;
    try {
      const payload = {
        type: document.getElementById('med-type').value,
        facility: document.getElementById('med-facility').value,
        notes: document.getElementById('med-notes').value
      };
      const arv = document.getElementById('med-arv').value;
      const nextDate = document.getElementById('med-next-date').value;
      const abc = document.getElementById('med-abc').value;
      if (arv) payload.arvStatus = arv;
      if (nextDate) payload.arvExpiryDate = nextDate;
      if (abc) payload.abcStatus = abc;

      await window.PawAPI.post(`/api/animals/${currentData.animal.id}/medical-records`, payload);
      medModal.classList.remove('open');
      e.target.reset();
      window.PawChrome.toast('Medical Record Saved', `Updated ${currentData.animal.tagId} medical history.`, 'success');
      loadPassport(currentData.animal.tagId, false);
    } catch (err) {
      window.PawChrome.toast('Authorization Required', err.message, 'error');
    }
  });

  // Replace Lost/Damaged QR Modal
  const repModal = document.getElementById('replace-qr-modal');
  document.getElementById('repqr-close')?.addEventListener('click', () => repModal.classList.remove('open'));
  document.getElementById('repqr-cancel')?.addEventListener('click', () => repModal.classList.remove('open'));
  document.getElementById('replace-qr-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentData?.animal) return;
    try {
      const res = await window.PawAPI.post(`/api/animals/${currentData.animal.id}/replace-qr`, {
        reason: document.getElementById('repqr-reason').value
      });
      repModal.classList.remove('open');
      window.PawChrome.toast('QR Tag Replaced', `Issued new ID ${res.newTagId} (archived ${res.oldTagId}).`, 'success');
      initPresets();
      loadPassport(res.newTagId);
    } catch (err) {
      window.PawChrome.toast('Authorization Required', err.message, 'error');
    }
  });

  // Report Injury or Illness Modal
  const injModal = document.getElementById('injury-modal');
  const openInjuryModal = () => {
    if (currentData?.animal) {
      document.getElementById('inj-ward').value = currentData.animal.ward;
    }
    injModal.classList.add('open');
  };
  document.getElementById('pp-report-btn')?.addEventListener('click', openInjuryModal);
  document.getElementById('pp-top-injury-btn')?.addEventListener('click', openInjuryModal);
  document.getElementById('inj-close')?.addEventListener('click', () => injModal.classList.remove('open'));
  document.getElementById('inj-cancel')?.addEventListener('click', () => injModal.classList.remove('open'));

  document.getElementById('injury-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const animal = currentData?.animal;
    try {
      const created = await window.PawAPI.post('/api/complaints', {
        ulb: animal?.ulb || 'Bhubaneswar',
        ward: document.getElementById('inj-ward').value,
        category: document.getElementById('inj-cat').value,
        severity: document.getElementById('inj-sev').value,
        reporterPhone: document.getElementById('inj-phone').value,
        tagId: animal?.tagId || activeTag,
        lat: animal?.lastReportedLocation?.lat || animal?.lat || 20.2961,
        lng: animal?.lastReportedLocation?.lng || animal?.lng || 85.8245,
        description: document.getElementById('inj-desc').value
      });
      injModal.classList.remove('open');
      e.target.reset();
      window.PawChrome.toast('Distress Report Filed', `Ticket ${created.ticketCode} sent to ULB Rescue Dispatch.`, 'success');
    } catch (err) {
      window.PawChrome.toast('Report Error', err.message, 'error');
    }
  });

  // Voluntary Sighting Submission Modal
  const sightModal = document.getElementById('sighting-modal');
  document.getElementById('pp-open-sighting-btn')?.addEventListener('click', () => {
    const a = currentData?.animal;
    document.getElementById('sight-ward').value = a?.ward || 'Ward 24 — Saheed Nagar';
    document.getElementById('sight-lat').value = a?.lastReportedLocation?.lat || a?.lat || 20.2961;
    document.getElementById('sight-lng').value = a?.lastReportedLocation?.lng || a?.lng || 85.8245;
    sightModal.classList.add('open');
  });
  document.getElementById('sight-close')?.addEventListener('click', () => sightModal.classList.remove('open'));
  document.getElementById('sight-cancel')?.addEventListener('click', () => sightModal.classList.remove('open'));

  document.getElementById('sighting-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const a = currentData?.animal;
    try {
      await window.PawAPI.post('/api/sightings', {
        tagId: a?.tagId || activeTag,
        ulb: a?.ulb || 'Bhubaneswar',
        ward: document.getElementById('sight-ward').value,
        lat: document.getElementById('sight-lat').value,
        lng: document.getElementById('sight-lng').value,
        voluntaryConsent: document.getElementById('sight-consent').checked,
        detectedFeatures: 'Voluntary Sighting Location Update'
      });
      sightModal.classList.remove('open');
      e.target.reset();
      window.PawChrome.toast('Voluntary Sighting Logged', `Updated last reported location for ${a?.tagId || activeTag}.`, 'success');
      loadPassport(a?.tagId || activeTag, false);
    } catch (err) {
      window.PawChrome.toast('Sighting Error', err.message, 'error');
    }
  });

  initPresets();
  loadPassport(activeTag, false);
});
