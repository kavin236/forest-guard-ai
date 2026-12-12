/**
 * 8. INTERNAL COMMUNICATION SYSTEM
 * Connects Forest Department Administrator, Forest Officer, Subordinate Forest Officer, and Patrol Team.
 * Channels, emergency announcements, task assignments, duty & approval notifications, and team chat.
 */
(function () {
  let activeChannel = 'hq-command';

  const CHANNELS = [
    { id: 'hq-command', label: '🏢 #hq-command', desc: 'Administrator & Senior Forest Officer HQ coordination' },
    { id: 'patrol-ops', label: '🥾 #patrol-ops', desc: 'Patrol Team updates, duty & report approval alerts' },
    { id: 'emergency-broadcast', label: '🚨 #emergency-broadcast', desc: 'Priority emergency announcements & SOS alerts' },
    { id: 'wildlife-desk', label: '🐾 #wildlife-desk', desc: 'Wildlife sightings, rescues & conflict coordination' },
    { id: 'direct', label: '✉️ Direct Messages', desc: 'Targeted officer-to-officer instructions' }
  ];

  function renderComms() {
    const root = document.getElementById('comms');
    const state = window.FG.state;
    const user = window.FG.currentUser;
    if (!root || !state) return;

    const msgs = state.messages.filter((m) => m.channel === activeChannel);
    const chInfo = CHANNELS.find((c) => c.id === activeChannel) || CHANNELS[0];
    const notifications = state.messages.filter((m) =>
      ['Emergency Announcement', 'Task Assignment', 'Duty Notification', 'Report Approval'].includes(m.type)
    ).slice(0, 10);

    root.innerHTML = `
      <div class="section-header-row">
        <div>
          <div class="section-title first">💬 FOREST DEPARTMENT COMMUNICATION HUB</div>
          <p class="section-sub" style="margin-bottom:0">
            Internal messaging across Administrator, Forest Officers, Subordinate Officers, and Patrol Teams —
            including emergency broadcasts, task dispatch, duty notices, and report approval notifications.
          </p>
        </div>
        <div class="btn-row">
          <span class="badge badge-cyan">Posting as: ${window.FG.esc(user?.name || 'Officer')} (${window.FG.esc(user?.role || '')})</span>
        </div>
      </div>

      <div class="comms-layout">
        <!-- LEFT CHANNELS -->
        <div class="panel">
          <div class="panel-head"><span>📡 Channels</span></div>
          <div class="panel-body">
            <div class="channel-list">
              ${CHANNELS.map((c) => `
                <button class="channel-btn ${c.id === activeChannel ? 'active' : ''}" data-channel="${c.id}">
                  ${c.label}
                  <span class="small" style="display:block">${state.messages.filter((m) => m.channel === c.id).length} msgs</span>
                </button>
              `).join('')}
            </div>

            <div style="margin-top:16px">
              <b class="cyan" style="font-size:12px">🔔 System Notifications</b>
              <div class="scroll-list" style="max-height:240px;margin-top:8px">
                ${notifications.map((n) => `
                  <div class="item-card" style="padding:8px">
                    <span class="badge ${n.type === 'Emergency Announcement' ? 'badge-danger' : 'badge-green'}">${window.FG.esc(n.type)}</span>
                    <div class="small" style="margin-top:4px;color:#eafff4">${window.FG.esc(n.text)}</div>
                    <div class="small">${window.FG.fmtTime(n.timestamp)}</div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        </div>

        <!-- RIGHT ACTIVE THREAD + COMPOSER -->
        <div class="panel">
          <div class="panel-head">
            <span>${chInfo.label} <span class="small" style="font-weight:400">— ${chInfo.desc}</span></span>
            <button class="btn sm warning" id="commsQuickTaskBtn">+ Assign Task via Comms</button>
          </div>
          <div class="panel-body">
            <div class="chat-thread" id="commsThreadBox">
              ${msgs.length ? msgs.map((m) => `
                <div class="chat-msg ${m.type === 'Emergency Announcement' ? 'announcement' : ''}">
                  <div class="item-head" style="margin-bottom:4px">
                    <div>
                      <b class="green">${window.FG.esc(m.senderName)}</b>
                      <span class="badge badge-cyan">${window.FG.esc(m.senderRole)}</span>
                      <span class="badge ${m.type === 'Emergency Announcement' ? 'badge-danger' : 'badge-green'}">${window.FG.esc(m.type)}</span>
                    </div>
                    <span class="small">${window.FG.fmtTime(m.timestamp)}</span>
                  </div>
                  <div style="font-size:13px;line-height:1.55">${window.FG.esc(m.text)}</div>
                </div>
              `).join('') : '<p class="small">No messages in this channel yet. Start the thread below.</p>'}
            </div>

            <div class="btn-row" style="margin:10px 0">
              <span class="small">Quick Team Replies:</span>
              <button class="btn sm" data-quick-reply="Arrived at assigned checkpoint; perimeter secure.">✓ At Checkpoint</button>
              <button class="btn sm" data-quick-reply="Patrol sector all clear; continuing sweep.">🟢 All Clear</button>
              <button class="btn sm warning" data-quick-reply="Requesting senior officer guidance / backup at sector.">⚠️ Need Backup</button>
            </div>

            <form id="commsSendForm" class="grid two-col" style="gap:10px">
              <select id="commsMsgType">
                <option>Internal Message</option>
                <option>Emergency Announcement</option>
                <option>Duty Notification</option>
                <option>Team Communication</option>
              </select>
              <div class="btn-row">
                <input id="commsMsgInput" placeholder="Write message or announcement..." style="flex:1" required>
                <button type="submit" class="btn primary">Send</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-channel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeChannel = btn.dataset.channel;
        renderComms();
      });
    });

    root.querySelectorAll('[data-quick-reply]').forEach((btn) => {
      btn.addEventListener('click', () => postMessage(btn.dataset.quickReply, 'Team Communication'));
    });

    document.getElementById('commsSendForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = document.getElementById('commsMsgInput').value.trim();
      const type = document.getElementById('commsMsgType').value;
      if (!text) return;
      await postMessage(text, type);
    });

    document.getElementById('commsQuickTaskBtn')?.addEventListener('click', () => {
      window.FGOfficerDashboard?.render();
      document.getElementById('foSendInstructionBtn')?.click();
    });
  }

  async function postMessage(text, type) {
    const user = window.FG.currentUser;
    const payload = {
      channel: type === 'Emergency Announcement' ? 'emergency-broadcast' : activeChannel,
      senderId: user?.id || 'officer-01',
      senderName: user?.name || 'Officer',
      senderRole: user?.role || 'Forest Officer',
      type,
      text
    };
    await window.FG.request('POST', '/api/messages', payload, (st) => {
      st.messages.unshift({ id: `MSG-${Date.now()}`, ...payload, timestamp: new Date().toISOString() });
    });
    window.FG.toast(`${type} posted.`);
  }

  window.FGComms = { render: renderComms };
  window.FG.subscribe(() => {
    if (window.FG.activeView === 'comms' || document.body.classList.contains('show-all-sections')) {
      renderComms();
    }
  });
})();
