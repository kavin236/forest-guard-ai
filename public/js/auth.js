/**
 * Authentication & Role Session Switcher for ForestGuard AI.
 */
(function () {
  async function loginWithCredentials(badgeOrId, pin) {
    if (window.FG.apiOnline) {
      const res = await window.FG.request('POST', '/api/auth/login', { badgeOrId, pin });
      window.FG.setCurrentUser(res.user);
      return res.user;
    }
    throw new Error('Server-verified credential login requires a connected backend server. Use the 1-Click Role Preview in static mode.');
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
    const apiOnline = Boolean(window.FG.apiOnline);
    const cards = users
      .map(
        (u) => `
      <div class="item-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:nowrap">
        <div style="min-width:0">
          <div class="item-title">${window.FG.esc(u.name)} <span class="badge badge-cyan">${window.FG.esc(u.badgeId)}</span></div>
          <div class="small">${window.FG.esc(u.role)} • Zones: ${window.FG.esc((u.assignedZones || []).join(', '))}</div>
        </div>
        <button class="btn sm primary" style="flex-shrink:0" data-quick-login="${window.FG.esc(u.id)}">${apiOnline ? 'Sign In' : 'Preview Role'}</button>
      </div>`
      )
      .join('');

    const leftColumn = apiOnline
      ? `
        <div>
          <h4 class="green" style="margin-bottom:8px">Personal Credential Login</h4>
          <form id="modalLoginForm">
            <label>Badge ID or Name</label>
            <input id="loginBadge" placeholder="e.g., SFO-201, FO-101, ADM-001" required>
            <label>Security PIN</label>
            <input id="loginPin" type="password" placeholder="Enter your assigned PIN" required>
            <button type="submit" class="btn primary" style="margin-top:12px;width:100%">Authenticate Session</button>
          </form>
          <div class="panel" style="margin-top:14px;padding:12px">
            <div class="small"><b class="cyan">Backend Session Active:</b> Credentials are verified on the Node.js server.</div>
          </div>
        </div>`
      : `
        <div>
          <h4 class="cyan" style="margin-bottom:8px">Static GitHub Pages Mode</h4>
          <div class="panel" style="padding:14px">
            <p class="small" style="margin:0 0 8px 0">
              <b>Server Authentication Unavailable:</b> GitHub Pages hosts static frontend files only, so server-side PIN verification and multi-device accounts cannot run here.
            </p>
            <p class="small" style="margin:0">
              Use the <b>1-Click Role Preview</b> on the right to explore Officer, Subordinate, Patrol, and Admin views locally in your browser (stored in <code>localStorage</code>).
            </p>
          </div>
        </div>`;

    window.FG.openModal(
      apiOnline ? 'Officer & Administrator Login' : 'Role Preview (Static Demo Mode)',
      `
      <div class="two-col grid">
        ${leftColumn}
        <div>
          <h4 class="cyan" style="margin-bottom:8px">${apiOnline ? '1-Click Role Switcher (Demo)' : '1-Click Role Preview (Browser Local)'}</h4>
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
