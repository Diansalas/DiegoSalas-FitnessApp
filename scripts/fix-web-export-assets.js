#!/usr/bin/env node
// Post-processes `expo export -p web` output so it actually works once
// deployed to a plain static host (Vercel). Run this after every export.
//
// Fix 1: Vercel's static-file uploader silently drops any path containing a
// "node_modules" segment (a hardcoded default, unrelated to this repo's own
// .gitignore) -- but the export puts vendored static assets (icon fonts,
// etc.) under exactly that path: dist/assets/node_modules/... Every one of
// those files 404s once deployed, which is why every icon in the web build
// renders as a blank box. Renames that one directory to something that
// doesn't contain the literal string "node_modules" and rewrites the (few)
// bundle files that reference the old path.
//
// Fix 2: dynamic routes (e.g. meals/[recipeId]) export as a literal
// bracket-named HTML file -- that's meaningful to Expo's own dev/prod
// server, but a plain static host has no idea `/meals/9ed5...-uuid` should
// serve `/meals/[recipeId].html`, so every dynamic-route page 404s directly
// (recipe detail, exercise detail, client detail, workout session, etc).
// Generates a vercel.json with one rewrite per discovered bracket route so
// Vercel maps the real URL to its template file. Static files still resolve
// normally first (Vercel checks the filesystem before rewrites), so this
// can't accidentally shadow a real static page like meals/targets.html.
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

function fixNodeModulesPath() {
  const oldDir = path.join(DIST, 'assets', 'node_modules');
  const newDir = path.join(DIST, 'assets', 'vendor_modules');

  if (!fs.existsSync(oldDir)) {
    console.log('[fix-web-export] no assets/node_modules directory found, skipping');
    return;
  }

  fs.renameSync(oldDir, newDir);
  console.log(`[fix-web-export] renamed ${oldDir} -> ${newDir}`);

  let filesRewritten = 0;
  walk(DIST, (file) => {
    if (!/\.(js|html|css|map|txt|json)$/.test(file)) return;
    const content = fs.readFileSync(file, 'utf8');
    if (!content.includes(OLD_SEGMENT)) return;
    fs.writeFileSync(file, content.split(OLD_SEGMENT).join(NEW_SEGMENT));
    filesRewritten++;
  });
  console.log(`[fix-web-export] rewrote references in ${filesRewritten} file(s)`);
}

function generateDynamicRouteRewrites() {
  const bracketHtmlFiles = [];
  walk(DIST, (file) => {
    if (!file.endsWith('.html')) return;
    if (!file.includes('[')) return;
    // Skip the duplicate (tabs)/... tree -- Expo also exports every route
    // under its route-group path, but a browser never actually requests
    // that; only the flattened path (without the group segment) is real.
    if (file.includes('(tabs)')) return;
    bracketHtmlFiles.push(file);
  });

  const rewrites = bracketHtmlFiles.map((file, index) => {
    const relative = path.relative(DIST, file).split(path.sep).join('/');
    const segments = relative.replace(/\.html$/, '').split('/');
    const source =
      '/' +
      segments
        .map((seg, segIndex) => (/^\[.+\]$/.test(seg) ? `:dyn${index}_${segIndex}` : seg))
        .join('/');
    return { source, destination: '/' + relative };
  });

  const vercelConfig = { rewrites };
  fs.writeFileSync(path.join(DIST, 'vercel.json'), JSON.stringify(vercelConfig, null, 2));
  console.log(
    `[fix-web-export] wrote dist/vercel.json with ${rewrites.length} dynamic-route rewrite(s)`,
  );
}

function main() {
  fixNodeModulesPath();
  generateDynamicRouteRewrites();
}

main();
