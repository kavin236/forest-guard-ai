/**
 * 7. FOREST INTELLIGENCE AND ANALYTICS
 * Interactive Chart.js dashboards covering all 8 required analytical dimensions,
 * clearly distinguishing illustrative historical baselines from live session records.
 */
(function () {
  const charts = {};

  function destroyCharts() {
    Object.values(charts).forEach((c) => {
      try { c?.destroy(); } catch { /* ignore */ }
    });
  }

  function renderAnalytics() {
    const root = document.getElementById('analytics');
    const state = window.FG.state;
    if (!root || !state) return;

    const base = state.analyticsBaseline;
    const totalRes = state.emergencies.length + state.reports.length;
    const resolvedCount =
      state.emergencies.filter((e) => ['Closed', 'Contained'].includes(e.status)).length +
      state.reports.filter((r) => r.status === 'Approved').length;
    const resRate = totalRes ? Math.round((resolvedCount / totalRes) * 100) : 100;

    root.innerHTML = `
      <div class="section-header-row">
        <div>
          <div class="section-title first">📈 FOREST INTELLIGENCE & ANALYTICS DASHBOARD</div>
          <p class="section-sub" style="margin-bottom:0">
            Interactive visualizations combining live session records (patrols, emergencies, wildlife, officer scores) with
            an illustrative 12-month historical baseline.
          </p>
        </div>
        <div class="btn-row">
          <span class="badge badge-sim">Historical Series = Illustrative Baseline • Live Totals Included</span>
          <button class="btn primary" id="exportAnalyticsCsvBtn">⬇ Export CSV Report</button>
        </div>
      </div>

      <div class="grid kpi-grid">
        <div class="panel kpi-card"><div class="kpi-label">Incident Resolution Rate</div><div class="kpi-val">${resRate}%</div><div class="kpi-foot">${resolvedCount} / ${totalRes} Live Records</div></div>
        <div class="panel kpi-card"><div class="kpi-label">Avg Patrol Coverage</div><div class="kpi-val cyan">${Math.round(state.zones.reduce((a, z) => a + z.coverage, 0) / state.zones.length)}%</div><div class="kpi-foot">Across ${state.zones.length} Zones</div></div>
        <div class="panel kpi-card"><div class="kpi-label">Annual Baseline Fire Loss</div><div class="kpi-val warning-text">${base.forestAreaLossHa.reduce((a, b) => a + b, 0).toFixed(1)} ha</div><div class="kpi-foot">Illustrative 12-month series</div></div>
        <div class="panel kpi-card"><div class="kpi-label">Latest Response Avg</div><div class="kpi-val">${base.avgResponseMinutes[base.avgResponseMinutes.length - 1]} min</div><div class="kpi-foot">Improved from ${base.avgResponseMinutes[0]} min</div></div>
      </div>

      <div class="grid two-col">
        <div class="panel"><div class="panel-head"><span>🔥 Monthly Forest Fire Statistics</span><span class="badge badge-sim">12-Month Baseline + Live</span></div><div class="panel-body"><div class="chart-box"><canvas id="chartFires"></canvas></div></div></div>
        <div class="panel"><div class="panel-head"><span>🌲 Forest Area Loss (Hectares)</span><span class="badge badge-sim">Illustrative Trend</span></div><div class="panel-body"><div class="chart-box"><canvas id="chartLoss"></canvas></div></div></div>
        <div class="panel"><div class="panel-head"><span>🐾 Wildlife Activity Index</span><span class="badge badge-cyan">Seasonal + Sightings</span></div><div class="panel-body"><div class="chart-box"><canvas id="chartWildlife"></canvas></div></div></div>
        <div class="panel"><div class="panel-head"><span>🥾 Patrol Coverage by Zone (%)</span><span class="badge badge-live">Live Zone State</span></div><div class="panel-body"><div class="chart-box"><canvas id="chartCoverage"></canvas></div></div></div>
        <div class="panel"><div class="panel-head"><span>👮 Officer Performance Scores</span><span class="badge badge-live">Live Roster</span></div><div class="panel-body"><div class="chart-box"><canvas id="chartOfficers"></canvas></div></div></div>
        <div class="panel"><div class="panel-head"><span>✅ Incident Resolution Breakdown</span><span class="badge badge-live">Live Records</span></div><div class="panel-body"><div class="chart-box"><canvas id="chartResolution"></canvas></div></div></div>
        <div class="panel"><div class="panel-head"><span>🪓 Illegal Logging Reports (Monthly)</span><span class="badge badge-sim">Baseline + Live</span></div><div class="panel-body"><div class="chart-box"><canvas id="chartLogging"></canvas></div></div></div>
        <div class="panel"><div class="panel-head"><span>⏱️ Emergency Response Time (Minutes)</span><span class="badge badge-sim">Dispatch Latency Trend</span></div><div class="panel-body"><div class="chart-box"><canvas id="chartRespTime"></canvas></div></div></div>
      </div>
    `;

    document.getElementById('exportAnalyticsCsvBtn')?.addEventListener('click', exportCsv);
    buildCharts(state);
  }

  function buildCharts(state) {
    if (typeof Chart === 'undefined') return;
    destroyCharts();

    const base = state.analyticsBaseline;
    const months = base.months;
    const baseOpts = (yTitle) => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { labels: { color: '#cbe6da', font: { size: 11 } } } },
      scales: {
        x: { ticks: { color: '#9ab9b0' }, grid: { color: 'rgba(255,255,255,0.05)' } },
        y: { ticks: { color: '#9ab9b0' }, grid: { color: 'rgba(255,255,255,0.08)' }, title: { display: Boolean(yTitle), text: yTitle, color: '#9ab9b0' } }
      }
    });

    const liveFires = state.emergencies.filter((e) => e.category === 'Forest Fire').length;
    const firesSeries = [...base.monthlyFires];
    firesSeries[11] = firesSeries[11] + liveFires;

    charts.fires = new Chart(document.getElementById('chartFires'), {
      type: 'bar',
      data: { labels: months, datasets: [{ label: 'Fire Incidents', data: firesSeries, backgroundColor: 'rgba(255,100,45,0.7)', borderColor: '#ff642d', borderWidth: 1 }] },
      options: baseOpts('Incidents')
    });

    charts.loss = new Chart(document.getElementById('chartLoss'), {
      type: 'line',
      data: { labels: months, datasets: [{ label: 'Forest Loss (ha)', data: base.forestAreaLossHa, borderColor: '#ffbd36', backgroundColor: 'rgba(255,189,54,0.18)', fill: true, tension: 0.35 }] },
      options: baseOpts('Hectares')
    });

    const wildlifeSeries = [...base.wildlifeActivityIndex];
    wildlifeSeries[11] = Math.min(100, wildlifeSeries[11] + state.wildlife.sightings.length);
    charts.wildlife = new Chart(document.getElementById('chartWildlife'), {
      type: 'line',
      data: { labels: months, datasets: [{ label: 'Activity Index', data: wildlifeSeries, borderColor: '#31e7ed', backgroundColor: 'rgba(49,231,237,0.16)', fill: true, tension: 0.35 }] },
      options: baseOpts('Index')
    });

    charts.coverage = new Chart(document.getElementById('chartCoverage'), {
      type: 'bar',
      data: {
        labels: state.zones.map((z) => `Zone ${z.id}`),
        datasets: [{ label: 'Patrol Coverage %', data: state.zones.map((z) => z.coverage), backgroundColor: 'rgba(56,245,138,0.68)', borderColor: '#38f58a', borderWidth: 1 }]
      },
      options: baseOpts('%')
    });

    const fieldUsers = state.users.filter((u) => u.role !== 'Administrator');
    charts.officers = new Chart(document.getElementById('chartOfficers'), {
      type: 'bar',
      data: {
        labels: fieldUsers.map((u) => u.name.split(' ').slice(0, 2).join(' ')),
        datasets: [{ label: 'Performance Score %', data: fieldUsers.map((u) => u.performanceScore || 90), backgroundColor: 'rgba(94,255,179,0.6)', borderColor: '#31e7ed', borderWidth: 1 }]
      },
      options: { ...baseOpts('Score'), indexAxis: 'y' }
    });

    const approved = state.reports.filter((r) => r.status === 'Approved').length + state.emergencies.filter((e) => e.status === 'Closed' || e.status === 'Contained').length;
    const pending = state.reports.filter((r) => r.status === 'Pending Review').length + state.emergencies.filter((e) => e.status !== 'Closed' && e.status !== 'Contained').length;
    const rejected = state.reports.filter((r) => r.status === 'Rejected' || r.status === 'Escalated').length;

    charts.resolution = new Chart(document.getElementById('chartResolution'), {
      type: 'doughnut',
      data: {
        labels: ['Resolved / Approved / Contained', 'Open / Pending Review', 'Rejected / Escalated'],
        datasets: [{ data: [approved, pending, rejected], backgroundColor: ['#38f58a', '#ffbd36', '#ff5757'], borderColor: '#031411', borderWidth: 2 }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#cbe6da' } } } }
    });

    const liveLogging = state.reports.filter((r) => r.category === 'Illegal Logging').length;
    const logSeries = [...base.illegalLoggingReports];
    logSeries[11] = logSeries[11] + liveLogging;
    charts.logging = new Chart(document.getElementById('chartLogging'), {
      type: 'bar',
      data: { labels: months, datasets: [{ label: 'Illegal Logging Alerts', data: logSeries, backgroundColor: 'rgba(255,189,54,0.72)', borderColor: '#ffbd36', borderWidth: 1 }] },
      options: baseOpts('Reports')
    });

    charts.respTime = new Chart(document.getElementById('chartRespTime'), {
      type: 'line',
      data: { labels: months, datasets: [{ label: 'Avg Response (min)', data: base.avgResponseMinutes, borderColor: '#38f58a', backgroundColor: 'rgba(56,245,138,0.16)', fill: true, tension: 0.3 }] },
      options: baseOpts('Minutes')
    });
  }

  function exportCsv() {
    const state = window.FG.state;
    const rows = [
      ['Month', 'Fires', 'AreaLossHa', 'WildlifeIndex', 'IllegalLogging', 'AvgResponseMin'],
      ...state.analyticsBaseline.months.map((m, i) => [
        m,
        state.analyticsBaseline.monthlyFires[i],
        state.analyticsBaseline.forestAreaLossHa[i],
        state.analyticsBaseline.wildlifeActivityIndex[i],
        state.analyticsBaseline.illegalLoggingReports[i],
        state.analyticsBaseline.avgResponseMinutes[i]
      ])
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'forestguard-analytics.csv';
    a.click();
    URL.revokeObjectURL(url);
    window.FG.toast('Exported analytics CSV.');
  }

  window.FGAnalytics = { render: renderAnalytics, rebuild: () => window.FG.state && buildCharts(window.FG.state) };
  window.FG.subscribe(() => {
    if (window.FG.activeView === 'analytics' || document.body.classList.contains('show-all-sections')) {
      renderAnalytics();
    }
  });
})();
