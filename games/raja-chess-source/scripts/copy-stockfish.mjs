import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'node_modules', 'stockfish.js');
const destDir = path.join(rootDir, 'public', 'stockfish');

if (!fs.existsSync(srcDir)) {
  console.warn('[copy-stockfish] stockfish.js package not found yet, skipping.');
  process.exit(0);
}

fs.mkdirSync(destDir, { recursive: true });

const filesToCopy = ['stockfish.js', 'stockfish.wasm', 'stockfish.wasm.js'];
let copied = 0;

for (const file of filesToCopy) {
  const from = path.join(srcDir, file);
  const to = path.join(destDir, file);
  if (fs.existsSync(from)) {
    fs.copyFileSync(from, to);
    copied++;
  }
}

console.log(`[copy-stockfish] Copied ${copied} Stockfish engine files to public/stockfish/`);
