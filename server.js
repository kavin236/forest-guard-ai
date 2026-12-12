const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const { ForestStore } = require('./src/db');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp'
};

function sendJson(res, statusCode, data) {
  const payload = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(payload);
}

function readJsonBody(req, maxBytes = 15 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(Object.assign(new Error('Payload too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error('Invalid JSON body'), { status: 400 }));
      }
    });
    req.on('error', (err) => reject(err));
  });
}

function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
}

function createServer(options = {}) {
  const publicDir = options.publicDir || path.join(__dirname, 'public');
  const dbPath = options.dbPath || path.join(__dirname, 'data', 'forestguard-db.json');
  const store = new ForestStore(dbPath);

  function pushSystemMessage({ channel, senderName, senderRole, type, text }) {
    store.state.messages.unshift({
      id: makeId('MSG'),
      channel: channel || 'hq-command',
      senderId: 'system',
      senderName: senderName || 'FORESTGUARD COMMAND',
      senderRole: senderRole || 'System Notification',
      type: type || 'Notification',
      text,
      timestamp: new Date().toISOString()
    });
  }

  async function handleApi(req, res, pathname) {
    const method = req.method.toUpperCase();

    if (method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, {
        ok: true,
        service: 'FORESTGUARD AI Server',
        version: '2.0.0',
        timestamp: new Date().toISOString(),
        zones: store.state.zones.length,
        stations: store.state.stations.length
      });
    }

    if (method === 'GET' && pathname === '/api/state') {
      return sendJson(res, 200, store.getPublicState());
    }

    if (method === 'POST' && pathname === '/api/reset') {
      store.reset();
      return sendJson(res, 200, { ok: true, state: store.getPublicState() });
    }

    if (method === 'GET' && pathname === '/api/export') {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': 'attachment; filename="forestguard-backup.json"'
      });
      res.end(JSON.stringify(store.getPublicState(), null, 2));
      return;
    }

    if (method === 'GET' && pathname === '/api/weather/live') {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        const lat = Number(store.state.hq?.lat || 11.58);
        const lng = Number(store.state.hq?.lng || 76.56);
        const resp = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,rain,weather_code`,
          { signal: controller.signal }
        );
        clearTimeout(timer);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        return sendJson(res, 200, {
          ok: true,
          source: 'Live Open-Meteo API',
          lat,
          lng,
          current: data.current || null
        });
      } catch (err) {
        return sendJson(res, 502, {
          ok: false,
          source: 'Offline / Unreachable',
          error: err.message
        });
      }
    }

    const body = await readJsonBody(req);

    // AUTHENTICATION
    if (method === 'POST' && pathname === '/api/auth/login') {
      const { badgeOrId, pin, quickUserId } = body;
      const user = store.state.users.find((u) => {
        if (quickUserId) return u.id === quickUserId;
        const key = String(badgeOrId || '').trim().toLowerCase();
        return (
          (u.badgeId.toLowerCase() === key || u.id.toLowerCase() === key || u.name.toLowerCase() === key) &&
          String(u.pin) === String(pin || '')
        );
      });
      if (!user) {
        return sendJson(res, 401, { ok: false, error: 'Invalid badge ID or PIN.' });
      }
      if (!user.active) {
        return sendJson(res, 403, { ok: false, error: 'Account is suspended by Administrator.' });
      }
      store.addAudit(user.name, `Logged in as ${user.role} (${user.badgeId})`);
      store.save();
      return sendJson(res, 200, { ok: true, user: store.sanitizeUser(user) });
    }

    // USERS / OFFICER MANAGEMENT
    if (method === 'POST' && pathname === '/api/users') {
      if (!body.name || !body.role || !body.badgeId) {
        return sendJson(res, 400, { ok: false, error: 'Name, role, and badge ID are required.' });
      }
      const user = {
        id: makeId('USR').toLowerCase(),
        badgeId: String(body.badgeId).trim().toUpperCase(),
        name: String(body.name).trim(),
        role: body.role,
        title: body.title || body.role,
        assignedZones: Array.isArray(body.assignedZones) && body.assignedZones.length ? body.assignedZones : ['A'],
        team: body.team || 'Field Operations',
        phone: body.phone || 'EXT-NEW',
        pin: body.pin || '1234',
        active: true,
        attendance: 'Standby',
        checkInTime: null,
        lat: Number(body.lat) || 11.58,
        lng: Number(body.lng) || 76.56,
        gpsMode: 'simulated-demo',
        performanceScore: 90
      };
      store.state.users.push(user);
      store.addAudit(body.actor || 'Administrator', `Created user ${user.name} (${user.badgeId}, ${user.role})`);
      store.save();
      return sendJson(res, 201, { ok: true, user: store.sanitizeUser(user), state: store.getPublicState() });
    }

    if (method === 'PATCH' && pathname.startsWith('/api/users/')) {
      const id = decodeURIComponent(pathname.split('/')[3] || '');
      const user = store.state.users.find((u) => u.id === id);
      if (!user) return sendJson(res, 404, { ok: false, error: 'User not found' });
      const allowed = ['name', 'role', 'title', 'assignedZones', 'team', 'phone', 'active', 'attendance', 'lat', 'lng', 'gpsMode', 'performanceScore'];
      allowed.forEach((k) => {
        if (body[k] !== undefined) user[k] = body[k];
      });
      store.addAudit(body.actor || 'Administrator', `Updated user ${user.name}`);
      store.save();
      return sendJson(res, 200, { ok: true, user: store.sanitizeUser(user), state: store.getPublicState() });
    }

    // ATTENDANCE
    if (method === 'POST' && pathname === '/api/attendance') {
      const user = store.state.users.find((u) => u.id === body.userId);
      if (!user) return sendJson(res, 404, { ok: false, error: 'Officer not found' });
      user.attendance = body.status || 'Present';
      user.checkInTime = new Date().toISOString();
      store.addAudit(user.name, `Attendance marked: ${user.attendance}`);
      store.save();
      return sendJson(res, 200, { ok: true, state: store.getPublicState() });
    }

    // PATROLS
    if (method === 'POST' && pathname === '/api/patrols') {
      const zoneObj = store.state.zones.find((z) => z.id === body.zone) || store.state.zones[0];
      const startCoords = body.lat && body.lng ? [Number(body.lat), Number(body.lng)] : zoneObj.center;
      const patrol = {
        id: makeId('PAT'),
        officerId: body.officerId || 'sub-01',
        officerName: body.officerName || 'Field Officer',
        team: body.team || 'Patrol Unit',
        zone: body.zone || 'A',
        objective: body.objective || 'Routine perimeter & canopy patrol',
        status: body.status || 'Active',
        gpsSource: body.gpsSource || 'Simulated Demo Trail',
        startTime: new Date().toISOString(),
        endTime: null,
        distanceKm: Number(body.distanceKm) || 0.4,
        checkpointsCompleted: 1,
        checkpointsTotal: Number(body.checkpointsTotal) || 4,
        route: [startCoords]
      };
      store.state.patrols.unshift(patrol);
      const user = store.state.users.find((u) => u.id === patrol.officerId);
      if (user && patrol.status === 'Active') {
        user.attendance = 'On Patrol';
        user.lat = startCoords[0];
        user.lng = startCoords[1];
        user.gpsMode = body.gpsSource === 'Live Browser GPS' ? 'live-gps' : 'simulated-demo';
      }
      pushSystemMessage({
        channel: 'patrol-ops',
        senderName: patrol.officerName,
        senderRole: 'Patrol Dispatch',
        type: 'Duty Notification',
        text: `${patrol.officerName} ${patrol.status === 'Assigned' ? 'assigned to' : 'started'} patrol in Zone ${patrol.zone}: ${patrol.objective}`
      });
      store.addAudit(body.actor || patrol.officerName, `Patrol ${patrol.id} (${patrol.status}) in Zone ${patrol.zone}`);
      store.save();
      return sendJson(res, 201, { ok: true, patrol, state: store.getPublicState() });
    }

    if (method === 'PATCH' && pathname.startsWith('/api/patrols/')) {
      const id = decodeURIComponent(pathname.split('/')[3] || '');
      const patrol = store.state.patrols.find((p) => p.id === id);
      if (!patrol) return sendJson(res, 404, { ok: false, error: 'Patrol not found' });
      if (body.status) patrol.status = body.status;
      if (body.status === 'Completed' && !patrol.endTime) {
        patrol.endTime = new Date().toISOString();
        patrol.checkpointsCompleted = patrol.checkpointsTotal;
        const user = store.state.users.find((u) => u.id === patrol.officerId);
        if (user) user.attendance = 'Present';
        pushSystemMessage({
          channel: 'patrol-ops',
          senderName: patrol.officerName,
          senderRole: 'Patrol Update',
          type: 'Duty Notification',
          text: `${patrol.officerName} completed patrol ${patrol.id} in Zone ${patrol.zone} (${patrol.distanceKm} km).`
        });
      }
      if (body.lat !== undefined && body.lng !== undefined) {
        const pt = [Number(body.lat), Number(body.lng)];
        patrol.route.push(pt);
        patrol.distanceKm = Number((patrol.distanceKm + 0.35).toFixed(2));
        if (body.gpsSource) patrol.gpsSource = body.gpsSource;
        const user = store.state.users.find((u) => u.id === patrol.officerId);
        if (user) {
          user.lat = pt[0];
          user.lng = pt[1];
          user.gpsMode = body.gpsSource === 'Live Browser GPS' ? 'live-gps' : 'simulated-demo';
        }
      }
      if (body.checkpointsCompleted !== undefined) {
        patrol.checkpointsCompleted = body.checkpointsCompleted;
      }
      store.addAudit(body.actor || patrol.officerName, `Updated patrol ${patrol.id} -> ${patrol.status}`);
      store.save();
      return sendJson(res, 200, { ok: true, patrol, state: store.getPublicState() });
    }

    // TASKS / DUTY SCHEDULE
    if (method === 'POST' && pathname === '/api/tasks') {
      const assignee = store.state.users.find((u) => u.id === body.assignedTo);
      const task = {
        id: makeId('TSK'),
        title: body.title || 'Field patrol instruction',
        zone: body.zone || 'A',
        assignedTo: body.assignedTo || 'sub-01',
        assignedToName: body.assignedToName || (assignee ? assignee.name : 'Subordinate Officer'),
        assignedBy: body.assignedBy || 'Forest Officer',
        shift: body.shift || 'Current Shift',
        priority: body.priority || 'Medium',
        status: 'Pending',
        dueTime: body.dueTime || '18:00',
        notes: body.notes || ''
      };
      store.state.tasks.unshift(task);
      pushSystemMessage({
        channel: 'patrol-ops',
        senderName: task.assignedBy,
        senderRole: 'Forest Officer',
        type: 'Task Assignment',
        text: `Task assigned to ${task.assignedToName} (Zone ${task.zone}, Priority: ${task.priority}): ${task.title}`
      });
      store.addAudit(task.assignedBy, `Assigned task ${task.id} to ${task.assignedToName}`);
      store.save();
      return sendJson(res, 201, { ok: true, task, state: store.getPublicState() });
    }

    if (method === 'PATCH' && pathname.startsWith('/api/tasks/')) {
      const id = decodeURIComponent(pathname.split('/')[3] || '');
      const task = store.state.tasks.find((t) => t.id === id);
      if (!task) return sendJson(res, 404, { ok: false, error: 'Task not found' });
      if (body.status) task.status = body.status;
      if (body.notes !== undefined) task.notes = body.notes;
      store.addAudit(body.actor || task.assignedToName, `Task ${task.id} marked ${task.status}`);
      store.save();
      return sendJson(res, 200, { ok: true, task, state: store.getPublicState() });
    }

    // REPORTS
    if (method === 'POST' && pathname === '/api/reports') {
      const zoneObj = store.state.zones.find((z) => z.id === (body.zone || 'A')) || store.state.zones[0];
      const report = {
        id: makeId('RPT'),
        title: body.title || `${body.category || 'Field'} Report — Zone ${body.zone || 'A'}`,
        category: body.category || 'Daily Patrol Report',
        zone: body.zone || 'A',
        lat: Number(body.lat) || zoneObj.center[0],
        lng: Number(body.lng) || zoneObj.center[1],
        submittedBy: body.submittedBy || 'sub-01',
        submittedByName: body.submittedByName || 'Field Officer',
        submittedRole: body.submittedRole || 'Subordinate Forest Officer',
        timestamp: new Date().toISOString(),
        status: 'Pending Review',
        severity: body.severity || 'Moderate',
        description: body.description || '',
        media: Array.isArray(body.media) ? body.media.slice(0, 4) : [],
        reviewedBy: null,
        reviewRemark: '',
        reviewedAt: null
      };
      store.state.reports.unshift(report);
      pushSystemMessage({
        channel: 'hq-command',
        senderName: report.submittedByName,
        senderRole: report.submittedRole,
        type: 'Report Notification',
        text: `New ${report.category} submitted in Zone ${report.zone} (${report.severity}): "${report.title}"`
      });
      store.addAudit(report.submittedByName, `Submitted report ${report.id} (${report.category})`);
      store.save();
      return sendJson(res, 201, { ok: true, report, state: store.getPublicState() });
    }

    if (method === 'PATCH' && pathname.startsWith('/api/reports/')) {
      const id = decodeURIComponent(pathname.split('/')[3] || '');
      const report = store.state.reports.find((r) => r.id === id);
      if (!report) return sendJson(res, 404, { ok: false, error: 'Report not found' });
      if (body.status) report.status = body.status;
      if (body.reviewRemark !== undefined) report.reviewRemark = body.reviewRemark;
      report.reviewedBy = body.reviewedBy || 'Forest Officer';
      report.reviewedAt = new Date().toISOString();

      pushSystemMessage({
        channel: 'patrol-ops',
        senderName: report.reviewedBy,
        senderRole: 'Forest Officer',
        type: 'Report Approval',
        text: `Report ${report.id} ("${report.title}") was ${report.status} by ${report.reviewedBy}. Remark: ${report.reviewRemark || 'None'}`
      });
      store.addAudit(report.reviewedBy, `${report.status} report ${report.id}`);
      store.save();
      return sendJson(res, 200, { ok: true, report, state: store.getPublicState() });
    }

    // EMERGENCIES & SOS
    if (method === 'POST' && pathname === '/api/emergencies') {
      const zoneObj = store.state.zones.find((z) => z.id === (body.zone || 'A')) || store.state.zones[0];
      const nowIso = new Date().toISOString();
      const emergency = {
        id: makeId('EMG'),
        category: body.category || 'Forest Fire',
        title: body.title || `Emergency Alert — ${body.category || 'Incident'}`,
        zone: body.zone || 'A',
        lat: Number(body.lat) || zoneObj.center[0],
        lng: Number(body.lng) || zoneObj.center[1],
        severity: body.severity || (body.isSOS ? 'Critical' : 'High'),
        status: Array.isArray(body.assignedOfficers) && body.assignedOfficers.length ? 'Dispatched' : 'Reported',
        isSOS: Boolean(body.isSOS),
        reportedBy: body.reportedBy || 'Field Officer',
        assignedOfficers: Array.isArray(body.assignedOfficers) ? body.assignedOfficers : [],
        createdAt: nowIso,
        timeline: [
          {
            time: nowIso,
            actor: body.reportedBy || 'System',
            action: body.isSOS ? 'SOS Triggered' : 'Reported',
            note: body.note || body.title || 'Immediate emergency logged.'
          }
        ],
        closureReport: null
      };
      if (emergency.assignedOfficers.length) {
        emergency.timeline.push({
          time: nowIso,
          actor: body.actor || 'Command Officer',
          action: 'Dispatched',
          note: `Assigned response officers: ${emergency.assignedOfficers.join(', ')}`
        });
      }
      store.state.emergencies.unshift(emergency);
      pushSystemMessage({
        channel: 'emergency-broadcast',
        senderName: emergency.reportedBy,
        senderRole: emergency.isSOS ? 'SOS DISTRESS' : 'Emergency Command',
        type: 'Emergency Announcement',
        text: `[${emergency.severity.toUpperCase()}] ${emergency.category} in Zone ${emergency.zone}: ${emergency.title}`
      });
      store.addAudit(emergency.reportedBy, `Created emergency ${emergency.id} (${emergency.category}, ${emergency.severity})`);
      store.save();
      return sendJson(res, 201, { ok: true, emergency, state: store.getPublicState() });
    }

    if (method === 'PATCH' && pathname.startsWith('/api/emergencies/')) {
      const id = decodeURIComponent(pathname.split('/')[3] || '');
      const emg = store.state.emergencies.find((e) => e.id === id);
      if (!emg) return sendJson(res, 404, { ok: false, error: 'Emergency not found' });
      const actor = body.actor || 'Response Coordinator';
      const nowIso = new Date().toISOString();

      if (Array.isArray(body.assignedOfficers)) {
        emg.assignedOfficers = body.assignedOfficers;
      }
      if (body.severity) emg.severity = body.severity;
      if (body.status && body.status !== emg.status) {
        if (body.status === 'Closed' && !body.closureReport) {
          return sendJson(res, 400, { ok: false, error: 'Closure report is required to close an emergency.' });
        }
        emg.status = body.status;
        emg.timeline.push({
          time: nowIso,
          actor,
          action: body.status,
          note: body.note || `Status updated to ${body.status}.`
        });
      } else if (body.note) {
        emg.timeline.push({
          time: nowIso,
          actor,
          action: 'Update',
          note: body.note
        });
      }
      if (body.closureReport) {
        emg.closureReport = {
          ...body.closureReport,
          closedBy: actor,
          closedAt: nowIso
        };
        emg.status = 'Closed';
      }
      store.addAudit(actor, `Updated emergency ${emg.id} -> ${emg.status}`);
      store.save();
      return sendJson(res, 200, { ok: true, emergency: emg, state: store.getPublicState() });
    }

    // WILDLIFE MODULE
    if (method === 'POST' && pathname === '/api/wildlife') {
      const zoneObj = store.state.zones.find((z) => z.id === (body.zone || 'C')) || store.state.zones[0];
      if (body.recordType === 'sighting') {
        const sighting = {
          id: makeId('WL'),
          species: body.species || 'Unidentified Wildlife',
          category: body.category || 'Protected',
          count: Math.max(1, Number(body.count) || 1),
          zone: body.zone || 'C',
          behavior: body.behavior || 'Observed in natural corridor',
          health: body.health || 'Healthy',
          sensitiveMasked: Boolean(body.sensitiveMasked),
          lat: Number(body.lat) || zoneObj.center[0],
          lng: Number(body.lng) || zoneObj.center[1],
          reportedBy: body.reportedBy || 'Field Officer',
          timestamp: new Date().toISOString()
        };
        store.state.wildlife.sightings.unshift(sighting);
        store.addAudit(sighting.reportedBy, `Logged wildlife sighting: ${sighting.species} in Zone ${sighting.zone}`);
        store.save();
        return sendJson(res, 201, { ok: true, sighting, state: store.getPublicState() });
      }
      const incident = {
        id: makeId('WLI'),
        type: body.type || 'Human-Wildlife Conflict',
        species: body.species || 'Wildlife',
        zone: body.zone || 'D',
        severity: body.severity || 'Moderate',
        status: 'Open / Dispatched',
        summary: body.summary || '',
        reportedBy: body.reportedBy || 'Field Officer',
        timestamp: new Date().toISOString()
      };
      store.state.wildlife.incidents.unshift(incident);
      pushSystemMessage({
        channel: 'wildlife-desk',
        senderName: incident.reportedBy,
        senderRole: 'Wildlife Protection',
        type: 'Emergency Announcement',
        text: `${incident.type} (${incident.species}) reported in Zone ${incident.zone}: ${incident.summary}`
      });
      store.addAudit(incident.reportedBy, `Logged wildlife incident ${incident.id} (${incident.type})`);
      store.save();
      return sendJson(res, 201, { ok: true, incident, state: store.getPublicState() });
    }

    if (method === 'PATCH' && pathname.startsWith('/api/wildlife/')) {
      const id = decodeURIComponent(pathname.split('/')[3] || '');
      const inc = store.state.wildlife.incidents.find((w) => w.id === id);
      if (!inc) return sendJson(res, 404, { ok: false, error: 'Wildlife incident not found' });
      if (body.status) inc.status = body.status;
      store.addAudit(body.actor || 'Wildlife Officer', `Updated wildlife incident ${inc.id} -> ${inc.status}`);
      store.save();
      return sendJson(res, 200, { ok: true, incident: inc, state: store.getPublicState() });
    }

    // SURVEILLANCE LOGS
    if (method === 'POST' && pathname === '/api/surveillance') {
      const entry = {
        id: makeId('SUR'),
        sourceName: body.sourceName || 'Uploaded Frame',
        engine: body.engine || 'Simulated Demo Scenario',
        simulated: Boolean(body.simulated),
        category: body.category || 'Surveillance Analysis',
        confidenceLabel: body.confidenceLabel || '',
        summary: body.summary || '',
        timestamp: new Date().toISOString()
      };
      store.state.surveillanceLogs.unshift(entry);
      if (store.state.surveillanceLogs.length > 40) {
        store.state.surveillanceLogs = store.state.surveillanceLogs.slice(0, 40);
      }
      store.addAudit(body.actor || 'AI Surveillance', `Logged analysis (${entry.engine}): ${entry.category}`);
      store.save();
      return sendJson(res, 201, { ok: true, entry, state: store.getPublicState() });
    }

    // COMMUNICATIONS
    if (method === 'POST' && pathname === '/api/messages') {
      if (!body.text || !String(body.text).trim()) {
        return sendJson(res, 400, { ok: false, error: 'Message text is required.' });
      }
      const msg = {
        id: makeId('MSG'),
        channel: body.channel || 'hq-command',
        senderId: body.senderId || 'officer-01',
        senderName: body.senderName || 'Officer',
        senderRole: body.senderRole || 'Forest Officer',
        type: body.type || 'Internal Message',
        text: String(body.text).trim(),
        timestamp: new Date().toISOString()
      };
      store.state.messages.unshift(msg);
      store.addAudit(msg.senderName, `Sent ${msg.type} in #${msg.channel}`);
      store.save();
      return sendJson(res, 201, { ok: true, message: msg, state: store.getPublicState() });
    }

    // ZONES & ADMIN SITE BUILDER CONFIG
    if (method === 'POST' && pathname === '/api/zones') {
      const id = String(body.id || '').trim().toUpperCase();
      if (!id || store.state.zones.some((z) => z.id === id)) {
        return sendJson(res, 400, { ok: false, error: 'Unique zone letter/ID is required.' });
      }
      const lat = Number(body.lat) || 11.56;
      const lng = Number(body.lng) || 76.56;
      const zone = {
        id,
        name: body.name || `Zone ${id} — New Protected Sector`,
        areaKm2: Number(body.areaKm2) || 5,
        stationCount: Number(body.stationCount) || 5,
        baseCamp: { name: `Base Camp ${id}`, lat, lng },
        center: [lat, lng],
        coverage: 80,
        canopyHealth: 90,
        status: body.status || 'Normal',
        restricted: Boolean(body.restricted),
        assignedOfficerId: body.assignedOfficerId || 'sub-01',
        polygon: [
          [lat + 0.014, lng - 0.016],
          [lat + 0.014, lng + 0.016],
          [lat - 0.014, lng + 0.016],
          [lat - 0.014, lng - 0.016]
        ]
      };
      store.state.zones.push(zone);
      store.addAudit(body.actor || 'Administrator', `Added Forest Zone ${zone.id}: ${zone.name}`);
      store.save();
      return sendJson(res, 201, { ok: true, zone, state: store.getPublicState() });
    }

    if (method === 'PATCH' && pathname === '/api/site-config') {
      const cfg = store.state.siteConfig;
      ['brandTitle', 'tagline', 'heroTitle', 'heroSubtitle', 'publicBanner', 'themePreset', 'customAiEndpoint', 'enableLiveWeather'].forEach((k) => {
        if (body[k] !== undefined) cfg[k] = body[k];
      });
      if (body.modulesEnabled && typeof body.modulesEnabled === 'object') {
        cfg.modulesEnabled = { ...cfg.modulesEnabled, ...body.modulesEnabled };
      }
      if (body.addPage && body.addPage.title) {
        cfg.customPages.unshift({
          id: makeId('PAGE'),
          title: body.addPage.title,
          slug: String(body.addPage.title).toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          audience: body.addPage.audience || 'Public & Field Staff',
          status: 'Published',
          summary: body.addPage.summary || '',
          updatedAt: new Date().toISOString()
        });
      }
      if (body.deletePageId) {
        cfg.customPages = cfg.customPages.filter((p) => p.id !== body.deletePageId);
      }
      store.addAudit(body.actor || 'Administrator', 'Updated website & portal configuration');
      store.save();
      return sendJson(res, 200, { ok: true, siteConfig: cfg, state: store.getPublicState() });
    }

    if (method === 'POST' && pathname === '/api/import') {
      if (!body.zones || !body.users) {
        return sendJson(res, 400, { ok: false, error: 'Invalid backup snapshot.' });
      }
      store.save(body);
      return sendJson(res, 200, { ok: true, state: store.getPublicState() });
    }

    return sendJson(res, 404, { ok: false, error: 'API route not found' });
  }

  function handleStatic(req, res, pathname) {
    const safePath = pathname === '/' ? '/index.html' : pathname;
    const resolved = path.resolve(publicDir, '.' + safePath);
    if (!resolved.startsWith(path.resolve(publicDir))) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    fs.stat(resolved, (err, stat) => {
      if (err || !stat.isFile()) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      const ext = path.extname(resolved).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(resolved).pipe(res);
    });
  }

  const server = http.createServer(async (req, res) => {
    try {
      const parsed = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      if (parsed.pathname.startsWith('/api/')) {
        await handleApi(req, res, parsed.pathname);
      } else {
        handleStatic(req, res, parsed.pathname);
      }
    } catch (err) {
      const status = err.status || 500;
      sendJson(res, status, { ok: false, error: err.message || 'Internal server error' });
    }
  });

  return { server, store };
}

if (require.main === module) {
  const PORT = Number(process.env.PORT || 3400);
  const HOST = process.env.HOST || '0.0.0.0';
  const { server } = createServer();
  server.listen(PORT, HOST, () => {
    console.log(`FORESTGUARD AI server running at http://${HOST}:${PORT}`);
  });
}

module.exports = { createServer };
