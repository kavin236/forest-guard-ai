'use strict';
/**
 * Builds the static GitHub Pages bundle for FORESTGUARD AI into ./dist.
 * Strips all credential fields from seed data and enables static browser mode.
 */
const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const { createInitialState } = require('../src/seed');

const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const DIST_DIR = path.join(ROOT, 'dist');

fs.rmSync(DIST_DIR, { recursive: true, force: true });
fs.cpSync(PUBLIC_DIR, DIST_DIR, { recursive: true });

// Write sanitized seed data (no PINs or credentials)
const seed = createInitialState();
seed.users = (seed.users || []).map(({ pin, ...safeUser }) => safeUser);

fs.mkdirSync(path.join(DIST_DIR, 'data'), { recursive: true });
const seedOutPath = path.join(DIST_DIR, 'data', 'forestguard-seed.json');
fs.writeFileSync(seedOutPath, JSON.stringify(seed), 'utf8');

// Enable static GitHub Pages mode before store.js loads
fs.writeFileSync(
  path.join(DIST_DIR, 'js', 'pages-mode.js'),
  'window.__FG_STATIC_MODE__ = true;\n',
  'utf8'
);

const indexPath = path.join(DIST_DIR, 'index.html');
const html = fs.readFileSync(indexPath, 'utf8');
assert.ok(html.includes('<script src="js/store.js"></script>'), 'Expected store.js script tag in index.html');
const patchedHtml = html.replace(
  '<script src="js/store.js"></script>',
  '<script src="js/pages-mode.js"></script>\n<script src="js/store.js"></script>'
);
fs.writeFileSync(indexPath, patchedHtml, 'utf8');
fs.writeFileSync(path.join(DIST_DIR, '404.html'), patchedHtml, 'utf8');
fs.writeFileSync(path.join(DIST_DIR, '.nojekyll'), '', 'utf8');

// Verify required build outputs
const requiredFiles = [
  'index.html',
  '404.html',
  '.nojekyll',
  'css/styles.css',
  'js/pages-mode.js',
  'js/store.js',
  'js/app.js',
  'data/forestguard-seed.json',
  'vendor/leaflet/leaflet.css',
  'vendor/leaflet/leaflet.js',
  'vendor/leaflet/images/marker-icon.png',
  'vendor/chart.umd.min.js',
  'vendor/tf.min.js',
  'vendor/coco-ssd.min.js',
];

for (const rel of requiredFiles) {
  const full = path.join(DIST_DIR, rel);
  assert.ok(fs.existsSync(full), `Missing static build file: ${rel}`);
}

const checkSeed = JSON.parse(fs.readFileSync(seedOutPath, 'utf8'));
assert.equal(checkSeed.users.some((u) => 'pin' in u), false, 'Seed export must never include PINs');

console.log(`Built FORESTGUARD AI static GitHub Pages bundle in ${DIST_DIR} (${requiredFiles.length} core files verified).`);
