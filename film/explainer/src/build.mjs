// Builds the root composition index.html from src/template.html for one format:
//   node src/build.mjs square     -> 1080×1080 (the main film; the default)
//   node src/build.mjs vertical   -> 1080×1920 (Reels / Status: same timeline, its own layout, see LAYOUT in the template)
// A HyperFrames project has exactly one root composition, so the two formats are built into index.html in turn
// (src/render.sh renders square, then vertical, then rebuilds square).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const format = process.argv[2] || 'square';
const sizes = { square: [1080, 1080], vertical: [1080, 1920] };
if (!sizes[format]) { console.error('format: square | vertical'); process.exit(1); }
const [W, H] = sizes[format];
const tpl = fs.readFileSync(path.join(root, 'src/template.html'), 'utf8');
const out = tpl.replaceAll('{{FORMAT}}', format).replaceAll('{{W}}', String(W)).replaceAll('{{H}}', String(H));
fs.writeFileSync(path.join(root, 'index.html'), out);
console.log(`index.html <- ${format} ${W}×${H}`);
