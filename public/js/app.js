/**
 * Master Application Controller: View Routing, Role/Site Sync, Modals, and Map Deep-Linking.
 */
(function () {
  const VIEW_MODULES = {
    'portal-overview': () => renderPortalEnhancements(),
    'officer-dashboard': () => window.FGOfficerDashboard?.render(),
    'subordinate-dashboard': () => window.FGSubordinateDashboard?.render(),
    'ai-surveillance': () => window.FGAISurveillance?.render(),
    'live-map': () => {
      window.FGLiveMap?.render();
      window.FGLiveMap?.invalidate();
    },
    'wildlife-protection': () => window.FGWildlifeModule?.render(),
    'emergency-system': () => window.FGEmergencySystem?.render(),
    'analytics': () => window.FGAnalytics?.render(),
    'comms': () => window.FGComms?.render(),
    'admin-portal': () => window.FGAdminPortal?.render()
  };

  function switchView(viewId) {
    if (!VIEW_MODULES[viewId]) viewId = 'portal-overview';
    window.FG.activeView = viewId;

    document.body.classList.remove('show-all-sections');
    document.getElementById('toggleAllSectionsBtn')?.classList.remove('active');

    document.querySelectorAll('.view-section').forEach((sec) => {
      sec.classList.toggle('active', sec.id === viewId);
    });
    document.querySelectorAll('.mod-tab[data-view]').forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.view === viewId);
    });

    VIEW_MODULES[viewId]?.();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function focusMapOn(lat, lng, label) {
    switchView('live-map');
    setTimeout(() => {
      window.FGLiveMap?.focusOn(lat, lng, label);
    }, 80);
  }

  function renderPortalEnhancements() {
    const state = window.FG.state;
    if (!state) return;
    const cfg = state.siteConfig;

    // Apply Theme Preset
    document.body.classList.remove('theme-cyan', 'theme-amber');
    if (cfg?.themePreset === 'cyan') document.body.classList.add('theme-cyan');
    if (cfg?.themePreset === 'amber') document.body.classList.add('theme-amber');

    // Sync editable branding/hero copy from Website Builder
    const brandTitleEl = document.getElementById('brandTitleHeading');
    if (brandTitleEl && cfg?.brandTitle) {
      const parts = cfg.brandTitle.split(' ');
      const last = parts.length > 1 ? parts.pop() : '';
      brandTitleEl.innerHTML = `${window.FG.esc(parts.join(' '))} <span>${window.FG.esc(last)}</span>`;
    }
    const taglineEl = document.getElementById('brandTagline');
    if (taglineEl && cfg?.tagline) taglineEl.textContent = cfg.tagline;

    const heroTitleEl = document.getElementById('heroTitleHeading');
    if (heroTitleEl && cfg?.heroTitle) heroTitleEl.textContent = cfg.heroTitle;

    const heroSubEl = document.getElementById('heroSubText');
    if (heroSubEl && cfg?.heroSubtitle) heroSubEl.textContent = cfg.heroSubtitle;

    const bannerEl = document.getElementById('publicSiteBannerText');
    if (bannerEl && cfg?.publicBanner) bannerEl.textContent = cfg.publicBanner;

    // Update module visibility tabs from Admin config
    const mods = cfg?.modulesEnabled || {};
    const tabMap = {
      'officer-dashboard': mods.officerDashboard,
      'subordinate-dashboard': mods.subordinateDashboard,
      'ai-surveillance': mods.aiSurveillance,
      'live-map': mods.liveMap,
      'wildlife-protection': mods.wildlifeModule,
      'emergency-system': mods.emergencySystem,
      'analytics': mods.analyticsModule,
      'comms': mods.commsModule
    };
    Object.entries(tabMap).forEach(([vid, enabled]) => {
      const btn = document.querySelector(`.mod-tab[data-view="${vid}"]`);
      if (btn) btn.style.display = enabled === false ? 'none' : '';
    });

    // Render custom published pages inside Portal Overview
    const customContainer = document.getElementById('publishedCustomPages');
    if (customContainer) {
      const pages = cfg?.customPages || [];
      customContainer.innerHTML = pages.length
        ? `
          <div class="panel" style="margin-top:18px">
            <div class="panel-head"><span>📰 Department Bulletins & Published Website Pages</span><span class="badge badge-green">${pages.length} Published</span></div>
            <div class="panel-body grid two-col">
              ${pages.map((p) => `
                <div class="item-card">
                  <div class="item-head">
                    <div class="item-title">${window.FG.esc(p.title)}</div>
                    <span class="badge badge-cyan">${window.FG.esc(p.audience)}</span>
                  </div>
                  <p class="small">${window.FG.esc(p.summary)}</p>
                  <div class="small" style="margin-top:4px">Updated ${window.FG.fmtTime(p.updatedAt)}</div>
                </div>
              `).join('')}
            </div>
          </div>
        `
        : '';
    }

    // Update Zone Status list dynamically if zones added
    const zoneList = document.getElementById('zoneStatus');
    if (zoneList) {
      zoneList.innerHTML = state.zones.map((z) => `
        <div class="zone-row">
          <strong>Zone ${window.FG.esc(z.id)}</strong>
          <i class="dot" style="background:${z.status === 'Restricted Core' ? 'var(--warning)' : 'var(--green)'}"></i>
          <div class="progress"><span style="width:${z.coverage}%"></span></div>
        </div>
      `).join('');
    }
    const zoneCountBadge = document.getElementById('zoneCountTag');
    if (zoneCountBadge) zoneCountBadge.textContent = `${state.zones.length} ZONES`;
  }

  function updateGlobalBadges() {
    const state = window.FG.state;
    const user = window.FG.currentUser;
    if (!state) return;

    const liveEl = document.getElementById('topLiveBadge');
    if (liveEl) {
      if (window.FG.apiOnline) {
        liveEl.innerHTML = '<i></i> SERVER SYNCED';
        liveEl.title = 'Connected to Node.js backend API';
      } else if (window.__FG_STATIC_MODE__) {
        liveEl.innerHTML = '<i></i> PUBLIC STATIC DEMO';
        liveEl.title = 'GitHub Pages static hosting — changes persist locally in this browser';
      } else {
        liveEl.innerHTML = '<i></i> LOCAL DEMO';
        liveEl.title = 'Browser-local demo storage';
      }
    }

    const roleName = document.getElementById('activeUserName');
    const roleTag = document.getElementById('activeUserRole');
    if (roleName) roleName.textContent = user?.name || 'Guest';
    if (roleTag) roleTag.textContent = user?.role || 'Viewer';

    const pendingReports = state.reports.filter((r) => r.status === 'Pending Review').length;
    const activeEmergencies = state.emergencies.filter((e) => e.status !== 'Closed').length;

    const repBadge = document.getElementById('tabBadgeReports');
    if (repBadge) {
      repBadge.textContent = pendingReports;
      repBadge.style.display = pendingReports ? 'inline-block' : 'none';
    }

    const emgBadge = document.getElementById('tabBadgeEmergencies');
    if (emgBadge) {
      emgBadge.textContent = activeEmergencies;
      emgBadge.style.display = activeEmergencies ? 'inline-block' : 'none';
    }

    // Top priority emergency banner
    const critical = state.emergencies.find((e) => e.status !== 'Closed' && (e.isSOS || e.severity === 'Critical'));
    const banner = document.getElementById('priorityEmergencyBanner');
    const bannerText = document.getElementById('priorityEmergencyText');
    if (banner && bannerText) {
      if (critical) {
        banner.classList.add('show');
        bannerText.innerHTML = `<b>${critical.isSOS ? '🆘 ACTIVE SOS DISTRESS' : '🚨 CRITICAL EMERGENCY'}:</b> ${window.FG.esc(critical.title)} (Zone ${window.FG.esc(critical.zone)} — ${window.FG.esc(critical.status)})`;
      } else {
        banner.classList.remove('show');
      }
    }
  }

  async function boot() {
    await window.FG.init();

    // Module tabs
    document.querySelectorAll('.mod-tab[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    // All-sections view toggle
    const allBtn = document.getElementById('toggleAllSectionsBtn');
    allBtn?.addEventListener('click', () => {
      const next = !document.body.classList.contains('show-all-sections');
      document.body.classList.toggle('show-all-sections', next);
      allBtn.classList.toggle('active', next);
      if (next) {
        Object.values(VIEW_MODULES).forEach((fn) => fn());
      } else {
        switchView(window.FG.activeView);
      }
    });

    // Original topbar anchor links smoothly switch to overview & scroll to anchor
    document.querySelectorAll('nav.portal-links a[href^="#"]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = link.getAttribute('href').slice(1);
        switchView('portal-overview');
        setTimeout(() => {
          document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
        }, 60);
      });
    });

    // Login / Role switcher & SOS header triggers
    document.getElementById('activeRoleBtn')?.addEventListener('click', () => window.FGAuth.openAuthModal());
    document.getElementById('headerSosBtn')?.addEventListener('click', () => window.FGSubordinateDashboard.openSosModal());
    document.getElementById('bannerViewEmergencyBtn')?.addEventListener('click', () => switchView('emergency-system'));

    // Modal close handlers
    document.getElementById('fgModalClose')?.addEventListener('click', () => window.FG.closeModal());
    document.getElementById('fgModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'fgModal') window.FG.closeModal();
    });

    window.FG.subscribe(() => {
      renderPortalEnhancements();
      updateGlobalBadges();
    });

    renderPortalEnhancements();
    updateGlobalBadges();

    window.addEventListener('offline', () => {
      window.FG.toast('You appear to be offline. Local modules and cached data remain available.', 'warn');
    });
    window.addEventListener('online', () => {
      window.FG.toast('Internet connection restored.');
    });
  }

  window.FGApp = { switchView, focusMapOn };
  window.addEventListener('DOMContentLoaded', boot);
})();
