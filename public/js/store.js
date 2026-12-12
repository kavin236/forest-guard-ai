/**
 * Unified Frontend Reactive Store & UI Helper Utilities.
 * Connects to /api/* when running on Node.js server, with seamless localStorage
 * fallback if opened directly without a backend server.
 */
(function (global) {
  const STORAGE_KEY = 'forestguard_ai_v2_state';
  const USER_KEY = 'forestguard_ai_v2_user';

  const FALLBACK_SEED = {
    meta: { version: '2.0.0', reserveName: 'Nilgiri-Western Ghats Demo Forest Reserve (25 km²)', lastUpdated: new Date().toISOString() },
    zones: [
      { id: 'A', name: 'Zone A — North Ridge Sector', areaKm2: 5, stationCount: 10, baseCamp: { name: 'Base Camp A', lat: 11.612, lng: 76.532 }, center: [11.612, 76.532], coverage: 85, canopyHealth: 91, status: 'Normal', restricted: false, assignedOfficerId: 'sub-01', polygon: [[11.632, 76.505], [11.635, 76.558], [11.594, 76.560], [11.592, 76.508]] },
      { id: 'B', name: 'Zone B — Highland Timber Sector', areaKm2: 5, stationCount: 10, baseCamp: { name: 'Base Camp B', lat: 11.614, lng: 76.588 }, center: [11.614, 76.588], coverage: 72, canopyHealth: 86, status: 'Watch', restricted: false, assignedOfficerId: 'sub-01', polygon: [[11.635, 76.560], [11.632, 76.615], [11.594, 76.612], [11.594, 76.560]] },
      { id: 'C', name: 'Zone C — River Sanctuary Core', areaKm2: 5, stationCount: 10, baseCamp: { name: 'Base Camp C', lat: 11.576, lng: 76.592 }, center: [11.576, 76.592], coverage: 91, canopyHealth: 95, status: 'Restricted Core', restricted: true, assignedOfficerId: 'sub-02', polygon: [[11.594, 76.560], [11.594, 76.616], [11.554, 76.618], [11.556, 76.562]] },
      { id: 'D', name: 'Zone D — Southern Buffer Sector', areaKm2: 5, stationCount: 10, baseCamp: { name: 'Base Camp D', lat: 11.546, lng: 76.558 }, center: [11.546, 76.558], coverage: 78, canopyHealth: 88, status: 'Normal', restricted: false, assignedOfficerId: 'sub-03', polygon: [[11.556, 76.528], [11.554, 76.596], [11.522, 76.592], [11.524, 76.525]] },
      { id: 'E', name: 'Zone E — West Grassland Corridor', areaKm2: 5, stationCount: 10, baseCamp: { name: 'Base Camp E', lat: 11.574, lng: 76.526 }, center: [11.574, 76.526], coverage: 88, canopyHealth: 90, status: 'Normal', restricted: false, assignedOfficerId: 'sub-03', polygon: [[11.592, 76.504], [11.594, 76.560], [11.556, 76.562], [11.556, 76.504]] }
    ],
    restrictedAreas: [
      { id: 'RES-C1', name: 'Core Elephant & Tiger Breeding Sanctuary', zone: 'C', reason: 'Strict No-Entry Ecological Core', polygon: [[11.588, 76.572], [11.588, 76.602], [11.564, 76.602], [11.564, 76.572]] }
    ],
    hq: { name: 'Central HQ', lat: 11.58, lng: 76.56 },
    stations: [],
    users: [
      { id: 'admin-01', badgeId: 'ADM-001', name: 'Dr. Kavitha Sundaram', role: 'Administrator', title: 'Forest Department Administrator', assignedZones: ['A', 'B', 'C', 'D', 'E'], team: 'Central Command HQ', phone: 'HQ-EXT-100', active: true, attendance: 'Present', lat: 11.58, lng: 76.56, gpsMode: 'hq-fixed', performanceScore: 98 },
      { id: 'officer-01', badgeId: 'FO-101', name: 'RFO Vikram Rathore', role: 'Forest Officer', title: 'Senior Range Forest Officer', assignedZones: ['A', 'B', 'C'], team: 'North & Core Command', phone: 'RFO-EXT-201', active: true, attendance: 'Present', lat: 11.582, lng: 76.563, gpsMode: 'simulated-demo', performanceScore: 95 },
      { id: 'sub-01', badgeId: 'SFO-201', name: 'Arjun Verma', role: 'Subordinate Forest Officer', title: 'Beat Forest Guard', assignedZones: ['A', 'B'], team: 'Patrol Team Alpha', phone: 'FIELD-301', active: true, attendance: 'On Patrol', lat: 11.610, lng: 76.544, gpsMode: 'simulated-demo', performanceScore: 92 },
      { id: 'sub-02', badgeId: 'SFO-202', name: 'Meera Krishnan', role: 'Subordinate Forest Officer', title: 'Wildlife Beat Officer', assignedZones: ['C'], team: 'Patrol Team Bravo', phone: 'FIELD-302', active: true, attendance: 'On Patrol', lat: 11.577, lng: 76.590, gpsMode: 'simulated-demo', performanceScore: 96 },
      { id: 'sub-03', badgeId: 'SFO-203', name: 'Karthik Raja', role: 'Subordinate Forest Officer', title: 'Rapid Patrol Officer', assignedZones: ['D', 'E'], team: 'Patrol Team Charlie', phone: 'FIELD-303', active: true, attendance: 'Standby', lat: 11.547, lng: 76.557, gpsMode: 'simulated-demo', performanceScore: 89 }
    ],
    patrols: [],
    tasks: [],
    reports: [],
    emergencies: [],
    wildlife: { sightings: [], endangeredSpecies: [], incidents: [] },
    surveillanceLogs: [],
    messages: [],
    analyticsBaseline: {
      note: 'Illustrative 12-month historical baseline dataset.',
      months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      monthlyFires: [2, 4, 7, 9, 6, 1, 0, 1, 2, 3, 2, 1],
      forestAreaLossHa: [1.4, 2.1, 3.8, 4.2, 2.5, 0.8, 0.4, 0.6, 1.1, 1.3, 0.9, 0.5],
      wildlifeActivityIndex: [68, 72, 75, 70, 66, 82, 88, 91, 86, 84, 79, 77],
      illegalLoggingReports: [5, 4, 6, 8, 5, 3, 2, 3, 4, 5, 4, 3],
      avgResponseMinutes: [24, 22, 19, 18, 17, 15, 14, 14, 13, 12, 12, 11]
    },
    siteConfig: {
      brandTitle: 'FORESTGUARD AI',
      tagline: 'PROTECT • PRESERVE • THRIVE',
      heroTitle: 'FOREST INTELLIGENCE CONTROL CENTRE',
      heroSubtitle: 'An integrated forest protection network combining environmental monitoring, early-warning intelligence, biodiversity observation, resilient communication and community-centred conservation.',
      publicBanner: 'Prototype & Field Command Suite — clearly separates live tools from simulated demonstrations.',
      themePreset: 'emerald',
      customAiEndpoint: '',
      enableLiveWeather: false,
      modulesEnabled: {
        officerDashboard: true, subordinateDashboard: true, aiSurveillance: true,
        liveMap: true, wildlifeModule: true, emergencySystem: true, analyticsModule: true, commsModule: true
      },
      customPages: []
    },
    auditLog: []
  };

  const listeners = new Set();

  const FG = {
    state: null,
    currentUser: null,
    apiOnline: false,
    activeView: 'overview',

    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },

    notify() {
      listeners.forEach((fn) => {
        try { fn(this.state, this.currentUser); } catch (e) { console.error(e); }
      });
    },

    async init() {
      try {
        const savedUser = localStorage.getItem(USER_KEY);
        if (savedUser) this.currentUser = JSON.parse(savedUser);
      } catch { /* ignore */ }

      const staticMode = Boolean(global.__FG_STATIC_MODE__);
      if (!staticMode && location.protocol.startsWith('http')) {
        try {
          const resp = await fetch('/api/state', { cache: 'no-store' });
          if (resp.ok) {
            this.state = await resp.json();
            this.apiOnline = true;
            this.saveLocalCache();
          }
        } catch {
          this.apiOnline = false;
        }
      }

      if (!this.state) {
        try {
          const cached = localStorage.getItem(STORAGE_KEY);
          if (cached) this.state = JSON.parse(cached);
        } catch {
          this.state = null;
        }
      }

      if (!this.state && location.protocol.startsWith('http')) {
        try {
          const seedResp = await fetch('./data/forestguard-seed.json', { cache: 'no-store' });
          if (seedResp.ok) {
            this.state = await seedResp.json();
            this.saveLocalCache();
          }
        } catch {
          /* fall back to built-in minimal seed */
        }
      }

      if (!this.state) {
        this.state = structuredClone(FALLBACK_SEED);
      }

      if (!this.currentUser || !this.state.users.some((u) => u.id === this.currentUser.id)) {
        this.currentUser = this.state.users.find((u) => u.role === 'Forest Officer') || this.state.users[0];
        this.persistUser();
      }
      this.notify();
      return this.state;
    },

    saveLocalCache() {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state)); } catch { /* quota */ }
    },

    persistUser() {
      try {
        if (this.currentUser) localStorage.setItem(USER_KEY, JSON.stringify(this.currentUser));
        else localStorage.removeItem(USER_KEY);
      } catch { /* ignore */ }
    },

    setCurrentUser(user) {
      this.currentUser = user;
      this.persistUser();
      this.notify();
    },

    async request(method, path, body, localUpdater) {
      if (this.apiOnline) {
        try {
          const resp = await fetch(path, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: body ? JSON.stringify(body) : undefined
          });
          const data = await resp.json();
          if (!resp.ok) throw new Error(data.error || `Request failed (${resp.status})`);
          if (data.state) {
            this.state = data.state;
            this.saveLocalCache();
          }
          if (this.currentUser && this.state?.users) {
            const refreshed = this.state.users.find((u) => u.id === this.currentUser.id);
            if (refreshed) this.currentUser = refreshed;
          }
          this.notify();
          return data;
        } catch (err) {
          if (err.message && !err.message.includes('Failed to fetch')) {
            throw err;
          }
          this.apiOnline = false;
        }
      }

      // Offline / file:// fallback mutation
      const result = localUpdater ? localUpdater(this.state) : {};
      this.saveLocalCache();
      this.notify();
      return { ok: true, ...result, state: this.state };
    },

    esc(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    },

    fmtTime(iso) {
      if (!iso) return '—';
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return String(iso);
      return d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    },

    badgeForSeverity(sev) {
      const s = String(sev || '').toLowerCase();
      if (s === 'critical' || s === 'high') return `<span class="badge badge-danger">${this.esc(sev)}</span>`;
      if (s === 'moderate' || s === 'medium') return `<span class="badge badge-warn">${this.esc(sev)}</span>`;
      return `<span class="badge badge-green">${this.esc(sev || 'Low')}</span>`;
    },

    badgeForStatus(st) {
      const s = String(st || '').toLowerCase();
      if (['approved', 'completed', 'closed', 'contained', 'present', 'online', 'mitigated', 'published'].includes(s)) {
        return `<span class="badge badge-green">${this.esc(st)}</span>`;
      }
      if (['rejected', 'critical', 'sos', 'suspended'].includes(s)) {
        return `<span class="badge badge-danger">${this.esc(st)}</span>`;
      }
      if (['pending review', 'pending', 'dispatched', 'reported', 'watch', 'rescue dispatched', 'open / dispatched'].includes(s)) {
        return `<span class="badge badge-warn">${this.esc(st)}</span>`;
      }
      return `<span class="badge badge-cyan">${this.esc(st)}</span>`;
    },

    toast(message, kind = 'info') {
      const stack = document.getElementById('toastStack');
      if (!stack) return;
      const el = document.createElement('div');
      el.className = `toast ${kind === 'danger' ? 'danger' : kind === 'warn' ? 'warn' : ''}`;
      el.textContent = message;
      stack.prepend(el);
      setTimeout(() => el.remove(), 4200);
    },

    openModal(title, htmlContent) {
      const backdrop = document.getElementById('fgModal');
      const titleEl = document.getElementById('fgModalTitle');
      const bodyEl = document.getElementById('fgModalBody');
      if (!backdrop || !titleEl || !bodyEl) return;
      titleEl.textContent = title;
      bodyEl.innerHTML = htmlContent;
      backdrop.classList.add('open');
    },

    closeModal() {
      const backdrop = document.getElementById('fgModal');
      if (backdrop) backdrop.classList.remove('open');
    }
  };

  global.FG = FG;
})(window);
