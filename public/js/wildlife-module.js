/**
 * 5. WILDLIFE PROTECTION MODULE
 * Sightings registration, movement monitoring, endangered species records,
 * conflict/rescue/injured/crime reporting, and wildlife population statistics.
 */
(function () {
  let speciesFilter = '';
  let wildlifeChart = null;

  function renderWildlifeModule() {
    const root = document.getElementById('wildlife-protection');
    const state = window.FG.state;
    if (!root || !state) return;

    const wl = state.wildlife;
    const filteredEndangered = wl.endangeredSpecies.filter((s) =>
      `${s.species} ${s.iucn} ${s.primaryZones}`.toLowerCase().includes(speciesFilter.trim().toLowerCase())
    );

    const openRescues = wl.incidents.filter((i) => !['Mitigated', 'Resolved'].includes(i.status)).length;
    const totalPop = wl.endangeredSpecies.reduce((sum, s) => sum + Number(s.estimatedPop || 0), 0);

    root.innerHTML = `
      <div class="section-header-row">
        <div>
          <div class="section-title first">🐾 WILDLIFE PROTECTION & BIODIVERSITY MODULE</div>
          <p class="section-sub" style="margin-bottom:0">
            Track species sightings, migration corridors, endangered fauna protection, human-wildlife conflicts,
            animal rescues, injured wildlife escalations, and wildlife crime intelligence.
          </p>
        </div>
        <div class="btn-row">
          <span class="badge badge-green">Sensitive Location Masking Enabled</span>
          <span class="badge badge-sim">Reserve Baseline + Live Session Records</span>
        </div>
      </div>

      <div class="grid kpi-grid">
        <div class="panel kpi-card">
          <div class="kpi-label">Recorded Sightings</div>
          <div class="kpi-val">${wl.sightings.length}</div>
          <div class="kpi-foot">Corridor & Camera-Trap Logs</div>
        </div>
        <div class="panel kpi-card">
          <div class="kpi-label">Priority Species Tracked</div>
          <div class="kpi-val cyan">${wl.endangeredSpecies.length}</div>
          <div class="kpi-foot">Est. Protected Population: ${totalPop}</div>
        </div>
        <div class="panel kpi-card">
          <div class="kpi-label">Active Rescue / Conflict Cases</div>
          <div class="kpi-val warning-text">${openRescues}</div>
          <div class="kpi-foot">${wl.incidents.length} Total Wildlife Incidents</div>
        </div>
        <div class="panel kpi-card">
          <div class="kpi-label">Protected GPS Masking</div>
          <div class="kpi-val">${wl.sightings.filter((s) => s.sensitiveMasked).length}</div>
          <div class="kpi-foot">Exact Coordinates Hidden Publicly</div>
        </div>
      </div>

      <!-- TWO FORMS: SIGHTING REGISTRATION + CONFLICT/RESCUE/INJURED/CRIME -->
      <div class="grid two-col" style="margin-bottom:16px">
        <div class="panel">
          <div class="panel-head"><span>🔭 Register Animal Sighting & Movement</span><span class="badge badge-green">Syncs to Live Map</span></div>
          <div class="panel-body">
            <form id="wlSightingForm">
              <div class="grid two-col">
                <div>
                  <label>Species Name</label>
                  <input id="wlSpecies" required placeholder="e.g., Asian Elephant, Gaur, Hornbill">
                </div>
                <div>
                  <label>Conservation Category</label>
                  <select id="wlCategory">
                    <option>Endangered</option>
                    <option>Vulnerable</option>
                    <option>Near Threatened</option>
                    <option>Least Concern</option>
                  </select>
                </div>
              </div>
              <div class="grid three-col" style="margin-top:0">
                <div>
                  <label>Count</label>
                  <input id="wlCount" type="number" min="1" value="1">
                </div>
                <div>
                  <label>Zone</label>
                  <select id="wlZone">${state.zones.map((z) => `<option value="${z.id}">Zone ${z.id}</option>`).join('')}</select>
                </div>
                <div>
                  <label>Health Status</label>
                  <select id="wlHealth"><option>Healthy</option><option>Calf Present</option><option>Stressed / Disoriented</option><option>Injured</option></select>
                </div>
              </div>
              <label>Movement / Corridor Behavior</label>
              <textarea id="wlBehavior" required placeholder="Direction of movement, waterhole visit, herd structure..."></textarea>
              <label style="display:flex;align-items:center;gap:8px">
                <input type="checkbox" id="wlMaskCoords" checked>
                Protect exact coordinates (render buffered area on public/overview map)
              </label>
              <button type="submit" class="btn primary" style="margin-top:12px;width:100%">Register Wildlife Sighting</button>
            </form>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head"><span>🚑 Conflict, Rescue, Injured Animal & Wildlife Crime Report</span><span class="badge badge-danger">Rapid Response</span></div>
          <div class="panel-body">
            <form id="wlIncidentForm">
              <div class="grid two-col">
                <div>
                  <label>Incident Type</label>
                  <select id="wliType">
                    <option>Human-Wildlife Conflict</option>
                    <option>Animal Rescue Request</option>
                    <option>Injured Animal Report</option>
                    <option>Wildlife Crime / Poaching Clue</option>
                  </select>
                </div>
                <div>
                  <label>Zone & Severity</label>
                  <div class="grid two-col">
                    <select id="wliZone">${state.zones.map((z) => `<option value="${z.id}">Zone ${z.id}</option>`).join('')}</select>
                    <select id="wliSeverity"><option>Moderate</option><option>High</option><option>Critical</option></select>
                  </div>
                </div>
              </div>
              <label>Species Involved</label>
              <input id="wliSpecies" required placeholder="e.g., Sambar Deer, Leopard, Asian Elephant">
              <label>Incident Details & Immediate Need</label>
              <textarea id="wliSummary" required placeholder="Describe snare/injury, village border proximity, or rescue equipment needed..."></textarea>
              <button type="submit" class="btn warning" style="margin-top:12px;width:100%">Submit Wildlife Protection Case</button>
            </form>
          </div>
        </div>
      </div>

      <!-- MOVEMENT FEED + CONFLICT/RESCUE CASES + POPULATION STATS -->
      <div class="grid three-col" style="margin-top:0;margin-bottom:16px">
        <div class="panel">
          <div class="panel-head"><span>🧭 Wildlife Movement Monitor</span><span class="badge badge-cyan">${wl.sightings.length} Logs</span></div>
          <div class="panel-body scroll-list" style="max-height:300px">
            ${wl.sightings.map((s) => `
              <div class="item-card">
                <div class="item-head">
                  <div class="item-title">${window.FG.esc(s.species)} (${s.count})</div>
                  <span class="badge badge-green">Zone ${window.FG.esc(s.zone)}</span>
                </div>
                <div class="small">${window.FG.esc(s.behavior)}</div>
                <div class="small" style="margin-top:4px">Status: ${window.FG.esc(s.category)} • Health: ${window.FG.esc(s.health)} • ${s.sensitiveMasked ? '🔒 Buffered' : 'Visible'}</div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="panel">
          <div class="panel-head"><span>🆘 Active Rescues, Conflicts & Crime Cases</span><span class="badge badge-warn">${wl.incidents.length}</span></div>
          <div class="panel-body scroll-list" style="max-height:300px">
            ${wl.incidents.map((inc) => `
              <div class="item-card">
                <div class="item-head">
                  <div class="item-title">${window.FG.esc(inc.type)}</div>
                  ${window.FG.badgeForStatus(inc.status)}
                </div>
                <div class="small"><b>${window.FG.esc(inc.species)}</b> • Zone ${window.FG.esc(inc.zone)} • ${window.FG.badgeForSeverity(inc.severity)}</div>
                <p class="small" style="margin-top:4px">${window.FG.esc(inc.summary)}</p>
                ${!['Mitigated', 'Resolved'].includes(inc.status) ? `
                  <div class="btn-row" style="margin-top:7px">
                    <button class="btn sm primary" data-wli-resolve="${window.FG.esc(inc.id)}">Mark Resolved / Rescued</button>
                  </div>
                ` : ''}
              </div>
            `).join('')}
          </div>
        </div>

        <div class="panel">
          <div class="panel-head"><span>📊 Wildlife Population Statistics</span><span class="badge badge-sim">Reserve Estimate</span></div>
          <div class="panel-body">
            <div class="chart-box" style="height:260px"><canvas id="wlPopChart"></canvas></div>
          </div>
        </div>
      </div>

      <!-- ENDANGERED SPECIES RECORDS -->
      <div class="panel">
        <div class="panel-head">
          <span>🦁 Endangered & Protected Species Records</span>
          <input id="wlSpeciesSearch" value="${window.FG.esc(speciesFilter)}" placeholder="Filter species or IUCN status..." style="max-width:260px;padding:7px 10px">
        </div>
        <div class="panel-body table-wrap">
          <table class="fg-table">
            <thead><tr><th>Species</th><th>IUCN Status</th><th>Est. Reserve Population</th><th>Trend</th><th>Primary Zones</th><th>Conservation Protocol</th></tr></thead>
            <tbody>
              ${filteredEndangered.map((s) => `
                <tr>
                  <td><b>${window.FG.esc(s.species)}</b></td>
                  <td>${window.FG.badgeForSeverity(s.iucn === 'Endangered' ? 'Critical' : 'Moderate').replace('Critical', s.iucn).replace('Moderate', s.iucn)}</td>
                  <td><b class="green">${s.estimatedPop}</b></td>
                  <td>${window.FG.esc(s.trend)}</td>
                  <td>Zone ${window.FG.esc(s.primaryZones)}</td>
                  <td class="small">${window.FG.esc(s.protectionRule)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Bind forms & actions
    document.getElementById('wlSightingForm')?.addEventListener('submit', submitSighting);
    document.getElementById('wlIncidentForm')?.addEventListener('submit', submitWildlifeIncident);
    document.getElementById('wlSpeciesSearch')?.addEventListener('input', (e) => {
      speciesFilter = e.target.value;
      renderWildlifeModule();
    });
    root.querySelectorAll('[data-wli-resolve]').forEach((btn) => {
      btn.addEventListener('click', () => resolveWildlifeCase(btn.dataset.wliResolve));
    });

    drawWildlifeChart(wl);
  }

  function drawWildlifeChart(wl) {
    const canvas = document.getElementById('wlPopChart');
    if (!canvas || typeof Chart === 'undefined') return;
    if (wildlifeChart) { wildlifeChart.destroy(); wildlifeChart = null; }
    const labels = wl.endangeredSpecies.map((s) => s.species.split('(')[0].trim());
    const data = wl.endangeredSpecies.map((s) => s.estimatedPop);
    wildlifeChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Estimated Population',
          data,
          backgroundColor: ['rgba(56,245,138,0.65)', 'rgba(49,231,237,0.65)', 'rgba(255,189,54,0.65)', 'rgba(94,255,179,0.65)', 'rgba(130,210,255,0.65)'],
          borderColor: '#38f58a',
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: '#9ab9b0', font: { size: 10 } }, grid: { color: 'rgba(255,255,255,0.05)' } },
          y: { ticks: { color: '#9ab9b0' }, grid: { color: 'rgba(255,255,255,0.08)' } }
        }
      }
    });
  }

  async function submitSighting(e) {
    e.preventDefault();
    const payload = {
      recordType: 'sighting',
      species: document.getElementById('wlSpecies').value.trim(),
      category: document.getElementById('wlCategory').value,
      count: Number(document.getElementById('wlCount').value) || 1,
      zone: document.getElementById('wlZone').value,
      health: document.getElementById('wlHealth').value,
      behavior: document.getElementById('wlBehavior').value.trim(),
      sensitiveMasked: document.getElementById('wlMaskCoords').checked,
      reportedBy: window.FG.currentUser?.name || 'Field Officer'
    };
    await window.FG.request('POST', '/api/wildlife', payload, (st) => {
      const z = st.zones.find((item) => item.id === payload.zone) || st.zones[0];
      st.wildlife.sightings.unshift({
        id: `WL-${Date.now()}`,
        ...payload,
        lat: z.center[0],
        lng: z.center[1],
        timestamp: new Date().toISOString()
      });
    });
    window.FG.toast(`Registered wildlife sighting: ${payload.species}`);
  }

  async function submitWildlifeIncident(e) {
    e.preventDefault();
    const payload = {
      recordType: 'incident',
      type: document.getElementById('wliType').value,
      zone: document.getElementById('wliZone').value,
      severity: document.getElementById('wliSeverity').value,
      species: document.getElementById('wliSpecies').value.trim(),
      summary: document.getElementById('wliSummary').value.trim(),
      reportedBy: window.FG.currentUser?.name || 'Field Officer'
    };
    await window.FG.request('POST', '/api/wildlife', payload, (st) => {
      st.wildlife.incidents.unshift({
        id: `WLI-${Date.now()}`,
        ...payload,
        status: 'Open / Dispatched',
        timestamp: new Date().toISOString()
      });
    });
    window.FG.toast(`${payload.type} submitted to Wildlife Protection desk.`, 'warn');
  }

  async function resolveWildlifeCase(id) {
    await window.FG.request('PATCH', `/api/wildlife/${encodeURIComponent(id)}`, {
      status: 'Resolved',
      actor: window.FG.currentUser?.name
    }, (st) => {
      const item = st.wildlife.incidents.find((w) => w.id === id);
      if (item) item.status = 'Resolved';
    });
    window.FG.toast(`Wildlife case ${id} marked Resolved.`);
  }

  window.FGWildlifeModule = { render: renderWildlifeModule };
  window.FG.subscribe(() => {
    if (window.FG.activeView === 'wildlife-protection' || document.body.classList.contains('show-all-sections')) {
      renderWildlifeModule();
    }
  });
})();
