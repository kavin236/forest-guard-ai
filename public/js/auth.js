/**
 * Authentication & Role Session Switcher for ForestGuard AI.
 */
(function () {
  const ROLE_CREDENTIALS = [
    { badge: 'ADM-001', pin: 'admin123', role: 'Administrator', hint: 'Full System & Website Builder' },
    { badge: 'FO-101', pin: 'officer123', role: 'Forest Officer', hint: 'Senior Command & Report Review' },
    { badge: 'SFO-201', pin: 'ranger123', role: 'Subordinate Forest Officer', hint: 'Arjun Verma — Zone A & B' },
    { badge: 'SFO-202', pin: 'ranger123', role: 'Subordinate Forest Officer', hint: 'Meera Krishnan — Zone C' },
    { badge: 'SFO-203', pin: 'ranger123', role: 'Subordinate Forest Officer', hint: 'Karthik Raja — Zone D & E' },
    { badge: 'PT-301', pin: 'patrol123', role: 'Patrol Team', hint: 'Patrol Team Alpha Field Unit' }
  ];

  async function loginWithCredentials(badgeOrId, pin) {
    if (window.FG.apiOnline) {
      const res = await window.FG.request('POST', '/api/auth/login', { badgeOrId, pin });
      window.FG.setCurrentUser(res.user);
      return res.user;
    }
    const key = String(badgeOrId || '').trim().toLowerCase();
    const user = window.FG.state.users.find(
      (u) => u.badgeId.toLowerCase() === key || u.id.toLowerCase() === key || u.name.toLowerCase() === key
    );
    if (!user) throw new Error('Invalid badge ID or PIN.');
    window.FG.setCurrentUser(user);
    return user;
  }

  async function quickSwitchUser(userId) {
    if (window.FG.apiOnline) {
      const res = await window.FG.request('POST', '/api/auth/login', { quickUserId: userId });
      window.FG.setCurrentUser(res.user);
      return res.user;
    }
    const user = window.FG.state.users.find((u) => u.id === userId);
    if (!user) throw new Error('User not found.');
    window.FG.setCurrentUser(user);
    return user;
  }

  function openAuthModal() {
    const users = window.FG.state?.users || [];
    const cards = users
      .map(
        (u) => `
      <div class="item-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:nowrap">
        <div style="min-width:0">
          <div class="item-title">${window.FG.esc(u.name)} <span class="badge badge-cyan">${window.FG.esc(u.badgeId)}</span></div>
          <div class="small">${window.FG.esc(u.role)} • Zones: ${window.FG.esc((u.assignedZones || []).join(', '))}</div>
        </div>
        <button class="btn sm primary" style="flex-shrink:0" data-quick-login="${window.FG.esc(u.id)}">Sign In</button>
      </div>`
      )
      .join('');

    const credsList = ROLE_CREDENTIALS.map(
      (c) => `<li><b>${c.badge}</b> / PIN: <code>${c.pin}</code> — ${c.hint}</li>`
    ).join('');

    window.FG.openModal(
      'Officer & Administrator Login',
      `
      <div class="two-col grid">
        <div>
          <h4 class="green" style="margin-bottom:8px">Personal Credential Login</h4>
          <form id="modalLoginForm">
            <label>Badge ID or Name</label>
            <input id="loginBadge" placeholder="e.g., SFO-201, FO-101, ADM-001" required>
            <label>Security PIN</label>
            <input id="loginPin" type="password" placeholder="Enter PIN (e.g., ranger123)" required>
            <button type="submit" class="btn primary" style="margin-top:12px;width:100%">Authenticate Session</button>
          </form>
          <div class="panel" style="margin-top:14px;padding:12px">
            <div class="small"><b class="cyan">Demo Access Credentials:</b></div>
            <ul class="small" style="padding-left:16px;margin-top:6px">${credsList}</ul>
          </div>
        </div>
        <div>
          <h4 class="cyan" style="margin-bottom:8px">1-Click Role Switcher (Demo)</h4>
          <div class="scroll-list" style="max-height:340px">${cards}</div>
        </div>
      </div>`
    );

    const form = document.getElementById('modalLoginForm');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const user = await loginWithCredentials(
            document.getElementById('loginBadge').value,
            document.getElementById('loginPin').value
          );
          window.FG.closeModal();
          window.FG.toast(`Signed in as ${user.name} (${user.role})`);
          routeAfterLogin(user);
        } catch (err) {
          window.FG.toast(err.message, 'danger');
        }
      });
    }

    document.querySelectorAll('[data-quick-login]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const user = await quickSwitchUser(btn.dataset.quickLogin);
          window.FG.closeModal();
          window.FG.toast(`Switched active session to ${user.name} (${user.role})`);
          routeAfterLogin(user);
        } catch (err) {
          window.FG.toast(err.message, 'danger');
        }
      });
    });
  }

  function routeAfterLogin(user) {
    if (!window.FGApp) return;
    if (user.role === 'Subordinate Forest Officer' || user.role === 'Patrol Team') {
      window.FGApp.switchView('subordinate-dashboard');
    } else if (user.role === 'Forest Officer') {
      window.FGApp.switchView('officer-dashboard');
    } else if (user.role === 'Administrator') {
      window.FGApp.switchView('admin-portal');
    }
  }

  window.FGAuth = {
    loginWithCredentials,
    quickSwitchUser,
    openAuthModal
  };
})();
