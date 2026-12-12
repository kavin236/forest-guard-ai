/**
 * 1. FOREST OFFICER DASHBOARD
 * Full command interface for Senior / Range Forest Officers.
 */
(function () {
  let selectedZoneFilter = 'ALL';
  let historySearch = '';

  function renderOfficerDashboard() {
    const root = document.getElementById('officer-dashboard');
    const state = window.FG.state;
    const user = window.FG.currentUser;
    if (!root || !state) return;

    const totalArea = state.zones.reduce((sum, z) => sum + Number(z.areaKm2 || 0), 0);
    const activePatrols = state.patrols.filter((p) => p.status === 'Active');
    const fireAlerts = state.reports.filter((r) => r.category === 'Fire & Smoke' && r.status !== 'Rejected').length +
      state.emergencies.filter((e) => e.category === 'Forest Fire' && e.status !== 'Closed').length;
    const loggingAlerts = state.reports.filter((r) => r.category === 'Illegal Logging' && r.status !== 'Rejected').length +
      state.emergencies.filter((e) => e.category === 'Illegal Logging' && e.status !== 'Closed').length;
    const wildlifeAlerts = state.wildlife.sightings.length + state.wildlife.incidents.filter((i) => i.status !== 'Resolved').length;
    const pendingComplaints = state.reports.filter((r) => r.category === 'Community Complaint' && r.status === 'Pending Review');
    const pendingReports = state.reports.filter((r) => r.status === 'Pending Review');
    const openEmergencies = state.emergencies.filter((e) => e.status !== 'Closed');
    const closedEmergencies = state.emergencies.filter((e) => e.status === 'Closed');
    const resolutionRate = state.emergencies.length
      ? Math.round(((closedEmergencies.length + state.emergencies.filter((e) => e.status === 'Contained').length) / state.emergencies.length) * 100)
      : 100;

    const subordinates = state.users.filter((u) => u.role === 'Subordinate Forest Officer' || u.role === 'Patrol Team');
    const visibleZones = selectedZoneFilter === 'ALL' ? state.zones : state.zones.filter((z) => z.id === selectedZoneFilter);

    const filteredHistory = [
      ...state.emergencies.map((e) => ({
        id: e.id,
        kind: 'Emergency',
        category: e.category,
        title: e.title,
        zone: e.zone,
        status: e.status,
        severity: e.severity,
        time: e.createdAt
      })),
      ...state.reports.map((r) => ({
        id: r.id,
        kind: 'Report',
        category: r.category,
        title: r.title,
        zone: r.zone,
        status: r.status,
        severity: r.severity,
        time: r.timestamp
      }))
    ]
      .filter((item) => {
        const zMatch = selectedZoneFilter === 'ALL' || item.zone === selectedZoneFilter;
        const q = historySearch.trim().toLowerCase();
        const qMatch = !q || `${item.id} ${item.category} ${item.title} ${item.status}`.toLowerCase().includes(q);
        return zMatch && qMatch;
      })
      .sort((a, b) => new Date(b.time) - new Date(a.time));

    root.innerHTML = `
      <div class="section-header-row">
        <div>
          <div class="section-title first">🛡️ FOREST OFFICER COMMAND DASHBOARD</div>
          <p class="section-sub" style="margin-bottom:0">
            Active Commander: <b class="cyan">${window.FG.esc(user?.name || 'RFO')}</b> (${window.FG.esc(user?.role || 'Forest Officer')}) •
            Assigned Coverage: ${window.FG.esc((user?.assignedZones || ['A','B','C']).join(', '))} •
            <span class="badge badge-sim">Operations & Demo Telemetry Synced</span>
          </p>
        </div>
        <div class="btn-row">
          <button class="btn primary" id="foAssignPatrolBtn">+ Assign Patrol Team</button>
          <button class="btn warning" id="foSendInstructionBtn">📋 Send Instruction</button>
          <button class="btn danger" id="foCreateEmergencyBtn">🚨 Create Emergency Mission</button>
        </div>
      </div>

      <!-- KPI OVERVIEW -->
      <div class="grid kpi-grid">
        <div class="panel kpi-card">
          <div class="kpi-label">Total Forest Monitored</div>
          <div class="kpi-val">${totalArea} km²</div>
          <div class="kpi-foot">${state.zones.length} Zones • ${state.stations.length} Sensor Nodes</div>
        </div>
        <div class="panel kpi-card">
          <div class="kpi-label">Active Forest Patrols</div>
          <div class="kpi-val">${activePatrols.length}</div>
          <div class="kpi-foot">${state.patrols.filter((p) => p.status === 'Completed').length} Completed Shifts</div>
        </div>
        <div class="panel kpi-card">
          <div class="kpi-label">Fire & Smoke Alerts</div>
          <div class="kpi-val" style="color:${fireAlerts ? '#ff8585' : 'var(--green)'}">${fireAlerts}</div>
          <div class="kpi-foot">Active / Pending Verification</div>
        </div>
        <div class="panel kpi-card">
          <div class="kpi-label">Illegal Cutting Alerts</div>
          <div class="kpi-val" style="color:${loggingAlerts ? '#ffcf76' : 'var(--green)'}">${loggingAlerts}</div>
          <div class="kpi-foot">Chainsaw & Canopy Flags</div>
        </div>
        <div class="panel kpi-card">
          <div class="kpi-label">Wildlife Movement Alerts</div>
          <div class="kpi-val cyan">${wildlifeAlerts}</div>
          <div class="kpi-foot">${state.wildlife.sightings.length} Sightings Logged</div>
        </div>
        <div class="panel kpi-card">
          <div class="kpi-label">Pending Complaints & Reports</div>
          <div class="kpi-val warning-text">${pendingReports.length}</div>
          <div class="kpi-foot">${pendingComplaints.length} Community Complaints Pending</div>
        </div>
      </div>

      <!-- EMERGENCY NOTIFICATIONS + PERFORMANCE -->
      <div class="grid dash-split" style="margin-bottom:16px">
        <div class="panel">
          <div class="panel-head">
            <span>🚨 Emergency Notifications & Priority Feed</span>
            <span class="badge ${openEmergencies.length ? 'badge-danger' : 'badge-green'}">${openEmergencies.length} Active</span>
          </div>
          <div class="panel-body scroll-list" style="max-height:260px">
            ${openEmergencies.length ? openEmergencies.map((e) => `
              <div class="item-card" style="border-color:rgba(255,87,87,.45)">
                <div class="item-head">
                  <div class="item-title">${e.isSOS ? '🆘 SOS: ' : ''}${window.FG.esc(e.title)}</div>
                  <div class="btn-row">
                    ${window.FG.badgeForSeverity(e.severity)}
                    ${window.FG.badgeForStatus(e.status)}
                  </div>
                </div>
                <div class="small">Category: <b>${window.FG.esc(e.category)}</b> • Zone ${window.FG.esc(e.zone)} • Reported by ${window.FG.esc(e.reportedBy)} • ${window.FG.fmtTime(e.createdAt)}</div>
                <div class="btn-row" style="margin-top:8px">
                  <button class="btn sm cyan-btn" onclick="FGApp.focusMapOn(${e.lat}, ${e.lng}, '${window.FG.esc(e.title)}')">🗺️ Locate on Map</button>
                  <button class="btn sm danger" onclick="FGApp.switchView('emergency-system')">Manage Incident →</button>
                </div>
              </div>
            `).join('') : '<p class="small">No active emergency notifications.</p>'}
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <span>📈 Forest Protection Performance Analytics</span>
            <button class="btn sm" onclick="FGApp.switchView('analytics')">Full Analytics →</button>
          </div>
          <div class="panel-body">
            <div class="stat-row"><span>Avg Zone Patrol Coverage</span><b class="green">${Math.round(state.zones.reduce((a, z) => a + z.coverage, 0) / state.zones.length)}%</b></div>
            <div class="stat-row"><span>Emergency Containment / Resolution</span><b class="cyan">${resolutionRate}%</b></div>
            <div class="stat-row"><span>Report Review Turnaround</span><b class="green">${state.reports.filter((r) => r.status !== 'Pending Review').length} / ${state.reports.length} Reviewed</b></div>
            <div class="stat-row"><span>Avg Canopy Health Score</span><b class="green">${Math.round(state.zones.reduce((a, z) => a + z.canopyHealth, 0) / state.zones.length)}%</b></div>
            <div style="margin-top:10px">
              <div class="small" style="margin-bottom:6px"><b>Assigned Forest Zones Filter:</b></div>
              <div class="btn-row">
                <button class="btn sm ${selectedZoneFilter === 'ALL' ? 'primary' : ''}" data-fo-zone="ALL">All Zones</button>
                ${state.zones.map((z) => `<button class="btn sm ${selectedZoneFilter === z.id ? 'primary' : ''}" data-fo-zone="${z.id}">Zone ${z.id}</button>`).join('')}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ASSIGNED ZONES + ACTIVE PATROLS -->
      <div class="grid two-col" style="margin-bottom:16px">
        <div class="panel">
          <div class="panel-head"><span>🌲 Assigned Forest Zones (${visibleZones.length})</span><span class="badge badge-cyan">5-Zone Network</span></div>
          <div class="panel-body scroll-list">
            ${visibleZones.map((z) => {
              const officer = state.users.find((u) => u.id === z.assignedOfficerId);
              return `
                <div class="item-card">
                  <div class="item-head">
                    <div class="item-title">${window.FG.esc(z.name)}</div>
                    ${window.FG.badgeForStatus(z.status)}
                  </div>
                  <div class="small">Area: ${z.areaKm2} km² • Stations: ${z.stationCount} • Base Camp: ${window.FG.esc(z.baseCamp.name)} • Lead: <b>${window.FG.esc(officer?.name || 'Unassigned')}</b></div>
                  <div class="small" style="margin-top:6px">Patrol Coverage: <b>${z.coverage}%</b> | Canopy Health: <b>${z.canopyHealth}%</b></div>
                  <div class="progress"><span style="width:${z.coverage}%"></span></div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="panel">
          <div class="panel-head"><span>🥾 Active Forest Patrols & Live Monitoring</span><span class="badge badge-green">${activePatrols.length} Active</span></div>
          <div class="panel-body scroll-list">
            ${state.patrols.map((p) => `
              <div class="item-card">
                <div class="item-head">
                  <div class="item-title">${window.FG.esc(p.officerName)} <span class="badge badge-cyan">Zone ${window.FG.esc(p.zone)}</span></div>
                  ${window.FG.badgeForStatus(p.status)}
                </div>
                <div class="small">${window.FG.esc(p.objective)}</div>
                <div class="small" style="margin-top:4px">
                  Team: ${window.FG.esc(p.team)} • Distance: <b>${p.distanceKm} km</b> • Checkpoints: <b>${p.checkpointsCompleted}/${p.checkpointsTotal}</b> •
                  <span class="badge ${p.gpsSource === 'Live Browser GPS' ? 'badge-live' : 'badge-sim'}">${window.FG.esc(p.gpsSource)}</span>
                </div>
                <div class="btn-row" style="margin-top:8px">
                  ${p.route?.length ? `<button class="btn sm cyan-btn" onclick="FGApp.focusMapOn(${p.route[p.route.length - 1][0]}, ${p.route[p.route.length - 1][1]}, '${window.FG.esc(p.officerName)} Patrol')">🗺️ Track Route</button>` : ''}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- SUBMITTED REPORTS REVIEW + SUBORDINATE ATTENDANCE & MONITORING -->
      <div class="grid two-col" style="margin-bottom:16px">
        <div class="panel">
          <div class="panel-head">
            <span>📄 Daily Patrol & Incident Reports (Review Queue)</span>
            <span class="badge badge-warn">${pendingReports.length} Pending</span>
          </div>
          <div class="panel-body scroll-list">
            ${state.reports.map((r) => `
              <div class="item-card">
                <div class="item-head">
                  <div class="item-title">${window.FG.esc(r.title)}</div>
                  <div class="btn-row">${window.FG.badgeForSeverity(r.severity)} ${window.FG.badgeForStatus(r.status)}</div>
                </div>
                <div class="small">
                  <b>${window.FG.esc(r.category)}</b> • Zone ${window.FG.esc(r.zone)} • By ${window.FG.esc(r.submittedByName)} • ${window.FG.fmtTime(r.timestamp)}
                  ${r.media?.length ? ` • <span class="cyan">📎 ${r.media.length} media file(s)</span>` : ''}
                </div>
                <p class="small" style="margin-top:5px;color:#d6eee4">${window.FG.esc(r.description)}</p>
                ${r.reviewRemark ? `<div class="small" style="margin-top:4px"><b>Officer Remark:</b> ${window.FG.esc(r.reviewRemark)}</div>` : ''}
                <div class="btn-row" style="margin-top:9px">
                  <button class="btn sm" data-review-report="${window.FG.esc(r.id)}">🔍 Review / Media</button>
                  ${r.status === 'Pending Review' ? `
                    <button class="btn sm primary" data-quick-approve="${window.FG.esc(r.id)}">✓ Approve</button>
                    <button class="btn sm danger" data-quick-reject="${window.FG.esc(r.id)}">✕ Reject</button>
                  ` : ''}
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="panel">
          <div class="panel-head"><span>👮 Subordinate Officers & Attendance Monitor</span><span class="badge badge-green">${subordinates.filter((s) => s.attendance !== 'Off Duty').length}/${subordinates.length} On Duty</span></div>
          <div class="panel-body table-wrap">
            <table class="fg-table">
              <thead>
                <tr><th>Officer</th><th>Zones</th><th>Attendance</th><th>Score</th><th>Actions</th></tr>
              </thead>
              <tbody>
                ${subordinates.map((s) => `
                  <tr>
                    <td>
                      <b>${window.FG.esc(s.name)}</b><br>
                      <span class="small">${window.FG.esc(s.badgeId)} • ${window.FG.esc(s.team)}</span>
                    </td>
                    <td>Zone ${window.FG.esc((s.assignedZones || []).join(', '))}</td>
                    <td>
                      ${window.FG.badgeForStatus(s.attendance)}<br>
                      <span class="small">${window.FG.fmtTime(s.checkInTime)}</span>
                    </td>
                    <td><b class="green">${s.performanceScore || 90}%</b></td>
                    <td>
                      <div class="btn-row">
                        <button class="btn sm cyan-btn" onclick="FGApp.focusMapOn(${s.lat}, ${s.lng}, '${window.FG.esc(s.name)}')">Map</button>
                        <button class="btn sm" data-instruct-officer="${window.FG.esc(s.id)}">Instruct</button>
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- INCIDENT HISTORY ARCHIVE -->
      <div class="panel">
        <div class="panel-head">
          <span>🕒 Unified Incident & Report History</span>
          <input id="foHistorySearch" value="${window.FG.esc(historySearch)}" placeholder="Search ID, category, zone, or status..." style="max-width:290px;padding:7px 10px">
        </div>
        <div class="panel-body table-wrap">
          <table class="fg-table">
            <thead>
              <tr><th>ID</th><th>Type</th><th>Category</th><th>Summary</th><th>Zone</th><th>Severity</th><th>Status</th><th>Timestamp</th></tr>
            </thead>
            <tbody>
              ${filteredHistory.slice(0, 20).map((item) => `
                <tr>
                  <td><code>${window.FG.esc(item.id)}</code></td>
                  <td>${window.FG.esc(item.kind)}</td>
                  <td>${window.FG.esc(item.category)}</td>
                  <td>${window.FG.esc(item.title)}</td>
                  <td>Zone ${window.FG.esc(item.zone)}</td>
                  <td>${window.FG.badgeForSeverity(item.severity)}</td>
                  <td>${window.FG.badgeForStatus(item.status)}</td>
                  <td class="small">${window.FG.fmtTime(item.time)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Bind events
    document.getElementById('foAssignPatrolBtn')?.addEventListener('click', openAssignPatrolModal);
    document.getElementById('foSendInstructionBtn')?.addEventListener('click', () => openSendInstructionModal());
    document.getElementById('foCreateEmergencyBtn')?.addEventListener('click', openCreateEmergencyModal);

    root.querySelectorAll('[data-fo-zone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedZoneFilter = btn.dataset.foZone;
        renderOfficerDashboard();
      });
    });

    document.getElementById('foHistorySearch')?.addEventListener('input', (e) => {
      historySearch = e.target.value;
      renderOfficerDashboard();
    });

    root.querySelectorAll('[data-instruct-officer]').forEach((btn) => {
      btn.addEventListener('click', () => openSendInstructionModal(btn.dataset.instructOfficer));
    });

    root.querySelectorAll('[data-review-report]').forEach((btn) => {
      btn.addEventListener('click', () => openReviewModal(btn.dataset.reviewReport));
    });

    root.querySelectorAll('[data-quick-approve]').forEach((btn) => {
      btn.addEventListener('click', () => submitReportDecision(btn.dataset.quickApprove, 'Approved', 'Verified and approved by Forest Officer.'));
    });

    root.querySelectorAll('[data-quick-reject]').forEach((btn) => {
      btn.addEventListener('click', () => openReviewModal(btn.dataset.quickReject));
    });
  }

  function openAssignPatrolModal() {
    const state = window.FG.state;
    const subs = state.users.filter((u) => u.role === 'Subordinate Forest Officer' || u.role === 'Patrol Team');
    window.FG.openModal(
      'Assign Patrol Team',
      `
      <form id="assignPatrolForm">
        <label>Subordinate Officer / Patrol Team</label>
        <select id="apOfficer" required>
          ${subs.map((u) => `<option value="${window.FG.esc(u.id)}">${window.FG.esc(u.name)} (${window.FG.esc(u.team)})</option>`).join('')}
        </select>
        <label>Forest Zone</label>
        <select id="apZone">
          ${state.zones.map((z) => `<option value="${window.FG.esc(z.id)}">${window.FG.esc(z.name)}</option>`).join('')}
        </select>
        <label>Patrol Objective & Route Brief</label>
        <textarea id="apObjective" required placeholder="Example: Sweeping northern firebreak corridor and inspecting stations ST-A03 to ST-A08."></textarea>
        <label>Total Checkpoints</label>
        <input id="apCheckpoints" type="number" min="2" max="15" value="5">
        <button type="submit" class="btn primary" style="margin-top:14px;width:100%">Dispatch Patrol Assignment</button>
      </form>
      `
    );

    document.getElementById('assignPatrolForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const officerId = document.getElementById('apOfficer').value;
      const officer = state.users.find((u) => u.id === officerId);
      const zone = document.getElementById('apZone').value;
      const objective = document.getElementById('apObjective').value.trim();
      const checkpointsTotal = Number(document.getElementById('apCheckpoints').value) || 5;

      try {
        await window.FG.request(
          'POST',
          '/api/patrols',
          {
            officerId,
            officerName: officer?.name || 'Officer',
            team: officer?.team || 'Patrol Unit',
            zone,
            objective,
            status: 'Active',
            gpsSource: 'Simulated Demo Trail',
            checkpointsTotal,
            actor: window.FG.currentUser?.name
          },
          (st) => {
            const z = st.zones.find((item) => item.id === zone) || st.zones[0];
            st.patrols.unshift({
              id: `PAT-${Date.now()}`,
              officerId,
              officerName: officer?.name || 'Officer',
              team: officer?.team || 'Patrol Unit',
              zone,
              objective,
              status: 'Active',
              gpsSource: 'Simulated Demo Trail',
              startTime: new Date().toISOString(),
              endTime: null,
              distanceKm: 0.4,
              checkpointsCompleted: 1,
              checkpointsTotal,
              route: [z.center]
            });
          }
        );
        window.FG.closeModal();
        window.FG.toast(`Patrol assigned to ${officer?.name} in Zone ${zone}.`);
      } catch (err) {
        window.FG.toast(err.message, 'danger');
      }
    });
  }

  function openSendInstructionModal(preselectedId) {
    const state = window.FG.state;
    const subs = state.users.filter((u) => u.role === 'Subordinate Forest Officer' || u.role === 'Patrol Team');
    window.FG.openModal(
      'Send Task & Instruction to Subordinate Officer',
      `
      <form id="sendInstructionForm">
        <label>Recipient Officer</label>
        <select id="siOfficer">
          ${subs.map((u) => `<option value="${window.FG.esc(u.id)}" ${u.id === preselectedId ? 'selected' : ''}>${window.FG.esc(u.name)} (${window.FG.esc(u.badgeId)})</option>`).join('')}
        </select>
        <label>Target Zone</label>
        <select id="siZone">
          ${state.zones.map((z) => `<option value="${window.FG.esc(z.id)}">Zone ${window.FG.esc(z.id)}</option>`).join('')}
        </select>
        <label>Task Title</label>
        <input id="siTitle" required placeholder="Inspect ridge perimeter & verify sensor reading">
        <label>Priority & Due Time</label>
        <div class="grid two-col">
          <select id="siPriority"><option>High</option><option selected>Medium</option><option>Low</option></select>
          <input id="siDue" value="17:00" placeholder="17:00">
        </div>
        <label>Operational Instructions</label>
        <textarea id="siNotes" placeholder="Provide clear instructions and safety guidelines..."></textarea>
        <button type="submit" class="btn primary" style="margin-top:14px;width:100%">Send Instruction & Duty Task</button>
      </form>
      `
    );

    document.getElementById('sendInstructionForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const assignedTo = document.getElementById('siOfficer').value;
      const targetUser = state.users.find((u) => u.id === assignedTo);
      const payload = {
        assignedTo,
        assignedToName: targetUser?.name || 'Officer',
        assignedBy: window.FG.currentUser?.name || 'Forest Officer',
        zone: document.getElementById('siZone').value,
        title: document.getElementById('siTitle').value.trim(),
        priority: document.getElementById('siPriority').value,
        dueTime: document.getElementById('siDue').value.trim() || '18:00',
        notes: document.getElementById('siNotes').value.trim()
      };
      try {
        await window.FG.request('POST', '/api/tasks', payload, (st) => {
          st.tasks.unshift({ id: `TSK-${Date.now()}`, ...payload, shift: 'Current Shift', status: 'Pending' });
        });
        window.FG.closeModal();
        window.FG.toast(`Instruction dispatched to ${payload.assignedToName}.`);
      } catch (err) {
        window.FG.toast(err.message, 'danger');
      }
    });
  }

  function openCreateEmergencyModal() {
    const state = window.FG.state;
    const subs = state.users.filter((u) => u.role === 'Subordinate Forest Officer' || u.role === 'Patrol Team');
    const categories = ['Forest Fire', 'Illegal Logging', 'Poaching', 'Wildlife Emergency', 'Missing Patrol Officer', 'Unauthorized Forest Entry', 'Natural Disasters'];
    window.FG.openModal(
      'Create Emergency Mission',
      `
      <form id="createEmergencyForm">
        <label>Emergency Category</label>
        <select id="ceCat">${categories.map((c) => `<option>${c}</option>`).join('')}</select>
        <label>Mission Title</label>
        <input id="ceTitle" required placeholder="e.g., Rapid Containment — Sector B Ridge Fire">
        <div class="grid two-col">
          <div>
            <label>Forest Zone</label>
            <select id="ceZone">${state.zones.map((z) => `<option value="${window.FG.esc(z.id)}">Zone ${window.FG.esc(z.id)}</option>`).join('')}</select>
          </div>
          <div>
            <label>Severity Classification</label>
            <select id="ceSeverity"><option>Critical</option><option selected>High</option><option>Moderate</option><option>Low</option></select>
          </div>
        </div>
        <label>Assign Response Officers</label>
        <div class="btn-row" style="margin-top:4px">
          ${subs.map((u) => `<label style="margin:0;display:inline-flex;gap:5px;align-items:center"><input type="checkbox" name="ceOfficers" value="${window.FG.esc(u.id)}"> ${window.FG.esc(u.name)}</label>`).join('')}
        </div>
        <label>Mission Brief</label>
        <textarea id="ceNote" required placeholder="Specify coordinates, hazards, and containment directives."></textarea>
        <button type="submit" class="btn danger" style="margin-top:14px;width:100%">Launch Emergency Mission & Notify HQ</button>
      </form>
      `
    );

    document.getElementById('createEmergencyForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const assignedOfficers = Array.from(document.querySelectorAll('input[name="ceOfficers"]:checked')).map((el) => el.value);
      const zone = document.getElementById('ceZone').value;
      const payload = {
        category: document.getElementById('ceCat').value,
        title: document.getElementById('ceTitle').value.trim(),
        zone,
        severity: document.getElementById('ceSeverity').value,
        assignedOfficers,
        note: document.getElementById('ceNote').value.trim(),
        reportedBy: window.FG.currentUser?.name || 'Forest Officer',
        actor: window.FG.currentUser?.name || 'Forest Officer'
      };
      try {
        await window.FG.request('POST', '/api/emergencies', payload, (st) => {
          const z = st.zones.find((item) => item.id === zone) || st.zones[0];
          st.emergencies.unshift({
            id: `EMG-${Date.now()}`,
            ...payload,
            lat: z.center[0],
            lng: z.center[1],
            status: assignedOfficers.length ? 'Dispatched' : 'Reported',
            isSOS: false,
            createdAt: new Date().toISOString(),
            timeline: [{ time: new Date().toISOString(), actor: payload.reportedBy, action: 'Reported', note: payload.note }],
            closureReport: null
          });
        });
        window.FG.closeModal();
        window.FG.toast(`Emergency mission "${payload.title}" launched!`, 'danger');
      } catch (err) {
        window.FG.toast(err.message, 'danger');
      }
    });
  }

  function openReviewModal(reportId) {
    const r = window.FG.state.reports.find((item) => item.id === reportId);
    if (!r) return;
    const mediaHtml = r.media?.length
      ? r.media
          .map((m) =>
            m.type === 'video'
              ? `<video controls src="${m.dataUrl}" style="max-height:220px;width:100%;border-radius:8px;margin-top:8px"></video>`
              : `<img src="${m.dataUrl}" alt="${window.FG.esc(m.name)}" style="max-height:220px;border-radius:8px;margin-top:8px">`
          )
          .join('')
      : '<p class="small">No photographs or videos attached to this report.</p>';

    window.FG.openModal(
      `Review Report ${r.id}`,
      `
      <div class="item-card">
        <div class="item-head">
          <div class="item-title">${window.FG.esc(r.title)}</div>
          ${window.FG.badgeForSeverity(r.severity)}
        </div>
        <div class="small">Category: <b>${window.FG.esc(r.category)}</b> • Zone ${window.FG.esc(r.zone)} • Coords: ${Number(r.lat).toFixed(4)}, ${Number(r.lng).toFixed(4)}</div>
        <div class="small">Submitted by: <b>${window.FG.esc(r.submittedByName)}</b> on ${window.FG.fmtTime(r.timestamp)}</div>
        <p style="margin-top:10px;font-size:13px;line-height:1.6">${window.FG.esc(r.description)}</p>
      </div>
      <div style="margin:12px 0">
        <b class="cyan" style="font-size:12px">Attached Field Media</b>
        ${mediaHtml}
      </div>
      <label>Forest Officer Review Remark</label>
      <textarea id="reviewRemarkInput" placeholder="Enter approval instructions or rejection reason...">${window.FG.esc(r.reviewRemark || '')}</textarea>
      <div class="btn-row" style="margin-top:14px">
        <button class="btn primary" id="modalApproveBtn">✓ Approve Report</button>
        <button class="btn danger" id="modalRejectBtn">✕ Reject Report</button>
        <button class="btn cyan-btn" id="modalEscalateBtn">🚨 Escalate to Emergency</button>
      </div>
      `
    );

    document.getElementById('modalApproveBtn')?.addEventListener('click', () => {
      submitReportDecision(r.id, 'Approved', document.getElementById('reviewRemarkInput').value.trim());
    });
    document.getElementById('modalRejectBtn')?.addEventListener('click', () => {
      submitReportDecision(r.id, 'Rejected', document.getElementById('reviewRemarkInput').value.trim() || 'Insufficient evidence; re-verify in field.');
    });
    document.getElementById('modalEscalateBtn')?.addEventListener('click', async () => {
      await submitReportDecision(r.id, 'Escalated', document.getElementById('reviewRemarkInput').value.trim() || 'Escalated to Emergency Command.');
      await window.FG.request('POST', '/api/emergencies', {
        category: r.category.includes('Fire') ? 'Forest Fire' : r.category.includes('Logging') ? 'Illegal Logging' : 'Wildlife Emergency',
        title: `Escalated: ${r.title}`,
        zone: r.zone,
        lat: r.lat,
        lng: r.lng,
        severity: 'High',
        reportedBy: window.FG.currentUser?.name || 'Forest Officer',
        note: r.description
      });
      window.FG.toast('Report escalated to Emergency Response System!', 'danger');
    });
  }

  async function submitReportDecision(reportId, status, reviewRemark) {
    const reviewedBy = window.FG.currentUser?.name || 'Forest Officer';
    try {
      await window.FG.request(
        'PATCH',
        `/api/reports/${encodeURIComponent(reportId)}`,
        { status, reviewRemark, reviewedBy },
        (st) => {
          const item = st.reports.find((r) => r.id === reportId);
          if (item) {
            item.status = status;
            item.reviewRemark = reviewRemark;
            item.reviewedBy = reviewedBy;
            item.reviewedAt = new Date().toISOString();
          }
          st.messages.unshift({
            id: `MSG-${Date.now()}`,
            channel: 'patrol-ops',
            senderName: reviewedBy,
            senderRole: 'Forest Officer',
            type: 'Report Approval',
            text: `Report ${reportId} marked ${status}: ${reviewRemark}`,
            timestamp: new Date().toISOString()
          });
        }
      );
      window.FG.closeModal();
      window.FG.toast(`Report ${reportId} marked ${status}. Notification sent.`);
    } catch (err) {
      window.FG.toast(err.message, 'danger');
    }
  }

  window.FGOfficerDashboard = { render: renderOfficerDashboard, openAssignPatrolModal, openCreateEmergencyModal };
  window.FG.subscribe(() => renderOfficerDashboard());
})();
