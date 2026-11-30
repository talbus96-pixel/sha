// Bumps CACHE_VERSION in service-worker.js by one (breathe-v46 → breathe-v47), so phones that
// installed the app notice there is a new version and refresh themselves.
// Run after changing any app file:  node tools/bump-version.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const file = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'service-worker.js');
const src = readFileSync(file, 'utf8');
const m = src.match(/CACHE_VERSION\s*=\s*'([^']*?)(\d+)'/);
if (!m) {
    console.error('Could not find CACHE_VERSION in service-worker.js');
    process.exit(1);
}
const next = `${m[1]}${Number(m[2]) + 1}`;
writeFileSync(file, src.replace(m[0], m[0].replace(`${m[1]}${m[2]}`, next)));
console.log(`CACHE_VERSION: ${m[1]}${m[2]} → ${next}`);
