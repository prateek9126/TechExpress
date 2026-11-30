/* ==========================================================================
   PawRakshak AI Command Center — Animal Registry & QR Collar Management
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  window.PawChrome.init('registry');

  const tbody = document.getElementById('reg-tbody');
  const countBadge = document.getElementById('reg-count-badge');
  const regModal = document.getElementById('reg-modal');
  const qrModal = document.getElementById('qr-tag-modal');

  async function loadStats() {
    try {
      const s = await window.PawAPI.get('/api/animals/stats');
      window.PawChrome.animateCounter(document.getElementById('reg-kpi-total'), s.total);
      window.PawChrome.animateCounter(document.getElementById('reg-kpi-vaccinated'), s.vaccinated);
      window.PawChrome.animateCounter(document.getElementById('reg-kpi-unvaccinated'), s.unvaccinated);
      window.PawChrome.animateCounter(document.getElementById('reg-kpi-sterilized'), s.sterilized);
      window.PawChrome.animateCounter(document.getElementById('reg-kpi-upcoming'), s.upcomingVaccinations);
    } catch (_) {}
  }

  function renderVetAuthNotice() {
    const noticeEl = document.getElementById('reg-vet-auth-notice');
    const user = window.PawAPI.getUser();
    if (user && user.role === 'veterinarian') {
      noticeEl.innerHTML = `<div class="status-badge status-green" style="width:100%;padding:6px 10px;">Authorized Vet Officer: ${user.name} (${user.badgeId || 'OVC'})</div>`;
    } else {
      noticeEl.innerHTML = `
        <div style="border:1px solid var(--status-orange-border);background:var(--status-orange-bg);color:var(--status-orange);padding:8px 10px;font-size:11.5px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span>Only authorized Veterinary Officers can register animals.</span>
          <a href="login.html" class="btn btn-xs">Sign In as Vet</a>
        </div>
      `;
    }
  }

  async function openQrModal(idOrTag) {
    try {
      const res = await window.PawAPI.get(`/api/animals/${encodeURIComponent(idOrTag)}`);
      const { animal, qrDataUrl, passportUrl } = res;
      document.getElementById('qr-modal-title').textContent = `QR Collar Tag — ${animal.tagId}`;
      document.getElementById('qr-modal-body').innerHTML = `
        <div id="printable-collar-card" style="border:2px solid var(--navy-900);padding:14px;background:#fff;margin-bottom:12px;">
          <div style="font-size:10px;font-weight:800;color:var(--navy-900);letter-spacing:0.06em;text-transform:uppercase;">
            PAWRAKSHAK AI • ODISHA ULB PASSPORT
          </div>
          <img src="${qrDataUrl}" alt="QR Code for ${animal.tagId}" style="width:170px;height:170px;margin:8px auto;display:block;">
          <div style="font-size:16px;font-weight:800;color:var(--navy-900);">${animal.tagId}</div>
          <div style="font-size:11.5px;color:var(--text-secondary);margin-top:2px;">${animal.name} • ${animal.ulb}</div>
          <div style="font-size:10.5px;font-weight:700;margin-top:4px;color:${animal.arvStatus === 'Vaccinated' ? 'var(--status-green)' : 'var(--status-red)'};">
            ARV: ${animal.arvStatus.toUpperCase()} • ABC: ${animal.abcStatus.toUpperCase()}
          </div>
        </div>
        <div style="font-size:11px;color:var(--text-muted);word-break:break-all;margin-bottom:10px;">${passportUrl}</div>
        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
          <a href="/api/animals/${encodeURIComponent(animal.tagId)}/qr.png" class="btn btn-navy btn-xs" download="${animal.tagId}-qr.png">Download QR PNG</a>
          <button type="button" class="btn btn-xs" id="print-collar-btn">Print Collar Tag</button>
          <a href="passport.html?tag=${encodeURIComponent(animal.tagId)}" class="btn btn-xs">Open Passport</a>
        </div>
      `;
      document.getElementById('print-collar-btn')?.addEventListener('click', () => {
        const w = window.open('', '_blank', 'width=420,height=520');
        w.document.write(`<html><head><title>${animal.tagId} Collar Tag</title></head><body style="font-family:Arial,sans-serif;text-align:center;padding:24px;">${document.getElementById('printable-collar-card').outerHTML}<script>window.onload=function(){window.print();}</script></body></html>`);
        w.document.close();
      });
      qrModal.classList.add('open');
    } catch (err) {
      window.PawChrome.toast('QR Load Failed', err.message, 'error');
    }
  }

  async function loadAnimals() {
    const q = document.getElementById('reg-search').value.trim();
    const ulb = document.getElementById('reg-city').value;
    const ward = document.getElementById('reg-ward').value.trim() || 'ALL';
    const arvStatus = document.getElementById('reg-vax').value;
    const abcStatus = document.getElementById('reg-abc').value;

    const params = new URLSearchParams({ ulb, ward, abcStatus, arvStatus });
    if (q) params.set('q', q);

    try {
      const list = await window.PawAPI.get(`/api/animals?${params.toString()}`);
      countBadge.textContent = `${list.length} Records`;

      if (!list.length) {
        tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;color:var(--text-muted);padding:18px;">No matching animal records found.</td></tr>`;
        return;
      }

      tbody.innerHTML = list
        .map((a) => {
          const vaxCls = a.arvStatus === 'Vaccinated' ? 'status-green' : a.arvStatus === 'Unvaccinated' ? 'status-red' : 'status-orange';
          const abcCls = a.abcStatus === 'Sterilized' ? 'status-green' : 'status-orange';
          const vetOk = a.vetVerification?.verified;

          return `
            <tr>
              <td><img src="${a.photoUrl}" alt="${a.name}" style="width:44px;height:44px;object-fit:cover;border-radius:6px;border:1px solid var(--border-light);"></td>
              <td>
                <strong style="color:var(--navy-900);">${a.tagId}</strong>
                <div style="font-size:10.5px;color:var(--text-muted);">${a.microchipId || '—'}</div>
              </td>
              <td>
                <strong>${a.name}</strong>
                <div style="font-size:11px;color:var(--text-muted);">${a.species || 'Canine'} (${a.breed || 'Indian Pariah'}) • ${a.gender}</div>
              </td>
              <td>
                <strong>${a.ulb}</strong>
                <div style="font-size:11px;color:var(--text-muted);">${a.ward}</div>
              </td>
              <td><span class="status-badge ${vaxCls}">${a.arvStatus}</span></td>
              <td style="font-size:11.5px;font-weight:600;">${a.arvExpiryDate || '—'}</td>
              <td><span class="status-badge ${abcCls}">${a.abcStatus}</span></td>
              <td>
                <span class="status-badge ${vetOk ? 'status-green' : 'status-orange'}">${vetOk ? 'Vet Verified' : 'Pending Vet'}</span>
                <div style="font-size:10.5px;color:var(--text-muted);margin-top:2px;">${a.vetOfficer || ''}</div>
              </td>
              <td>
                <div style="display:flex;gap:4px;flex-wrap:wrap;">
                  <a href="passport.html?tag=${encodeURIComponent(a.tagId)}" class="btn btn-navy btn-xs">Passport</a>
                  <button type="button" class="btn btn-xs reg-qr-btn" data-tag="${a.tagId}">QR Tag</button>
                </div>
              </td>
            </tr>
          `;
        })
        .join('');

      tbody.querySelectorAll('.reg-qr-btn').forEach((b) => {
        b.addEventListener('click', () => openQrModal(b.dataset.tag));
      });
    } catch (err) {
      window.PawChrome.toast('Registry Error', err.message, 'error');
    }
  }

  document.getElementById('reg-apply-btn')?.addEventListener('click', loadAnimals);
  document.getElementById('reg-search')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') loadAnimals();
  });
  document.getElementById('reg-reset-btn')?.addEventListener('click', () => {
    document.getElementById('reg-search').value = '';
    document.getElementById('reg-city').value = 'ALL';
    document.getElementById('reg-ward').value = '';
    document.getElementById('reg-vax').value = 'ALL';
    document.getElementById('reg-abc').value = 'ALL';
    loadAnimals();
  });

  const closeRegModal = () => regModal.classList.remove('open');
  document.getElementById('open-reg-modal-btn')?.addEventListener('click', () => {
    renderVetAuthNotice();
    regModal.classList.add('open');
  });
  document.getElementById('reg-modal-close')?.addEventListener('click', closeRegModal);
  document.getElementById('reg-modal-cancel')?.addEventListener('click', closeRegModal);
  document.getElementById('qr-modal-close')?.addEventListener('click', () => qrModal.classList.remove('open'));

  document.getElementById('reg-create-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData(e.target);
      const res = await window.PawAPI.post('/api/animals', fd);
      closeRegModal();
      e.target.reset();
      window.PawChrome.toast('Animal Registered', `Generated Animal ID ${res.animal.tagId} & QR Tag.`, 'success');
      loadStats();
      loadAnimals();
      openQrModal(res.animal.tagId);
    } catch (err) {
      window.PawChrome.toast('Authorization / Validation Error', err.message, 'error');
    }
  });

  loadStats();
  loadAnimals();
});
