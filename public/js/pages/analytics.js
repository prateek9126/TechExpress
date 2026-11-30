/* ==========================================================================
   PawRakshak AI Command Center — Predictive Analytics & Zoonotic Risk Model
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  window.PawChrome.init('analytics');

  const ulbSelect = document.getElementById('an-ulb-filter');
  const charts = {};
  let latestRiskRows = [];

  function mountChart(key, canvasId, config) {
    if (charts[key]) charts[key].destroy();
    const ctx = document.getElementById(canvasId);
    if (!ctx || typeof Chart === 'undefined') return;
    charts[key] = new Chart(ctx, config);
  }

  async function loadAnalytics() {
    const ulb = ulbSelect?.value || 'ALL';
    try {
      const data = await window.PawAPI.get(`/api/analytics?ulb=${encodeURIComponent(ulb)}`);
      const fc = data.populationForecast;
      latestRiskRows = data.wardRiskAnalysis;

      document.getElementById('an-forecast-method').textContent = fc.methodology;
      window.PawChrome.animateCounter(document.getElementById('fc-curr'), fc.currentPopulation);
      document.getElementById('fc-abc-rate').textContent = `Current ABC: ${fc.currentAbcCoveragePct}%`;

      const p3 = fc.forecastPoints[0];
      const p6 = fc.forecastPoints[1];
      const p12 = fc.forecastPoints[2];
      window.PawChrome.animateCounter(document.getElementById('fc-3m'), p3.baselineEstimate);
      document.getElementById('fc-3m-acc').textContent = `Accelerated ABC: ${p3.acceleratedAbcEstimate.toLocaleString('en-IN')}`;
      window.PawChrome.animateCounter(document.getElementById('fc-6m'), p6.baselineEstimate);
      document.getElementById('fc-6m-acc').textContent = `Accelerated ABC: ${p6.acceleratedAbcEstimate.toLocaleString('en-IN')}`;
      window.PawChrome.animateCounter(document.getElementById('fc-12m'), p12.baselineEstimate);
      document.getElementById('fc-12m-acc').textContent = `Accelerated ABC: ${p12.acceleratedAbcEstimate.toLocaleString('en-IN')}`;

      // 1. Population Forecast Chart (Historical + 3/6/12m)
      const fcLabels = [...fc.historicalLabels, ...fc.forecastPoints.map((f) => f.horizon)];
      const histPadded = [...fc.historicalPopulation, null, null, null];
      const baseForecastLine = [
        ...new Array(fc.historicalPopulation.length - 1).fill(null),
        fc.historicalPopulation[fc.historicalPopulation.length - 1],
        ...fc.forecastPoints.map((f) => f.baselineEstimate)
      ];
      const accForecastLine = [
        ...new Array(fc.historicalPopulation.length - 1).fill(null),
        fc.historicalPopulation[fc.historicalPopulation.length - 1],
        ...fc.forecastPoints.map((f) => f.acceleratedAbcEstimate)
      ];

      mountChart('forecast', 'chart-forecast', {
        type: 'line',
        data: {
          labels: fcLabels,
          datasets: [
            { label: 'Historical Baseline (Simulated)', data: histPadded, borderColor: '#0f2942', backgroundColor: '#0f2942', borderWidth: 2.5, tension: 0.2 },
            { label: 'Baseline Forecast', data: baseForecastLine, borderColor: '#c2410c', borderDash: [5, 4], borderWidth: 2.2, tension: 0.2 },
            { label: 'Accelerated ABC (+25%)', data: accForecastLine, borderColor: '#15803d', borderDash: [5, 4], borderWidth: 2.2, tension: 0.2 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } } },
          scales: { y: { beginAtZero: false } }
        }
      });

      // 2. Transparent Ward Risk Factor Breakdown (Stacked Bar)
      const topWards = data.wardRiskAnalysis.slice(0, 7);
      mountChart('riskFactors', 'chart-risk-factors', {
        type: 'bar',
        data: {
          labels: topWards.map((w) => w.code),
          datasets: [
            { label: 'Bites (25%)', data: topWards.map((w) => Math.round(w.factors.biteScore * 0.25)), backgroundColor: '#b91c1c' },
            { label: 'Disease Alerts (25%)', data: topWards.map((w) => Math.round(w.factors.diseaseScore * 0.25)), backgroundColor: '#c2410c' },
            { label: 'Vax Gap (25%)', data: topWards.map((w) => Math.round(w.factors.vaxGapScore * 0.25)), backgroundColor: '#eab308' },
            { label: 'Density (15%)', data: topWards.map((w) => Math.round(w.factors.densityScore * 0.15)), backgroundColor: '#1e4b75' },
            { label: 'Recent Freq (10%)', data: topWards.map((w) => Math.round(w.factors.recentFreqScore * 0.1)), backgroundColor: '#64748b' }
          ]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10.5 } } } },
          scales: { x: { stacked: true, max: 100 }, y: { stacked: true } }
        }
      });

      // 3. ULB Comparison Bar Chart
      mountChart('ulbBar', 'chart-ulb-bar', {
        type: 'bar',
        data: {
          labels: data.ulbBreakdown.map((u) => u.ulb),
          datasets: [
            { label: 'Est. Strays', data: data.ulbBreakdown.map((u) => u.estimatedStrays), backgroundColor: '#94a3b8' },
            { label: 'Vaccinated (ARV)', data: data.ulbBreakdown.map((u) => u.vaccinated), backgroundColor: '#15803d' },
            { label: 'Sterilized (ABC)', data: data.ulbBreakdown.map((u) => u.sterilized), backgroundColor: '#0f2942' }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } } }
        }
      });

      // 4. Monthly Operations vs Bites
      mountChart('opsTrend', 'chart-ops-trend', {
        type: 'line',
        data: {
          labels: data.monthlySeries.months,
          datasets: [
            { label: 'ARV Vaccinations', data: data.monthlySeries.vaccinations, borderColor: '#15803d', borderWidth: 2.2, yAxisID: 'y' },
            { label: 'ABC Sterilizations', data: data.monthlySeries.sterilizations, borderColor: '#0f2942', borderWidth: 2.2, yAxisID: 'y' },
            { label: 'Bite Incidents', data: data.monthlySeries.biteIncidents, borderColor: '#b91c1c', borderWidth: 2.2, yAxisID: 'y1' }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } } },
          scales: {
            y: { type: 'linear', position: 'left' },
            y1: { type: 'linear', position: 'right', grid: { drawOnChartArea: false } }
          }
        }
      });

      // Ward Risk Table
      document.getElementById('an-ward-count').textContent = `${data.wardRiskAnalysis.length} Wards`;
      document.getElementById('an-wards-tbody').innerHTML = data.wardRiskAnalysis
        .map((w) => {
          const cls = w.classification === 'High' ? 'status-red' : w.classification === 'Moderate' ? 'status-orange' : 'status-green';
          const f = w.factors;
          return `
            <tr>
              <td><strong>${w.code}</strong></td>
              <td><strong>${w.ulb}</strong><div style="font-size:11px;color:var(--text-muted);">${w.name}</div></td>
              <td>${w.totalBites30d}</td>
              <td>${w.suspectedDiseaseIncidents}</td>
              <td>${w.vaccinationCoveragePct}%</td>
              <td>${w.estimatedStrays.toLocaleString('en-IN')}</td>
              <td>${w.recentIncidents7d}</td>
              <td style="font-family:var(--font-mono);font-size:11px;">${f.biteScore} / ${f.diseaseScore} / ${f.vaxGapScore} / ${f.densityScore} / ${f.recentFreqScore}</td>
              <td><span class="status-badge ${cls}">${w.classification.toUpperCase()} (${w.totalScore}/100)</span></td>
            </tr>
          `;
        })
        .join('');
    } catch (err) {
      window.PawChrome.toast('Analytics Error', err.message, 'error');
    }
  }

  document.getElementById('an-export-csv')?.addEventListener('click', () => {
    const rows = ['Code,ULB,Ward,Bites30d,SuspectedDisease,VaxPct,Strays,Recent7d,TotalScore,Classification'];
    latestRiskRows.forEach((w) => {
      rows.push(`${w.code},${w.ulb},"${w.name}",${w.totalBites30d},${w.suspectedDiseaseIncidents},${w.vaccinationCoveragePct},${w.estimatedStrays},${w.recentIncidents7d},${w.totalScore},${w.classification}`);
    });
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pawrakshak-zoonotic-risk-analysis.csv';
    a.click();
    URL.revokeObjectURL(url);
    window.PawChrome.toast('CSV Exported', 'Downloaded transparent ward zoonotic risk matrix.', 'success');
  });

  ulbSelect?.addEventListener('change', loadAnalytics);
  loadAnalytics();
});
