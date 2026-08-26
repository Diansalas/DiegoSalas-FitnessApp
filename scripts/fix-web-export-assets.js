#!/usr/bin/env node
// Vercel's static-file uploader silently drops any path containing a
// "node_modules" segment (a hardcoded default, unrelated to this repo's own
// .gitignore) -- but `expo export -p web` puts vendored static assets
// (icon fonts, etc.) under exactly that path: dist/assets/node_modules/...
// Every one of those files 404s once deployed, which is why every icon in
// the web build renders as a blank box. This renames that one directory to
// something that doesn't contain the literal string "node_modules" and
// rewrites the (few) bundle files that reference the old path, so nothing
// else about the export needs to change. Run after every `expo export -p web`.
const fs = require('fs');
const path = require('path');

const DIST = path.join(__dirname, '..', 'dist');
const OLD_SEGMENT = 'assets/node_modules';
const NEW_SEGMENT = 'assets/vendor_modules';

function walk(dir, onFile) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, onFile);
    } else {
      onFile(full);
    }
  }
}

function main() {
  const oldDir = path.join(DIST, 'assets', 'node_modules');
  const newDir = path.join(DIST, 'assets', 'vendor_modules');

  if (!fs.existsSync(oldDir)) {
    console.log('[fix-web-export-assets] no assets/node_modules directory found, nothing to do');
    return;
  }

  fs.renameSync(oldDir, newDir);
  console.log(`[fix-web-export-assets] renamed ${oldDir} -> ${newDir}`);

  let filesRewritten = 0;
  walk(DIST, (file) => {
    if (!/\.(js|html|css|map|txt|json)$/.test(file)) return;
    const content = fs.readFileSync(file, 'utf8');
    if (!content.includes(OLD_SEGMENT)) return;
    fs.writeFileSync(file, content.split(OLD_SEGMENT).join(NEW_SEGMENT));
    filesRewritten++;
  });
  console.log(`[fix-web-export-assets] rewrote references in ${filesRewritten} file(s)`);
}

main();
