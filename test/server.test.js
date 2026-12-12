const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { createServer } = require('../server');

async function startTestServer() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fg-test-'));
  const dbPath = path.join(tmpDir, 'db.json');
  const { server } = createServer({ dbPath });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  return {
    baseUrl,
    close: () => new Promise((resolve) => server.close(() => {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      resolve();
    }))
  };
}

test('FORESTGUARD AI full API & static serving lifecycle', async () => {
  const ctx = await startTestServer();
  try {
    // Static files
    const indexHtml = await fetch(`${ctx.baseUrl}/`).then((r) => r.text());
    assert.match(indexHtml, /FORESTGUARD/);
    assert.match(indexHtml, /officer-dashboard/);
    assert.match(indexHtml, /subordinate-dashboard/);
    assert.match(indexHtml, /ai-surveillance/);
    assert.match(indexHtml, /live-map/);

    const cssRes = await fetch(`${ctx.baseUrl}/css/styles.css`);
    assert.equal(cssRes.status, 200);

    // Health & state
    const health = await fetch(`${ctx.baseUrl}/api/health`).then((r) => r.json());
    assert.equal(health.ok, true);
    assert.equal(health.zones, 5);
    assert.equal(health.stations, 50);

    const state = await fetch(`${ctx.baseUrl}/api/state`).then((r) => r.json());
    assert.equal(state.users.length >= 7, true);
    assert.equal(state.users.some((u) => 'pin' in u), false);

    // Auth
    const loginRes = await fetch(`${ctx.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ badgeOrId: 'SFO-201', pin: 'ranger123' })
    }).then((r) => r.json());
    assert.equal(loginRes.ok, true);
    assert.equal(loginRes.user.badgeId, 'SFO-201');

    // Patrol start & end
    const patStart = await fetch(`${ctx.baseUrl}/api/patrols`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ officerId: 'sub-01', officerName: 'Arjun Verma', zone: 'A', objective: 'Night sweep' })
    }).then((r) => r.json());
    assert.equal(patStart.ok, true);
    assert.equal(patStart.patrol.status, 'Active');

    const patEnd = await fetch(`${ctx.baseUrl}/api/patrols/${patStart.patrol.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Completed' })
    }).then((r) => r.json());
    assert.equal(patEnd.ok, true);
    assert.equal(patEnd.patrol.status, 'Completed');

    // Reports & Officer Approval
    const reportRes = await fetch(`${ctx.baseUrl}/api/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Test Illegal Cutting Sighting', category: 'Illegal Logging', zone: 'A', severity: 'High', description: 'Observed freshly cut stump.' })
    }).then((r) => r.json());
    assert.equal(reportRes.ok, true);

    const approveRes = await fetch(`${ctx.baseUrl}/api/reports/${reportRes.report.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Approved', reviewedBy: 'RFO Vikram Rathore', reviewRemark: 'Dispatched interceptor team.' })
    }).then((r) => r.json());
    assert.equal(approveRes.ok, true);
    assert.equal(approveRes.report.status, 'Approved');

    // Emergency + Closure Report requirement
    const emgRes = await fetch(`${ctx.baseUrl}/api/emergencies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: 'Forest Fire', title: 'Smoke plume Zone C', zone: 'C', severity: 'Critical', isSOS: false })
    }).then((r) => r.json());
    assert.equal(emgRes.ok, true);

    const badClose = await fetch(`${ctx.baseUrl}/api/emergencies/${emgRes.emergency.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Closed' })
    });
    assert.equal(badClose.status, 400);

    const goodClose = await fetch(`${ctx.baseUrl}/api/emergencies/${emgRes.emergency.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'Closed',
        actor: 'RFO Vikram Rathore',
        closureReport: { rootCause: 'Campfire embers', damageAssessment: '0.1 ha', resourcesDeployed: 'Team Alpha', recoveryPlan: '48h watch' }
      })
    }).then((r) => r.json());
    assert.equal(goodClose.ok, true);
    assert.equal(goodClose.emergency.status, 'Closed');

    // Wildlife + Comms + Admin Site Config
    const wlRes = await fetch(`${ctx.baseUrl}/api/wildlife`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recordType: 'sighting', species: 'Nilgiri Tahr', zone: 'A', count: 4, sensitiveMasked: true })
    }).then((r) => r.json());
    assert.equal(wlRes.ok, true);

    const msgRes = await fetch(`${ctx.baseUrl}/api/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ channel: 'hq-command', senderName: 'RFO Vikram Rathore', text: 'All clear.' })
    }).then((r) => r.json());
    assert.equal(msgRes.ok, true);

    const cfgRes = await fetch(`${ctx.baseUrl}/api/site-config`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ addPage: { title: 'Summer Patrol Notice', audience: 'Public', summary: 'Stay safe.' } })
    }).then((r) => r.json());
    assert.equal(cfgRes.ok, true);
    assert.equal(cfgRes.siteConfig.customPages.some((p) => p.title === 'Summer Patrol Notice'), true);
  } finally {
    await ctx.close();
  }
});
