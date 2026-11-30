/* ==========================================================================
   PawRakshak AI Command Center — Audit Trail (Search, Date Filter, CSV Export)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  window.PawChrome.init('audit');

  let currentLogs = [];

  async function loadLogs() {
    const params = new URLSearchParams({
      ulb: document.getElementById('aud-ulb').value,
      module: document.getElementById('aud-module').value
    });
    const q = document.getElementById('aud-search').value.trim();
    const from = document.getElementById('aud-from').value;
    const to = document.getElementById('aud-to').value;
    if (q) params.set('q', q);
    if (from) params.set('from', from);
    if (to) params.set('to', to);

    try {
      const logs = await window.PawAPI.get(`/api/audit-logs?${params.toString()}`);
      currentLogs = logs;
      document.getElementById('aud-count').textContent = `${logs.length} Events`;

      if (!logs.length) {
        document.getElementById('aud-tbody').innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:18px;">No audit events match your filters.</td></tr>`;
        return;
      }

      document.getElementById('aud-tbody').innerHTML = logs
        .map((l) => {
          const st = l.status || 'SUCCESS';
          const stCls = st === 'APPROVED' || st === 'SUCCESS' ? 'status-green' : st === 'LOGGED' ? 'status-blue' : 'status-orange';
          return `
            <tr>
              <td style="font-family:var(--font-mono);font-size:11px;white-space:nowrap;">${window.PawChrome.formatIst(l.timestamp)}</td>
              <td><strong>${l.actor}</strong><div style="font-size:10.5px;color:var(--text-muted);">${l.role} &bull; ${l.ulb || 'Odisha'}</div></td>
              <td>
                <span class="status-badge status-navy">${l.action}</span>
                <div style="font-size:11.5px;color:var(--text-secondary);margin-top:3px;">${l.details}</div>
              </td>
              <td style="font-family:var(--font-mono);font-size:11.5px;font-weight:700;">${l.targetCode || l.entityId || '—'}</td>
              <td>${l.module || l.entity}</td>
              <td><span class="status-badge ${stCls}">${st}</span></td>
            </tr>
          `;
        })
        .join('');
    } catch (err) {
      window.PawChrome.toast('Audit Load Error', err.message, 'error');
    }
  }

  document.getElementById('aud-filter-btn')?.addEventListener('click', loadLogs);
  document.getElementById('aud-search')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') loadLogs();
  });
  document.getElementById('aud-reset-btn')?.addEventListener('click', () => {
    document.getElementById('aud-search').value = '';
    document.getElementById('aud-from').value = '';
    document.getElementById('aud-to').value = '';
    document.getElementById('aud-module').value = 'ALL';
    document.getElementById('aud-ulb').value = 'ALL';
    loadLogs();
  });

  document.getElementById('aud-export-csv')?.addEventListener('click', () => {
    const rows = ['Timestamp,Actor,Role,ULB,Action,TargetID,Module,Status,Details'];
    currentLogs.forEach((l) => {
      const safeDetails = String(l.details || '').replace(/"/g, '""');
      rows.push(`${l.timestamp},"${l.actor}",${l.role},${l.ulb || ''},${l.action},"${l.targetCode || l.entityId || ''}","${l.module || l.entity}",${l.status || 'SUCCESS'},"${safeDetails}"`);
    });
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pawrakshak-audit-trail.csv';
    a.click();
    URL.revokeObjectURL(url);
    window.PawChrome.toast('CSV Exported', `Exported ${currentLogs.length} audit log records.`, 'success');
  });

  loadLogs();
});
