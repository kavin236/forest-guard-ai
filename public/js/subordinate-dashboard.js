/**
 * 2. SUBORDINATE FOREST OFFICER DASHBOARD
 * Personal login, assigned areas, duty schedule, permissioned GPS patrol tracking,
 * start/end patrol, photo/video incident reporting, SOS emergency trigger, and senior comms.
 */
(function () {
  let gpsWatchId = null;
  let gpsConsentGranted = false;
  let latestGps = null; // { lat, lng, accuracy, live: boolean }
  let pendingMedia = []; // [{ name, type, dataUrl }]
  let timerInterval = null;

  function formatElapsed(startIso) {
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(startIso).getTime()) / 1000));
    const h = String(Math.floor(diffSec / 3600)).padStart(2, '0');
    const m = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
    const s = String(diffSec % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  }

  function stopTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function renderSubordinateDashboard() {
    const root = document.getElementById('subordinate-dashboard');
    const state = window.FG.state;
    const current = window.FG.currentUser;
    if (!root || !state) return;

    const subordinates = state.users.filter((u) => u.role === 'Subordinate Forest Officer' || u.role === 'Patrol Team');
    const isFieldRole = current && (current.role === 'Subordinate Forest Officer' || current.role === 'Patrol Team');
    const activeOfficer = isFieldRole ? current : subordinates[0];

    const myZones = state.zones.filter((z) => (activeOfficer?.assignedZones || []).includes(z.id));
    const myTasks = state.tasks.filter((t) => t.assignedTo === activeOfficer?.id);
    const completedTasks = myTasks.filter((t) => t.status === 'Completed').length;
    const taskPct = myTasks.length ? Math.round((completedTasks / myTasks.length) * 100) : 100;

    const myActivePatrol = state.patrols.find((p) => p.officerId === activeOfficer?.id && p.status === 'Active');
    const myPatrolHistory = state.patrols.filter((p) => p.officerId === activeOfficer?.id);
    const myReports = state.reports.filter((r) => r.submittedBy === activeOfficer?.id);
    const seniorMessages = state.messages.filter((m) => m.channel === 'patrol-ops' || m.channel === 'hq-command' || m.channel === 'emergency-broadcast').slice(0, 8);

    root.innerHTML = `
      <div class="section-header-row">
        <div>
          <div class="section-title first">🥾 SUBORDINATE FOREST OFFICER DASHBOARD</div>
          <p class="section-sub" style="margin-bottom:0">
            Field Session: <b class="green">${window.FG.esc(activeOfficer?.name || 'Ranger')}</b> (${window.FG.esc(activeOfficer?.badgeId || '')}) •
            ${!isFieldRole ? '<span class="badge badge-warn">Previewing Subordinate View — Sign in below as Field Officer for personal session</span>' : '<span class="badge badge-live">Authenticated Field Officer Session</span>'}
          </p>
        </div>
        <div class="btn-row">
          <button class="btn" id="sfoPersonalLoginBtn">🔐 Personal Officer Login</button>
          <button class="sos-header-btn" id="sfoSosBtn">🆘 EMERGENCY SOS</button>
        </div>
      </div>

      <!-- PERSONAL LOGIN BAR & ATTENDANCE -->
      <div class="panel" style="margin-bottom:16px">
        <div class="panel-head">
          <span>🪪 Personal Field Account & Attendance Status</span>
          <div class="btn-row">
            ${subordinates.map((s) => `
              <button class="btn sm ${s.id === activeOfficer?.id ? 'primary' : ''}" data-sfo-switch="${window.FG.esc(s.id)}">
                ${window.FG.esc(s.name)} (${window.FG.esc(s.badgeId)})
              </button>
            `).join('')}
          </div>
        </div>
        <div class="panel-body">
          <div class="grid three-col" style="margin-top:0">
            <div>
              <div class="small">Logged-in Profile</div>
              <div style="font-size:15px;font-weight:700;margin-top:3px">${window.FG.esc(activeOfficer?.name)}</div>
              <div class="small">${window.FG.esc(activeOfficer?.title)} • ${window.FG.esc(activeOfficer?.team)}</div>
            </div>
            <div>
              <div class="small">Attendance Status</div>
              <div class="btn-row" style="margin-top:5px">
                ${window.FG.badgeForStatus(activeOfficer?.attendance || 'Standby')}
                <button class="btn sm primary" id="sfoCheckInBtn">✓ Mark Present</button>
                <button class="btn sm" id="sfoOffDutyBtn">Off Duty</button>
              </div>
            </div>
            <div>
              <div class="small">Task Completion Status (${completedTasks}/${myTasks.length})</div>
              <div style="font-size:18px;font-weight:800;color:var(--green)">${taskPct}%</div>
              <div class="progress"><span style="width:${taskPct}%"></span></div>
            </div>
          </div>
        </div>
      </div>

      <!-- PATROL CONTROL + GPS PERMISSION TRACKING -->
      <div class="grid two-col" style="margin-bottom:16px">
        <div class="panel">
          <div class="panel-head">
            <span>🛰️ Patrol Control & Permissioned GPS Tracking</span>
            <span class="badge ${gpsConsentGranted ? 'badge-live' : 'badge-sim'}">${gpsConsentGranted ? 'LIVE GPS PERMITTED' : 'SIMULATED / NO GPS PERMISSION'}</span>
          </div>
          <div class="panel-body">
            <div class="item-card">
              <div class="item-head">
                <div class="item-title">${myActivePatrol ? `Active Patrol: ${window.FG.esc(myActivePatrol.id)} (Zone ${window.FG.esc(myActivePatrol.zone)})` : 'No Active Patrol Running'}</div>
                ${myActivePatrol ? `<span class="badge badge-green" id="patrolElapsedClock">${formatElapsed(myActivePatrol.startTime)}</span>` : '<span class="badge badge-warn">Idle</span>'}
              </div>
              <p class="small">${myActivePatrol ? window.FG.esc(myActivePatrol.objective) : 'Select a zone and press Start Patrol to begin route & checkpoint logging.'}</p>
              <div class="small" style="margin-top:6px">
                Location Status:
                ${latestGps
                  ? `<b>${latestGps.lat.toFixed(5)}, ${latestGps.lng.toFixed(5)}</b> (${latestGps.live ? 'Live Browser Geolocation' : 'Simulated Field Waypoint'})`
                  : `Default Zone Center (${activeOfficer?.lat?.toFixed(4)}, ${activeOfficer?.lng?.toFixed(4)} — Simulated Demo)`}
              </div>
            </div>

            <div class="grid two-col" style="margin-top:10px">
              <div>
                <label>Patrol Zone</label>
                <select id="sfoPatrolZone">
                  ${(myZones.length ? myZones : state.zones).map((z) => `<option value="${window.FG.esc(z.id)}">${window.FG.esc(z.name)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label>Patrol Objective</label>
                <input id="sfoPatrolObj" value="Sector perimeter & sensor check" placeholder="Patrol brief">
              </div>
            </div>

            <div class="btn-row" style="margin-top:12px">
              ${!myActivePatrol
                ? `<button class="btn primary" id="sfoStartPatrolBtn">▶ Start Patrol</button>`
                : `
                  <button class="btn cyan-btn" id="sfoCheckpointBtn">+ Log Checkpoint (${myActivePatrol.checkpointsCompleted}/${myActivePatrol.checkpointsTotal})</button>
                  <button class="btn danger" id="sfoEndPatrolBtn">■ End Patrol</button>
                `}
              <button class="btn" id="sfoEnableGpsBtn">📍 Allow Live Browser GPS</button>
              <button class="btn warning" id="sfoSimWaypointBtn">🧭 Log Simulated Demo Waypoint</button>
            </div>
            <p class="small" style="margin-top:8px">
              GPS tracking requests browser geolocation permission explicitly. Simulated waypoints are clearly marked as demo trails and never presented as real GPS.
            </p>
          </div>
        </div>

        <!-- ASSIGNED AREAS & DAILY DUTY SCHEDULE -->
        <div class="panel">
          <div class="panel-head"><span>📅 Assigned Patrol Areas & Daily Duty Schedule</span><span class="badge badge-cyan">${myZones.length} Zones</span></div>
          <div class="panel-body">
            <div class="btn-row" style="margin-bottom:10px">
              ${myZones.map((z) => `
                <div class="zone" style="flex:1;min-width:120px;padding:10px">
                  <div class="big" style="font-size:16px">Zone ${window.FG.esc(z.id)}</div>
                  <div class="small">${window.FG.esc(z.baseCamp.name)} • ${z.stationCount} Nodes</div>
                </div>
              `).join('')}
            </div>
            <div class="scroll-list" style="max-height:220px">
              ${myTasks.length ? myTasks.map((t) => `
                <div class="item-card">
                  <div class="item-head">
                    <div class="item-title">${window.FG.esc(t.title)}</div>
                    ${window.FG.badgeForStatus(t.status)}
                  </div>
                  <div class="small">Zone ${window.FG.esc(t.zone)} • Shift: ${window.FG.esc(t.shift)} • Due: ${window.FG.esc(t.dueTime)} • By ${window.FG.esc(t.assignedBy)}</div>
                  <div class="small">${window.FG.esc(t.notes)}</div>
                  <div class="btn-row" style="margin-top:7px">
                    ${t.status !== 'In Progress' && t.status !== 'Completed' ? `<button class="btn sm cyan-btn" data-task-status="${t.id}:In Progress">Start Task</button>` : ''}
                    ${t.status !== 'Completed' ? `<button class="btn sm primary" data-task-status="${t.id}:Completed">Mark Completed</button>` : ''}
                  </div>
                </div>
              `).join('') : '<p class="small">No pending duty tasks assigned right now.</p>'}
            </div>
          </div>
        </div>
      </div>

      <!-- LIVE INCIDENT REPORTING (PHOTO + VIDEO) + SENIOR OFFICER COMMS -->
      <div class="grid two-col" style="margin-bottom:16px">
        <div class="panel">
          <div class="panel-head">
            <span>📸 Live Incident, Wildlife, Fire & Suspicious Activity Report</span>
            <div class="btn-row">
              <button class="btn sm warning" data-preset-cat="Suspicious Activity">👁️ Suspicious</button>
              <button class="btn sm danger" data-preset-cat="Fire & Smoke">🔥 Fire / Smoke</button>
              <button class="btn sm" data-preset-cat="Wildlife Sighting">🐾 Wildlife</button>
            </div>
          </div>
          <div class="panel-body">
            <form id="sfoReportForm">
              <div class="grid two-col">
                <div>
                  <label>Report Category</label>
                  <select id="sfoRepCategory">
                    <option>Daily Patrol Report</option>
                    <option>Suspicious Activity</option>
                    <option>Fire & Smoke</option>
                    <option>Illegal Logging</option>
                    <option>Wildlife Sighting</option>
                    <option>Community Complaint</option>
                  </select>
                </div>
                <div>
                  <label>Zone & Severity</label>
                  <div class="grid two-col">
                    <select id="sfoRepZone">${state.zones.map((z) => `<option value="${z.id}" ${(activeOfficer?.assignedZones || []).includes(z.id) ? 'selected' : ''}>Zone ${z.id}</option>`).join('')}</select>
                    <select id="sfoRepSeverity"><option>Low</option><option selected>Moderate</option><option>High</option><option>Critical</option></select>
                  </div>
                </div>
              </div>
              <label>Incident / Patrol Title</label>
              <input id="sfoRepTitle" required placeholder="Brief title of observation or incident">
              <label>Detailed Field Notes</label>
              <textarea id="sfoRepDesc" required placeholder="Describe activity, wildlife count, smoke direction, or suspect description..."></textarea>
              <label>Upload Photographs & Videos (Real File Preview & Submission)</label>
              <input type="file" id="sfoMediaInput" accept="image/*,video/*" multiple>
              <div class="upload-preview" id="sfoMediaPreview">Selected photos or videos will preview here</div>
              <label style="display:flex;align-items:center;gap:8px">
                <input type="checkbox" id="sfoEscalateEmergency">
                Also trigger Priority Emergency Dispatch for Senior Officers
              </label>
              <button type="submit" class="btn primary" style="margin-top:12px;width:100%">Submit Field Report to Forest Officer</button>
            </form>
          </div>
        </div>

        <!-- SENIOR COMMS + MY SUBMITTED REPORTS & APPROVAL STATUS -->
        <div class="panel">
          <div class="panel-head"><span>💬 Senior Officer Communication & Report Approvals</span><button class="btn sm" onclick="FGApp.switchView('comms')">Open Full Comms →</button></div>
          <div class="panel-body">
            <div class="chat-thread" style="height:220px;margin-bottom:10px">
              ${seniorMessages.map((m) => `
                <div class="chat-msg ${m.type === 'Emergency Announcement' ? 'announcement' : ''}">
                  <div class="small"><b class="cyan">${window.FG.esc(m.senderName)}</b> (${window.FG.esc(m.senderRole)}) • ${window.FG.fmtTime(m.timestamp)}</div>
                  <div style="font-size:12px;margin-top:3px">${window.FG.esc(m.text)}</div>
                </div>
              `).join('')}
            </div>
            <form id="sfoQuickMsgForm" class="btn-row">
              <input id="sfoQuickMsgInput" placeholder="Message senior officer / HQ..." style="flex:1" required>
              <button type="submit" class="btn primary">Send</button>
            </form>

            <h4 class="cyan" style="margin:14px 0 8px;font-size:12px">My Submitted Reports & Senior Review Status</h4>
            <div class="scroll-list" style="max-height:190px">
              ${myReports.length ? myReports.map((r) => `
                <div class="item-card">
                  <div class="item-head">
                    <div class="item-title">${window.FG.esc(r.title)}</div>
                    ${window.FG.badgeForStatus(r.status)}
                  </div>
                  <div class="small">${window.FG.esc(r.category)} • Zone ${window.FG.esc(r.zone)} • ${window.FG.fmtTime(r.timestamp)}</div>
                  ${r.reviewRemark ? `<div class="small green">Remark: ${window.FG.esc(r.reviewRemark)}</div>` : ''}
                </div>
              `).join('') : '<p class="small">No reports submitted by this officer yet.</p>'}
            </div>
          </div>
        </div>
      </div>

      <!-- PREVIOUS PATROL HISTORY -->
      <div class="panel">
        <div class="panel-head"><span>📜 Previous & Active Patrol History</span><span class="badge badge-green">${myPatrolHistory.length} Records</span></div>
        <div class="panel-body table-wrap">
          <table class="fg-table">
            <thead><tr><th>Patrol ID</th><th>Zone</th><th>Objective</th><th>GPS Source</th><th>Distance</th><th>Checkpoints</th><th>Start</th><th>End</th><th>Status</th></tr></thead>
            <tbody>
              ${myPatrolHistory.map((p) => `
                <tr>
                  <td><code>${window.FG.esc(p.id)}</code></td>
                  <td>Zone ${window.FG.esc(p.zone)}</td>
                  <td>${window.FG.esc(p.objective)}</td>
                  <td><span class="badge ${p.gpsSource === 'Live Browser GPS' ? 'badge-live' : 'badge-sim'}">${window.FG.esc(p.gpsSource)}</span></td>
                  <td>${p.distanceKm} km</td>
                  <td>${p.checkpointsCompleted}/${p.checkpointsTotal}</td>
                  <td class="small">${window.FG.fmtTime(p.startTime)}</td>
                  <td class="small">${window.FG.fmtTime(p.endTime)}</td>
                  <td>${window.FG.badgeForStatus(p.status)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Live elapsed timer if active patrol
    stopTimer();
    if (myActivePatrol) {
      timerInterval = setInterval(() => {
        const el = document.getElementById('patrolElapsedClock');
        if (el) el.textContent = formatElapsed(myActivePatrol.startTime);
      }, 1000);
    }

    // Bind Subordinate events
    document.getElementById('sfoPersonalLoginBtn')?.addEventListener('click', () => window.FGAuth.openAuthModal());

    root.querySelectorAll('[data-sfo-switch]').forEach((btn) => {
      btn.addEventListener('click', () => window.FGAuth.quickSwitchUser(btn.dataset.sfoSwitch));
    });

    document.getElementById('sfoCheckInBtn')?.addEventListener('click', () => markAttendance(activeOfficer.id, 'Present'));
    document.getElementById('sfoOffDutyBtn')?.addEventListener('click', () => markAttendance(activeOfficer.id, 'Off Duty'));

    document.getElementById('sfoEnableGpsBtn')?.addEventListener('click', () => requestBrowserGps(activeOfficer, myActivePatrol));
    document.getElementById('sfoSimWaypointBtn')?.addEventListener('click', () => logSimulatedWaypoint(activeOfficer, myActivePatrol));
    document.getElementById('sfoStartPatrolBtn')?.addEventListener('click', () => startPatrol(activeOfficer));
    document.getElementById('sfoCheckpointBtn')?.addEventListener('click', () => incrementCheckpoint(myActivePatrol));
    document.getElementById('sfoEndPatrolBtn')?.addEventListener('click', () => endPatrol(myActivePatrol));

    root.querySelectorAll('[data-task-status]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const [id, status] = btn.dataset.taskStatus.split(':');
        await window.FG.request('PATCH', `/api/tasks/${encodeURIComponent(id)}`, { status, actor: activeOfficer.name }, (st) => {
          const t = st.tasks.find((item) => item.id === id);
          if (t) t.status = status;
        });
        window.FG.toast(`Task marked ${status}.`);
      });
    });

    root.querySelectorAll('[data-preset-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = document.getElementById('sfoRepCategory');
        if (cat) cat.value = btn.dataset.presetCat;
        const sev = document.getElementById('sfoRepSeverity');
        if (sev && btn.dataset.presetCat === 'Fire & Smoke') sev.value = 'Critical';
        document.getElementById('sfoRepTitle')?.focus();
      });
    });

    document.getElementById('sfoMediaInput')?.addEventListener('change', handleMediaSelection);
    document.getElementById('sfoReportForm')?.addEventListener('submit', (e) => submitFieldReport(e, activeOfficer));
    document.getElementById('sfoQuickMsgForm')?.addEventListener('submit', (e) => sendQuickSeniorMsg(e, activeOfficer));
    document.getElementById('sfoSosBtn')?.addEventListener('click', () => openSosModal(activeOfficer));
  }

  async function markAttendance(userId, status) {
    await window.FG.request('POST', '/api/attendance', { userId, status }, (st) => {
      const u = st.users.find((x) => x.id === userId);
      if (u) { u.attendance = status; u.checkInTime = new Date().toISOString(); }
    });
    window.FG.toast(`Attendance updated: ${status}`);
  }

  function requestBrowserGps(officer, activePatrol) {
    if (!navigator.geolocation) {
      window.FG.toast('Geolocation is not supported in this browser. Use Simulated Waypoint for demo.', 'warn');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        gpsConsentGranted = true;
        latestGps = { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy, live: true };
        await pushGpsPoint(officer, activePatrol, latestGps.lat, latestGps.lng, 'Live Browser GPS');
        window.FG.toast(`Live GPS acquired (${latestGps.lat.toFixed(4)}, ${latestGps.lng.toFixed(4)})`);
        if (gpsWatchId === null) {
          gpsWatchId = navigator.geolocation.watchPosition(
            (p) => {
              latestGps = { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy, live: true };
            },
            () => {},
            { enableHighAccuracy: false, maximumAge: 15000 }
          );
        }
      },
      () => {
        gpsConsentGranted = false;
        window.FG.toast('Location permission declined or unavailable. GPS remains disabled.', 'warn');
        renderSubordinateDashboard();
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  async function logSimulatedWaypoint(officer, activePatrol) {
    const baseLat = latestGps?.lat || officer.lat || 11.58;
    const baseLng = latestGps?.lng || officer.lng || 76.56;
    const nextLat = Number((baseLat + (Math.random() - 0.45) * 0.006).toFixed(5));
    const nextLng = Number((baseLng + (Math.random() - 0.45) * 0.006).toFixed(5));
    latestGps = { lat: nextLat, lng: nextLng, live: false };
    await pushGpsPoint(officer, activePatrol, nextLat, nextLng, 'Simulated Demo Trail');
    window.FG.toast(`Simulated demo waypoint logged (${nextLat}, ${nextLng})`, 'warn');
  }

  async function pushGpsPoint(officer, activePatrol, lat, lng, gpsSource) {
    if (activePatrol) {
      await window.FG.request('PATCH', `/api/patrols/${encodeURIComponent(activePatrol.id)}`, { lat, lng, gpsSource, actor: officer.name }, (st) => {
        const p = st.patrols.find((x) => x.id === activePatrol.id);
        if (p) { p.route.push([lat, lng]); p.distanceKm = Number((p.distanceKm + 0.35).toFixed(2)); p.gpsSource = gpsSource; }
        const u = st.users.find((x) => x.id === officer.id);
        if (u) { u.lat = lat; u.lng = lng; }
      });
    } else {
      await window.FG.request('PATCH', `/api/users/${encodeURIComponent(officer.id)}`, {
        lat, lng, gpsMode: gpsSource === 'Live Browser GPS' ? 'live-gps' : 'simulated-demo', actor: officer.name
      }, (st) => {
        const u = st.users.find((x) => x.id === officer.id);
        if (u) { u.lat = lat; u.lng = lng; }
      });
    }
  }

  async function startPatrol(officer) {
    const zone = document.getElementById('sfoPatrolZone')?.value || officer.assignedZones?.[0] || 'A';
    const objective = document.getElementById('sfoPatrolObj')?.value.trim() || 'Routine beat patrol';
    const gpsSource = latestGps?.live ? 'Live Browser GPS' : 'Simulated Demo Trail';
    await window.FG.request('POST', '/api/patrols', {
      officerId: officer.id,
      officerName: officer.name,
      team: officer.team,
      zone,
      objective,
      status: 'Active',
      gpsSource,
      lat: latestGps?.lat,
      lng: latestGps?.lng,
      actor: officer.name
    }, (st) => {
      const z = st.zones.find((item) => item.id === zone) || st.zones[0];
      st.patrols.unshift({
        id: `PAT-${Date.now()}`,
        officerId: officer.id,
        officerName: officer.name,
        team: officer.team,
        zone,
        objective,
        status: 'Active',
        gpsSource,
        startTime: new Date().toISOString(),
        endTime: null,
        distanceKm: 0.4,
        checkpointsCompleted: 1,
        checkpointsTotal: 4,
        route: [[latestGps?.lat || z.center[0], latestGps?.lng || z.center[1]]]
      });
    });
    window.FG.toast(`Patrol started in Zone ${zone}!`);
  }

  async function incrementCheckpoint(patrol) {
    const next = Math.min(patrol.checkpointsTotal, patrol.checkpointsCompleted + 1);
    await window.FG.request('PATCH', `/api/patrols/${encodeURIComponent(patrol.id)}`, {
      checkpointsCompleted: next,
      actor: patrol.officerName
    }, (st) => {
      const p = st.patrols.find((x) => x.id === patrol.id);
      if (p) p.checkpointsCompleted = next;
    });
    window.FG.toast(`Checkpoint ${next}/${patrol.checkpointsTotal} logged.`);
  }

  async function endPatrol(patrol) {
    await window.FG.request('PATCH', `/api/patrols/${encodeURIComponent(patrol.id)}`, {
      status: 'Completed',
      actor: patrol.officerName
    }, (st) => {
      const p = st.patrols.find((x) => x.id === patrol.id);
      if (p) { p.status = 'Completed'; p.endTime = new Date().toISOString(); p.checkpointsCompleted = p.checkpointsTotal; }
    });
    window.FG.toast(`Patrol ${patrol.id} completed and archived to Patrol History.`);
  }

  function handleMediaSelection(e) {
    const files = Array.from(e.target.files || []).slice(0, 3);
    const preview = document.getElementById('sfoMediaPreview');
    pendingMedia = [];
    if (!files.length || !preview) {
      if (preview) preview.textContent = 'Selected photos or videos will preview here';
      return;
    }
    preview.innerHTML = '';
    files.forEach((file) => {
      const isVideo = file.type.startsWith('video/');
      const isImage = file.type.startsWith('image/');
      if (!isVideo && !isImage) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const dataUrl = ev.target.result;
        pendingMedia.push({ name: file.name, type: isVideo ? 'video' : 'image', dataUrl });
        if (isVideo) {
          const vid = document.createElement('video');
          vid.src = dataUrl;
          vid.controls = true;
          preview.appendChild(vid);
        } else {
          const img = document.createElement('img');
          img.src = dataUrl;
          img.alt = file.name;
          preview.appendChild(img);
        }
      };
      reader.readAsDataURL(file);
    });
  }

  async function submitFieldReport(e, officer) {
    e.preventDefault();
    const category = document.getElementById('sfoRepCategory').value;
    const zone = document.getElementById('sfoRepZone').value;
    const severity = document.getElementById('sfoRepSeverity').value;
    const title = document.getElementById('sfoRepTitle').value.trim();
    const description = document.getElementById('sfoRepDesc').value.trim();
    const escalate = document.getElementById('sfoEscalateEmergency').checked;
    const zoneObj = window.FG.state.zones.find((z) => z.id === zone) || window.FG.state.zones[0];

    const payload = {
      title,
      category,
      zone,
      severity,
      description,
      lat: latestGps?.lat || zoneObj.center[0],
      lng: latestGps?.lng || zoneObj.center[1],
      submittedBy: officer.id,
      submittedByName: officer.name,
      submittedRole: officer.role,
      media: pendingMedia
    };

    await window.FG.request('POST', '/api/reports', payload, (st) => {
      st.reports.unshift({
        id: `RPT-${Date.now()}`,
        ...payload,
        timestamp: new Date().toISOString(),
        status: 'Pending Review',
        reviewedBy: null,
        reviewRemark: '',
        reviewedAt: null
      });
    });

    if (category === 'Wildlife Sighting') {
      await window.FG.request('POST', '/api/wildlife', {
        recordType: 'sighting',
        species: title,
        zone,
        behavior: description,
        reportedBy: officer.name
      });
    }

    if (escalate) {
      await window.FG.request('POST', '/api/emergencies', {
        category: category === 'Fire & Smoke' ? 'Forest Fire' : category === 'Illegal Logging' ? 'Illegal Logging' : 'Wildlife Emergency',
        title,
        zone,
        lat: payload.lat,
        lng: payload.lng,
        severity: severity === 'Low' ? 'Moderate' : severity,
        reportedBy: `${officer.name} (${officer.badgeId})`,
        note: description
      });
    }

    pendingMedia = [];
    window.FG.toast('Field report submitted to Senior Forest Officer!');
  }

  async function sendQuickSeniorMsg(e, officer) {
    e.preventDefault();
    const input = document.getElementById('sfoQuickMsgInput');
    const text = input?.value.trim();
    if (!text) return;
    await window.FG.request('POST', '/api/messages', {
      channel: 'patrol-ops',
      senderId: officer.id,
      senderName: officer.name,
      senderRole: officer.role,
      type: 'Field Update',
      text
    }, (st) => {
      st.messages.unshift({
        id: `MSG-${Date.now()}`,
        channel: 'patrol-ops',
        senderId: officer.id,
        senderName: officer.name,
        senderRole: officer.role,
        type: 'Field Update',
        text,
        timestamp: new Date().toISOString()
      });
    });
    if (input) input.value = '';
    window.FG.toast('Message sent to HQ & Senior Forest Officers.');
  }

  function openSosModal(officerArg) {
    const officer = officerArg || window.FG.currentUser || window.FG.state.users[0];
    const state = window.FG.state;
    const zones = state.zones;
    window.FG.openModal(
      '🆘 TRIGGER FIELD EMERGENCY SOS',
      `
      <div class="item-card" style="border-color:rgba(255,87,87,.7);background:rgba(120,16,16,.28)">
        <b class="danger-text">CRITICAL DISTRESS SIGNAL</b>
        <p class="small">Sending SOS immediately notifies Senior Forest Officers, Central HQ, and places a high-priority SOS beacon on the Live Forest Map.</p>
      </div>
      <form id="sosTriggerForm">
        <label>SOS Emergency Type</label>
        <select id="sosCategory">
          <option>Missing Patrol Officer</option>
          <option>Forest Fire</option>
          <option>Poaching</option>
          <option>Wildlife Emergency</option>
          <option>Illegal Logging</option>
          <option>Unauthorized Forest Entry</option>
          <option>Natural Disasters</option>
        </select>
        <label>Current Zone</label>
        <select id="sosZone">
          ${zones.map((z) => `<option value="${z.id}" ${(officer.assignedZones || []).includes(z.id) ? 'selected' : ''}>${window.FG.esc(z.name)}</option>`).join('')}
        </select>
        <label>Immediate Situation Note</label>
        <textarea id="sosNote" required>Officer distress SOS — requesting immediate backup and extraction/support.</textarea>
        <button type="submit" class="sos-header-btn" style="width:100%;padding:13px;margin-top:14px;border-radius:10px">CONFIRM & BROADCAST SOS NOW</button>
      </form>
      `
    );

    document.getElementById('sosTriggerForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const zone = document.getElementById('sosZone').value;
      const zObj = zones.find((z) => z.id === zone) || zones[0];
      const payload = {
        category: document.getElementById('sosCategory').value,
        title: `SOS DISTRESS: ${officer.name} (${officer.badgeId})`,
        zone,
        lat: latestGps?.lat || officer.lat || zObj.center[0],
        lng: latestGps?.lng || officer.lng || zObj.center[1],
        severity: 'Critical',
        isSOS: true,
        reportedBy: `${officer.name} (${officer.badgeId})`,
        note: document.getElementById('sosNote').value.trim()
      };
      await window.FG.request('POST', '/api/emergencies', payload, (st) => {
        st.emergencies.unshift({
          id: `EMG-SOS-${Date.now()}`,
          ...payload,
          status: 'Reported',
          assignedOfficers: [],
          createdAt: new Date().toISOString(),
          timeline: [{ time: new Date().toISOString(), actor: payload.reportedBy, action: 'SOS Triggered', note: payload.note }],
          closureReport: null
        });
      });
      window.FG.closeModal();
      window.FG.toast('🆘 SOS EMERGENCY BROADCAST SENT!', 'danger');
    });
  }

  window.FGSubordinateDashboard = { render: renderSubordinateDashboard, openSosModal };
  window.FG.subscribe(() => renderSubordinateDashboard());
})();
