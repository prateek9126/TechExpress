/* ==========================================================================
   PawRakshak AI — Command Center Crisp Rectangular SVG Charts
   ========================================================================== */

window.PawCharts = {
  renderBarChart(container, config) {
    if (!container) return;
    const { labels, series } = config;
    const width = 620;
    const height = 230;
    const pad = { top: 16, right: 14, bottom: 32, left: 46 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const allVals = series.flatMap((s) => s.data);
    const maxVal = Math.max(...allVals, 10) * 1.15;

    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const y = pad.top + (plotH / 4) * i;
      const val = Math.round(maxVal - (maxVal / 4) * i);
      grid += `<line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="#e2e8f0"/>
               <text x="${pad.left - 6}" y="${y + 3}" text-anchor="end" font-size="10" fill="#64748b">${val.toLocaleString('en-IN')}</text>`;
    }

    const groupW = plotW / Math.max(labels.length, 1);
    const barW = Math.min(22, (groupW * 0.68) / Math.max(series.length, 1));
    let bars = '';
    labels.forEach((lbl, i) => {
      const gx = pad.left + i * groupW + groupW / 2;
      bars += `<text x="${gx}" y="${height - 10}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#334155">${lbl}</text>`;
      series.forEach((s, sIdx) => {
        const val = s.data[i] || 0;
        const barH = (val / maxVal) * plotH;
        const bx = gx - (series.length * barW) / 2 + sIdx * barW + sIdx * 2;
        const by = pad.top + plotH - barH;
        bars += `<rect x="${bx}" y="${by}" width="${barW - 1}" height="${barH}" fill="${s.color}"><title>${lbl} - ${s.name}: ${val.toLocaleString('en-IN')}</title></rect>`;
      });
    });

    const legend = series
      .map(
        (s) => `<span style="display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:700;color:#334155;">
                  <span style="width:9px;height:9px;background:${s.color};display:inline-block;"></span>${s.name}
                </span>`
      )
      .join('');

    container.innerHTML = `
      <div style="display:flex;justify-content:flex-end;gap:12px;margin-bottom:4px;flex-wrap:wrap;">${legend}</div>
      <svg viewBox="0 0 ${width} ${height}" style="width:100%;height:auto;display:block;">
        ${grid}${bars}
      </svg>
    `;
  },

  renderLineChart(container, config) {
    if (!container) return;
    const { labels, series } = config;
    const width = 620;
    const height = 230;
    const pad = { top: 16, right: 14, bottom: 32, left: 46 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const allVals = series.flatMap((s) => s.data);
    const maxVal = Math.max(...allVals, 10) * 1.15;
    const getX = (i) => pad.left + (i / Math.max(labels.length - 1, 1)) * plotW;
    const getY = (v) => pad.top + plotH - (v / maxVal) * plotH;

    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const y = pad.top + (plotH / 4) * i;
      const val = Math.round(maxVal - (maxVal / 4) * i);
      grid += `<line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="#e2e8f0"/>
               <text x="${pad.left - 6}" y="${y + 3}" text-anchor="end" font-size="10" fill="#64748b">${val.toLocaleString('en-IN')}</text>`;
    }

    const xLbls = labels.map((l, i) => `<text x="${getX(i)}" y="${height - 10}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#334155">${l}</text>`).join('');

    const lines = series
      .map((s) => {
        const pts = s.data.map((v, i) => `${getX(i)},${getY(v)}`).join(' ');
        const dots = s.data
          .map((v, i) => `<circle cx="${getX(i)}" cy="${getY(v)}" r="3.5" fill="#fff" stroke="${s.color}" stroke-width="2"><title>${labels[i]} - ${s.name}: ${v.toLocaleString('en-IN')}</title></circle>`)
          .join('');
        return `<polyline points="${pts}" fill="none" stroke="${s.color}" stroke-width="2.2"/>${dots}`;
      })
      .join('');

    const legend = series
      .map(
        (s) => `<span style="display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:700;color:#334155;">
                  <span style="width:9px;height:9px;background:${s.color};display:inline-block;"></span>${s.name}
                </span>`
      )
      .join('');

    container.innerHTML = `
      <div style="display:flex;justify-content:flex-end;gap:12px;margin-bottom:4px;flex-wrap:wrap;">${legend}</div>
      <svg viewBox="0 0 ${width} ${height}" style="width:100%;height:auto;display:block;">
        ${grid}${xLbls}${lines}
      </svg>
    `;
  }
};
