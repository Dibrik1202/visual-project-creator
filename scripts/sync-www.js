#!/usr/bin/env node
/** Copy root visual-project-creator.html → www/index.html (single source of truth) */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const candidates = [
  path.join(root, '..', 'visual-project-creator.html'),
  path.join(root, 'visual-project-creator.html'),
  path.join(root, 'www', 'index.html')
];
let src = null;
for (const c of candidates) {
  if (fs.existsSync(c) && path.basename(c) !== 'index.html') { src = c; break; }
  if (fs.existsSync(c) && c.endsWith('visual-project-creator.html')) { src = c; break; }
}
const dest = path.join(root, 'www', 'index.html');
if (!src) {
  // already only www copy exists
  if (fs.existsSync(dest)) {
    console.log('sync-www: using existing www/index.html (no root html found)');
    process.exit(0);
  }
  console.error('sync-www: source HTML not found');
  process.exit(1);
}
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.copyFileSync(src, dest);
console.log('sync-www:', src, '→', dest);
