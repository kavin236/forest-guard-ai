/**
 * 9. ADMINISTRATOR & WEBSITE BUILDER PORTAL
 * System administration, officer/role account management, dynamic zone expansion,
 * live Website Builder / CMS (brand, hero copy, theme preset, module toggles, custom pages),
 * AI/Weather integration configuration, backup export/import, and audit log.
 */
(function () {
  function renderAdminPortal() {
    const root = document.getElementById('admin-portal');
    const state = window.FG.state;
    const cfg = state?.siteConfig;
    if (!root || !state || !cfg) return;

    root.innerHTML = `
      <div class="section-header-row">
        <div>
          <div class="section-title first">⚙️ ADMINISTRATOR CONSOLE & WEBSITE BUILDER</div>
          <p class="section-sub" style="margin-bottom:0">
            Manage Forest Department officers, expand forest monitoring zones, configure live integrations,
            and customize/build public website content, pages, and module visibility in real time.
          </p>
        </div>
        <div class="btn-row">
          <button class="btn cyan-btn" id="admExportBtn">⬇ Export System JSON</button>
          <button class="btn danger" id="admResetDbBtn">↻ Reset Demo Database</button>
        </div>
      </div>

      <div class="grid two-col" style="margin-bottom:16px">
        <!-- WEBSITE BUILDER / CUSTOMIZER -->
        <div class="panel">
          <div class="panel-head"><span>🌐 Website Builder & Public Portal Customizer</span><span class="badge badge-green">Live Sync</span></div>
          <div class="panel-body">
            <form id="admSiteBuilderForm">
              <div class="grid two-col">
                <div>
                  <label>Website Brand Title</label>
                  <input id="admBrandTitle" value="${window.FG.esc(cfg.brandTitle)}" required>
                </div>
                <div>
                  <label>Brand Tagline</label>
                  <input id="admTagline" value="${window.FG.esc(cfg.tagline)}" required>
                </div>
              </div>
              <label>Overview Hero Heading</label>
              <input id="admHeroTitle" value="${window.FG.esc(cfg.heroTitle)}" required>
              <label>Overview Hero Description</label>
              <textarea id="admHeroSubtitle">${window.FG.esc(cfg.heroSubtitle)}</textarea>
              <label>Public Transparency Notice Banner</label>
              <input id="admBanner" value="${window.FG.esc(cfg.publicBanner)}">

              <div class="grid two-col">
                <div>
                  <label>Theme Preset</label>
                  <select id="admThemePreset">
                    <option value="emerald" ${cfg.themePreset === 'emerald' ? 'selected' : ''}>Emerald Tactical (Original)</option>
                    <option value="cyan" ${cfg.themePreset === 'cyan' ? 'selected' : ''}>Cyan Recon</option>
                    <option value="amber" ${cfg.themePreset === 'amber' ? 'selected' : ''}>Amber Wildfire Alert</option>
                  </select>
                </div>
                <div>
                  <label>Custom Vision AI Endpoint URL (Optional)</label>
                  <input id="admAiEndpoint" value="${window.FG.esc(cfg.customAiEndpoint || '')}" placeholder="http://localhost:8000/predict">
                </div>
              </div>

              <label style="margin-top:12px">Visible Website Modules & Dashboards</label>
              <div class="btn-row" style="margin-top:4px">
                ${[
                  ['officerDashboard', 'Officer Dashboard'],
                  ['subordinateDashboard', 'Subordinate Dashboard'],
                  ['aiSurveillance', 'AI Surveillance'],
                  ['liveMap', 'Live Forest Map'],
                  ['wildlifeModule', 'Wildlife Protection'],
                  ['emergencySystem', 'Emergency Response'],
                  ['analyticsModule', 'Analytics'],
                  ['commsModule', 'Comms Hub']
                ].map(([k, lbl]) => `
                  <label class="filter-pill" style="margin:0">
                    <input type="checkbox" data-mod-toggle="${k}" ${cfg.modulesEnabled?.[k] !== false ? 'checked' : ''}> ${lbl}
                  </label>
                `).join('')}
              </div>

              <button type="submit" class="btn primary" style="margin-top:14px;width:100%">Publish Website Design & Settings</button>
            </form>
          </div>
        </div>

        <!-- CUSTOM PAGE / BULLETIN PUBLISHER -->
        <div class="panel">
          <div class="panel-head"><span>📰 Build & Publish Website Bulletins / Pages</span><span class="badge badge-cyan">${(cfg.customPages || []).length} Published</span></div>
          <div class="panel-body">
            <form id="admAddPageForm">
              <label>Page / Bulletin Title</label>
              <input id="admPageTitle" required placeholder="e.g., Dry Season Eco-Tourism & Patrol Rules">
              <label>Target Audience</label>
              <select id="admPageAudience">
                <option>Public & Field Staff</option>
                <option>Local Forest Communities</option>
                <option>Internal Department Only</option>
              </select>
              <label>Page Content Summary</label>
              <textarea id="admPageSummary" required placeholder="Write the published conservation guidance or portal section text..."></textarea>
              <button type="submit" class="btn primary" style="margin-top:12px;width:100%">+ Publish Page to Public Portal</button>
            </form>

            <div class="scroll-list" style="max-height:200px;margin-top:14px">
              ${(cfg.customPages || []).map((p) => `
                <div class="item-card">
                  <div class="item-head">
                    <div class="item-title">${window.FG.esc(p.title)}</div>
                    <button class="btn sm danger" data-del-page="${window.FG.esc(p.id)}">Remove</button>
                  </div>
                  <div class="small">Audience: ${window.FG.esc(p.audience)} • Updated: ${window.FG.fmtTime(p.updatedAt)}</div>
                  <p class="small">${window.FG.esc(p.summary)}</p>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>

      <!-- USER & ZONE MANAGEMENT -->
      <div class="grid two-col" style="margin-bottom:16px">
        <div class="panel">
          <div class="panel-head"><span>👥 Officer & Team Account Administration</span><span class="badge badge-green">${state.users.length} Accounts</span></div>
          <div class="panel-body">
            <form id="admAddUserForm" style="margin-bottom:14px">
              <div class="grid two-col">
                <div><label>Full Name</label><input id="admUserName" required placeholder="e.g., S. Priya"></div>
                <div><label>Badge ID</label><input id="admUserBadge" required placeholder="e.g., SFO-204"></div>
              </div>
              <div class="grid three-col" style="margin-top:0">
                <div>
                  <label>Role</label>
                  <select id="admUserRole">
                    <option>Subordinate Forest Officer</option>
                    <option>Forest Officer</option>
                    <option>Patrol Team</option>
                    <option>Administrator</option>
                  </select>
                </div>
                <div><label>Zone</label><select id="admUserZone">${state.zones.map((z) => `<option value="${z.id}">Zone ${z.id}</option>`).join('')}</select></div>
                <div><label>Login PIN</label><input id="admUserPin" value="ranger123" required></div>
              </div>
              <button type="submit" class="btn primary" style="margin-top:10px;width:100%">+ Create Officer / Team Account</button>
            </form>

            <div class="table-wrap" style="max-height:240px;overflow-y:auto">
              <table class="fg-table">
                <thead><tr><th>Name</th><th>Role</th><th>Zones</th><th>Status</th><th>Toggle</th></tr></thead>
                <tbody>
                  ${state.users.map((u) => `
                    <tr>
                      <td><b>${window.FG.esc(u.name)}</b><br><span class="small">${window.FG.esc(u.badgeId)}</span></td>
                      <td class="small">${window.FG.esc(u.role)}</td>
                      <td>${window.FG.esc((u.assignedZones || []).join(', '))}</td>
                      <td>${window.FG.badgeForStatus(u.active ? 'Present' : 'Suspended').replace('Present', 'Active')}</td>
                      <td><button class="btn sm ${u.active ? 'warning' : 'primary'}" data-toggle-user="${window.FG.esc(u.id)}">${u.active ? 'Suspend' : 'Activate'}</button></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- ZONE BUILDER & AUDIT LOG -->
        <div class="panel">
          <div class="panel-head"><span>🗺️ Forest Zone Builder & System Audit Log</span><span class="badge badge-cyan">${state.zones.length} Zones</span></div>
          <div class="panel-body">
            <form id="admAddZoneForm" style="margin-bottom:14px">
              <div class="grid three-col" style="margin-top:0">
                <div><label>Zone Code</label><input id="admZoneId" maxlength="3" required placeholder="F"></div>
                <div><label>Zone Name</label><input id="admZoneName" required placeholder="Zone F — East Buffer"></div>
                <div><label>Area (km²)</label><input id="admZoneArea" type="number" min="1" value="5"></div>
              </div>
              <button type="submit" class="btn cyan-btn" style="margin-top:10px;width:100%">+ Add Forest Zone to Map & Dashboards</button>
            </form>

            <b class="cyan" style="font-size:12px">Recent System Audit Log</b>
            <div class="scroll-list" style="max-height:230px;margin-top:8px">
              ${(state.auditLog || []).slice(0, 25).map((a) => `
                <div class="record">
                  <b class="green">${window.FG.esc(a.actor)}</b> — ${window.FG.esc(a.action)}
                  <div class="small">${window.FG.fmtTime(a.time)}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    // Bindings
    document.getElementById('admSiteBuilderForm')?.addEventListener('submit', saveSiteConfig);
    document.getElementById('admAddPageForm')?.addEventListener('submit', addCustomPage);
    document.getElementById('admAddUserForm')?.addEventListener('submit', createUserAccount);
    document.getElementById('admAddZoneForm')?.addEventListener('submit', createForestZone);
    document.getElementById('admExportBtn')?.addEventListener('click', exportBackup);
    document.getElementById('admResetDbBtn')?.addEventListener('click', resetDatabase);

    root.querySelectorAll('[data-del-page]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.delPage;
        await window.FG.request('PATCH', '/api/site-config', { deletePageId: id, actor: window.FG.currentUser?.name }, (st) => {
          st.siteConfig.customPages = st.siteConfig.customPages.filter((p) => p.id !== id);
        });
        window.FG.toast('Published page removed.');
      });
    });

    root.querySelectorAll('[data-toggle-user]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.toggleUser;
        const target = state.users.find((u) => u.id === id);
        if (!target) return;
        await window.FG.request('PATCH', `/api/users/${encodeURIComponent(id)}`, { active: !target.active, actor: window.FG.currentUser?.name }, (st) => {
          const u = st.users.find((x) => x.id === id);
          if (u) u.active = !u.active;
        });
        window.FG.toast(`Updated user ${target.name} status.`);
      });
    });
  }

  async function saveSiteConfig(e) {
    e.preventDefault();
    const modulesEnabled = {};
    document.querySelectorAll('[data-mod-toggle]').forEach((cb) => {
      modulesEnabled[cb.dataset.modToggle] = cb.checked;
    });
    const payload = {
      brandTitle: document.getElementById('admBrandTitle').value.trim(),
      tagline: document.getElementById('admTagline').value.trim(),
      heroTitle: document.getElementById('admHeroTitle').value.trim(),
      heroSubtitle: document.getElementById('admHeroSubtitle').value.trim(),
      publicBanner: document.getElementById('admBanner').value.trim(),
      themePreset: document.getElementById('admThemePreset').value,
      customAiEndpoint: document.getElementById('admAiEndpoint').value.trim(),
      modulesEnabled,
      actor: window.FG.currentUser?.name
    };
    await window.FG.request('PATCH', '/api/site-config', payload, (st) => {
      st.siteConfig = { ...st.siteConfig, ...payload };
    });
    window.FG.toast('Website Builder settings published live!');
  }

  async function addCustomPage(e) {
    e.preventDefault();
    const addPage = {
      title: document.getElementById('admPageTitle').value.trim(),
      audience: document.getElementById('admPageAudience').value,
      summary: document.getElementById('admPageSummary').value.trim()
    };
    await window.FG.request('PATCH', '/api/site-config', { addPage, actor: window.FG.currentUser?.name }, (st) => {
      st.siteConfig.customPages.unshift({
        id: `PAGE-${Date.now()}`,
        ...addPage,
        status: 'Published',
        updatedAt: new Date().toISOString()
      });
    });
    window.FG.toast('Custom page published to public portal!');
  }

  async function createUserAccount(e) {
    e.preventDefault();
    const payload = {
      name: document.getElementById('admUserName').value.trim(),
      badgeId: document.getElementById('admUserBadge').value.trim().toUpperCase(),
      role: document.getElementById('admUserRole').value,
      assignedZones: [document.getElementById('admUserZone').value],
      pin: document.getElementById('admUserPin').value.trim(),
      actor: window.FG.currentUser?.name
    };
    await window.FG.request('POST', '/api/users', payload, (st) => {
      st.users.push({
        id: `usr-${Date.now()}`,
        ...payload,
        title: payload.role,
        team: 'Field Operations',
        active: true,
        attendance: 'Standby',
        lat: 11.58,
        lng: 76.56,
        gpsMode: 'simulated-demo',
        performanceScore: 90
      });
    });
    window.FG.toast(`Created ${payload.role} account for ${payload.name}.`);
  }

  async function createForestZone(e) {
    e.preventDefault();
    const id = document.getElementById('admZoneId').value.trim().toUpperCase();
    const name = document.getElementById('admZoneName').value.trim();
    const areaKm2 = Number(document.getElementById('admZoneArea').value) || 5;
    const lat = Number((11.52 + Math.random() * 0.1).toFixed(4));
    const lng = Number((76.51 + Math.random() * 0.1).toFixed(4));
    await window.FG.request('POST', '/api/zones', { id, name, areaKm2, lat, lng, actor: window.FG.currentUser?.name }, (st) => {
      st.zones.push({
        id,
        name,
        areaKm2,
        stationCount: 5,
        baseCamp: { name: `Base Camp ${id}`, lat, lng },
        center: [lat, lng],
        coverage: 80,
        canopyHealth: 90,
        status: 'Normal',
        restricted: false,
        assignedOfficerId: 'sub-01',
        polygon: [[lat + 0.014, lng - 0.016], [lat + 0.014, lng + 0.016], [lat - 0.014, lng + 0.016], [lat - 0.014, lng - 0.016]]
      });
    });
    window.FG.toast(`Added Zone ${id} across Live Map and dashboards.`);
  }

  function exportBackup() {
    if (window.FG.apiOnline) {
      window.location.href = '/api/export';
      return;
    }
    const blob = new Blob([JSON.stringify(window.FG.state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'forestguard-backup.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function resetDatabase() {
    if (window.FG.apiOnline) {
      await window.FG.request('POST', '/api/reset', {});
    } else {
      localStorage.removeItem('forestguard_ai_v2_state');
      location.reload();
    }
    window.FG.toast('Database reset to clean initial baseline.');
  }

  window.FGAdminPortal = { render: renderAdminPortal };
  window.FG.subscribe(() => {
    if (window.FG.activeView === 'admin-portal' || document.body.classList.contains('show-all-sections')) {
      renderAdminPortal();
    }
  });
})();
