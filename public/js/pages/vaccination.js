/* ==========================================================================
   PawRakshak AI Command Center — Vaccination & Sterilization Module
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  window.PawChrome.init('vaccination');

  const ulbSelect = document.getElementById('vax-ulb-filter');

  async function loadClinicalLedgers() {
    const ulb = ulbSelect?.value || 'ALL';
    try {
      const [vax, abc] = await Promise.all([
        window.PawAPI.get(`/api/vaccinations?ulb=${encodeURIComponent(ulb)}`),
        window.PawAPI.get(`/api/sterilizations?ulb=${encodeURIComponent(ulb)}`)
      ]);

      document.getElementById('vax-count').textContent = vax.length;
      document.getElementById('abc-count').textContent = abc.length;

      document.getElementById('vax-tbody').innerHTML = vax
        .map(
          (v) => `<tr>
                    <td><a href="passport.html?tag=${encodeURIComponent(v.tagId)}" style="font-weight:700;color:var(--navy-900);text-decoration:underline;">${v.tagId}</a><div style="font-size:11px;color:var(--text-muted);">${v.animalName}</div></td>
                    <td>${v.ulb}</td>
                    <td>${v.vaccineType}<div style="font-size:11px;color:var(--text-muted);">Batch: ${v.batchNumber}</div></td>
                    <td>${v.dateAdministered}<div style="font-size:11px;color:var(--text-muted);">Due: ${v.nextDueDate}</div></td>
                    <td><span class="status-badge ${v.status === 'Valid' ? 'status-green' : 'status-orange'}">${v.status}</span></td>
                  </tr>`
        )
        .join('');

      document.getElementById('abc-tbody').innerHTML = abc
        .map(
          (s) => `<tr>
                    <td><a href="passport.html?tag=${encodeURIComponent(s.tagId)}" style="font-weight:700;color:var(--navy-900);text-decoration:underline;">${s.tagId}</a><div style="font-size:11px;color:var(--text-muted);">${s.animalName}</div></td>
                    <td>${s.ulb}</td>
                    <td>${s.procedure}<div style="font-size:11px;color:var(--text-muted);">${s.earNotch}</div></td>
                    <td>${s.center}</td>
                    <td><span class="status-badge ${s.status.includes('Released') ? 'status-green' : 'status-orange'}">${s.status}</span></td>
                  </tr>`
        )
        .join('');
    } catch (err) {
      window.PawChrome.toast('Load Error', err.message, 'error');
    }
  }

  document.getElementById('vax-log-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await window.PawAPI.post('/api/vaccinations', {
        tagId: document.getElementById('vax-tag').value,
        batchNumber: document.getElementById('vax-batch').value,
        vaccineType: document.getElementById('vax-type').value,
        facility: document.getElementById('vax-facility').value
      });
      window.PawChrome.toast('ARV Logged', 'Saved to vaccinations.json and updated animal passport.', 'success');
      loadClinicalLedgers();
    } catch (err) {
      window.PawChrome.toast('Action Blocked', err.message, 'warning');
    }
  });

  document.getElementById('abc-log-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await window.PawAPI.post('/api/sterilizations', {
        tagId: document.getElementById('abc-tag').value,
        procedure: document.getElementById('abc-proc').value,
        center: document.getElementById('abc-center').value,
        status: document.getElementById('abc-status').value
      });
      window.PawChrome.toast('ABC Procedure Logged', 'Saved to sterilizations.json and updated ear-notch status.', 'success');
      loadClinicalLedgers();
    } catch (err) {
      window.PawChrome.toast('Action Blocked', err.message, 'warning');
    }
  });

  ulbSelect?.addEventListener('change', loadClinicalLedgers);
  loadClinicalLedgers();
});
