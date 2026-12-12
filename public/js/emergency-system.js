/**
 * 6. EMERGENCY RESPONSE SYSTEM
 * All 7 emergency categories, SOS triggers, location, severity, officer dispatch,
 * status lifecycle, audit timeline, senior notifications, and structured closure reports.
 */
(function () {
  const CATEGORIES = [
    'Forest Fire',
    'Illegal Logging',
    'Poaching',
    'Wildlife Emergency',
    'Missing Patrol Officer',
    'Unauthorized Forest Entry',
    'Natural Disasters'
  ];
  const STATUS_FLOW = ['Reported', 'Dispatched', 'En Route', 'On Site', 'Contained'];

  let categoryFilter = 'ALL';

  function renderEmergencySystem() {
    const root = document.getElementById('emergency-system');
    const state = window.FG.state;
    if (!root || !state) return;

    const list = categoryFilter === 'ALL'
      ? state.emergencies
      : state.emergencies.filter((e) => e.category === categoryFilter);

    const activeCount = state.emergencies.filter((e) => e.status !== 'Closed').length;
    const criticalCount = state.emergencies.filter((e) => e.status !== 'Closed' && e.severity === 'Critical').length;

    root.innerHTML = `
      <div class="section-header-row">
        <div>
          <div class="section-title first">🚨 EMERGENCY RESPONSE MANAGEMENT SYSTEM</div>
          <p class="section-sub" style="margin-bottom:0">
            Coordinate 7 emergency categories with SOS dispatch, severity triage, response team assignment,
            real-time status timeline, senior officer alerting, and mandatory closure reports.
          </p>
        </div>
        <div class="btn-row">
          <button class="sos-header-btn" id="emgSosTriggerBtn">🆘 TRIGGER EMERGENCY SOS</button>
          <button class="btn primary" id="emgNewIncidentBtn">+ Log Emergency Incident</button>
        </div>
      </div>

      <div class="grid kpi-grid">
        <div class="panel kpi-card">
          <div class="kpi-label">Active Emergencies</div>
          <div class="kpi-val" style="color:${activeCount ? '#ff8585' : 'var(--green)'}">${activeCount}</div>
          <div class="kpi-foot">${criticalCount} Critical / SOS</div>
        </div>
        <div class="panel kpi-card">
          <div class="kpi-label">Closed & Documented</div>
          <div class="kpi-val">${state.emergencies.filter((e) => e.status === 'Closed').length}</div>
          <div class="kpi-foot">With Closure Audit Report</div>
        </div>
        <div class="panel kpi-card">
          <div class="kpi-label">Response Personnel</div>
          <div class="kpi-val cyan">${state.users.filter((u) => u.active && u.attendance !== 'Off Duty').length}</div>
          <div class="kpi-foot">Available / On Patrol</div>
        </div>
        <div class="panel kpi-card">
          <div class="kpi-label">Emergency Categories</div>
          <div class="kpi-val">7</div>
          <div class="kpi-foot">Fire, Logging, Poaching, Wildlife, SOS, Entry, Disasters</div>
        </div>
      </div>

      <!-- CATEGORY FILTER PILLS -->
      <div class="panel" style="margin-bottom:16px">
        <div class="panel-body btn-row">
          <button class="btn sm ${categoryFilter === 'ALL' ? 'primary' : ''}" data-emg-cat="ALL">All Categories (${state.emergencies.length})</button>
          ${CATEGORIES.map((c) => `
            <button class="btn sm ${categoryFilter === c ? 'primary' : ''}" data-emg-cat="${window.FG.esc(c)}">${window.FG.esc(c)}</button>
          `).join('')}
        </div>
      </div>

      <!-- INCIDENT CARDS WITH TIMELINE & WORKFLOW -->
      <div class="grid two-col">
        ${list.map((e) => {
          const assignedNames = (e.assignedOfficers || []).map((id) => state.users.find((u) => u.id === id)?.name || id);
          return `
          <div class="panel" style="border-color:${e.status === 'Closed' ? 'var(--border)' : e.severity === 'Critical' ? 'rgba(255,87,87,.7)' : 'rgba(255,189,54,.5)'}">
            <div class="panel-head">
              <span>${e.isSOS ? '🆘 SOS — ' : '🚨 '}${window.FG.esc(e.id)} • ${window.FG.esc(e.category)}</span>
              <div class="btn-row">${window.FG.badgeForSeverity(e.severity)} ${window.FG.badgeForStatus(e.status)}</div>
            </div>
            <div class="panel-body">
              <h3 style="font-size:15px;margin-bottom:6px">${window.FG.esc(e.title)}</h3>
              <div class="small">
                Location: <b>Zone ${window.FG.esc(e.zone)}</b> (${Number(e.lat).toFixed(4)}, ${Number(e.lng).toFixed(4)}) •
                Reported by: <b>${window.FG.esc(e.reportedBy)}</b> • ${window.FG.fmtTime(e.createdAt)}
              </div>
              <div class="small" style="margin-top:5px">
                Assigned Officers: <b>${assignedNames.length ? window.FG.esc(assignedNames.join(', ')) : 'Pending Assignment'}</b>
              </div>

              <div class="timeline" style="margin-top:12px">
                ${(e.timeline || []).map((t) => `
                  <div class="timeline-item" style="padding-bottom:10px">
                    <b class="cyan">${window.FG.esc(t.action)}</b> — <span class="small">${window.FG.esc(t.actor)} (${window.FG.fmtTime(t.time)})</span><br>
                    <span class="small">${window.FG.esc(t.note)}</span>
                  </div>
                `).join('')}
              </div>

              ${e.closureReport ? `
                <div class="item-card" style="border-color:rgba(56,245,138,.45)">
                  <b class="green" style="font-size:12px">✅ Emergency Closure Report (Signed by ${window.FG.esc(e.closureReport.closedBy)})</b>
                  <div class="small"><b>Root Cause:</b> ${window.FG.esc(e.closureReport.rootCause)}</div>
                  <div class="small"><b>Damage:</b> ${window.FG.esc(e.closureReport.damageAssessment)}</div>
                  <div class="small"><b>Resources Used:</b> ${window.FG.esc(e.closureReport.resourcesDeployed)}</div>
                  <div class="small"><b>Recovery Plan:</b> ${window.FG.esc(e.closureReport.recoveryPlan)}</div>
                </div>
              ` : `
                <div class="btn-row" style="margin-top:12px">
                  <button class="btn sm cyan-btn" onclick="FGApp.focusMapOn(${e.lat}, ${e.lng}, '${window.FG.esc(e.title)}')">🗺️ Map</button>
                  <button class="btn sm" data-emg-assign="${window.FG.esc(e.id)}">👮 Assign Officers</button>
                  ${STATUS_FLOW.filter((s) => s !== e.status).map((s) => `
                    <button class="btn sm warning" data-emg-status="${window.FG.esc(e.id)}:${s}">→ ${s}</button>
                  `).join('')}
                  <button class="btn sm primary" data-emg-close="${window.FG.esc(e.id)}">✓ Close & File Report</button>
                </div>
              `}
            </div>
          </div>
          `;
        }).join('')}
      </div>
    `;

    root.querySelectorAll('[data-emg-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        categoryFilter = btn.dataset.emgCat;
        renderEmergencySystem();
      });
    });

    document.getElementById('emgSosTriggerBtn')?.addEventListener('click', () => window.FGSubordinateDashboard.openSosModal());
    document.getElementById('emgNewIncidentBtn')?.addEventListener('click', () => window.FGOfficerDashboard.openCreateEmergencyModal());

    root.querySelectorAll('[data-emg-assign]').forEach((btn) => {
      btn.addEventListener('click', () => openAssignResponseModal(btn.dataset.emgAssign));
    });

    root.querySelectorAll('[data-emg-status]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const [id, status] = btn.dataset.emgStatus.split(':');
        const actor = window.FG.currentUser?.name || 'Coordinator';
        await window.FG.request('PATCH', `/api/emergencies/${encodeURIComponent(id)}`, {
          status,
          actor,
          note: `Response stage moved to ${status} by ${actor}.`
        }, (st) => {
          const item = st.emergencies.find((x) => x.id === id);
          if (item) {
            item.status = status;
            item.timeline.push({ time: new Date().toISOString(), actor, action: status, note: `Moved to ${status}.` });
          }
        });
        window.FG.toast(`Emergency ${id} updated to ${status}.`);
      });
    });

    root.querySelectorAll('[data-emg-close]').forEach((btn) => {
      btn.addEventListener('click', () => openClosureModal(btn.dataset.emgClose));
    });
  }

  function openAssignResponseModal(emergencyId) {
    const emg = window.FG.state.emergencies.find((e) => e.id === emergencyId);
    const officers = window.FG.state.users.filter((u) => u.active && u.role !== 'Administrator');
    if (!emg) return;
    window.FG.openModal(
      `Assign Response Officers — ${emg.id}`,
      `
      <form id="assignRespForm">
        <label>Select Officers & Patrol Teams</label>
        <div class="scroll-list" style="max-height:240px">
          ${officers.map((u) => `
            <label style="display:flex;align-items:center;gap:8px;padding:6px 0">
              <input type="checkbox" name="respOff" value="${window.FG.esc(u.id)}" ${(emg.assignedOfficers || []).includes(u.id) ? 'checked' : ''}>
              <span><b>${window.FG.esc(u.name)}</b> (${window.FG.esc(u.role)} • ${window.FG.esc(u.team)})</span>
            </label>
          `).join('')}
        </div>
        <label>Dispatch Directive</label>
        <input id="respNote" value="Proceed immediately to coordinates with emergency equipment.">
        <button type="submit" class="btn primary" style="margin-top:14px;width:100%">Confirm Officer Assignment</button>
      </form>
      `
    );

    document.getElementById('assignRespForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const assignedOfficers = Array.from(document.querySelectorAll('input[name="respOff"]:checked')).map((el) => el.value);
      const actor = window.FG.currentUser?.name || 'Command Officer';
      const note = document.getElementById('respNote').value.trim();
      await window.FG.request('PATCH', `/api/emergencies/${encodeURIComponent(emergencyId)}`, {
        assignedOfficers,
        status: emg.status === 'Reported' ? 'Dispatched' : emg.status,
        actor,
        note: `Assigned ${assignedOfficers.length} officer(s): ${note}`
      }, (st) => {
        const item = st.emergencies.find((x) => x.id === emergencyId);
        if (item) {
          item.assignedOfficers = assignedOfficers;
          if (item.status === 'Reported') item.status = 'Dispatched';
          item.timeline.push({ time: new Date().toISOString(), actor, action: 'Dispatched', note });
        }
      });
      window.FG.closeModal();
      window.FG.toast('Response officers assigned and notified!');
    });
  }

  function openClosureModal(emergencyId) {
    const emg = window.FG.state.emergencies.find((e) => e.id === emergencyId);
    if (!emg) return;
    window.FG.openModal(
      `File Emergency Closure Report — ${emg.id}`,
      `
      <form id="emgClosureForm">
        <label>Verified Root Cause</label>
        <input id="clCause" required placeholder="e.g., Dry leaf ignition / Unauthorized timber vehicle">
        <label>Damage & Ecological Assessment</label>
        <textarea id="clDamage" required placeholder="Specify area impacted, trees affected, or zero casualties..."></textarea>
        <label>Resources & Personnel Deployed</label>
        <input id="clResources" required placeholder="e.g., Patrol Team Alpha, 2 fire kits, 1 medical kit">
        <label>Post-Incident Recovery & Watch Plan</label>
        <textarea id="clRecovery" required placeholder="48-hour monitoring schedule, community alert follow-up..."></textarea>
        <button type="submit" class="btn primary" style="margin-top:14px;width:100%">Submit Closure Report & Close Emergency</button>
      </form>
      `
    );

    document.getElementById('emgClosureForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const actor = window.FG.currentUser?.name || 'Forest Officer';
      const closureReport = {
        rootCause: document.getElementById('clCause').value.trim(),
        damageAssessment: document.getElementById('clDamage').value.trim(),
        resourcesDeployed: document.getElementById('clResources').value.trim(),
        recoveryPlan: document.getElementById('clRecovery').value.trim()
      };
      await window.FG.request('PATCH', `/api/emergencies/${encodeURIComponent(emergencyId)}`, {
        status: 'Closed',
        actor,
        note: 'Formal emergency closure report filed and signed.',
        closureReport
      }, (st) => {
        const item = st.emergencies.find((x) => x.id === emergencyId);
        if (item) {
          item.status = 'Closed';
          item.closureReport = { ...closureReport, closedBy: actor, closedAt: new Date().toISOString() };
          item.timeline.push({ time: new Date().toISOString(), actor, action: 'Closed', note: 'Closure report filed.' });
        }
      });
      window.FG.closeModal();
      window.FG.toast(`Emergency ${emergencyId} formally closed with audit report.`);
    });
  }

  window.FGEmergencySystem = { render: renderEmergencySystem };
  window.FG.subscribe(() => {
    if (window.FG.activeView === 'emergency-system' || document.body.classList.contains('show-all-sections')) {
      renderEmergencySystem();
    }
  });
})();
