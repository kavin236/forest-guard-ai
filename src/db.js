const fs = require('fs');
const path = require('path');
const { createInitialState } = require('./seed');

class ForestStore {
  constructor(dbPath) {
    this.dbPath = dbPath;
    this.dir = path.dirname(dbPath);
    if (!fs.existsSync(this.dir)) {
      fs.mkdirSync(this.dir, { recursive: true });
    }
    this.state = this.load();
  }

  load() {
    if (fs.existsSync(this.dbPath)) {
      try {
        const raw = fs.readFileSync(this.dbPath, 'utf8');
        const parsed = JSON.parse(raw);
        if (parsed && parsed.zones && parsed.users) {
          return parsed;
        }
      } catch (err) {
        console.error('Failed to parse existing DB, re-seeding:', err.message);
      }
    }
    const fresh = createInitialState();
    this.save(fresh);
    return fresh;
  }

  save(nextState = this.state) {
    this.state = nextState;
    this.state.meta = this.state.meta || {};
    this.state.meta.lastUpdated = new Date().toISOString();
    fs.writeFileSync(this.dbPath, JSON.stringify(this.state, null, 2), 'utf8');
    return this.state;
  }

  reset() {
    const fresh = createInitialState();
    this.save(fresh);
    return this.state;
  }

  addAudit(actor, action) {
    this.state.auditLog = this.state.auditLog || [];
    this.state.auditLog.unshift({
      id: `AUD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      time: new Date().toISOString(),
      actor: actor || 'System',
      action
    });
    if (this.state.auditLog.length > 150) {
      this.state.auditLog = this.state.auditLog.slice(0, 150);
    }
  }

  sanitizeUser(user) {
    if (!user) return null;
    const { pin, ...safe } = user;
    return safe;
  }

  getPublicState() {
    return {
      ...this.state,
      users: this.state.users.map((u) => this.sanitizeUser(u))
    };
  }
}

module.exports = { ForestStore };
