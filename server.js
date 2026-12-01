#!/usr/bin/env node
// Zero-dependency static server. GET /api/openings lists every *.json file in
// ./openings (recursively), so new files show up on page refresh without
// editing openings/index.json.
//   node server.js            -> http://localhost:8080
//   PORT=3000 node server.js
//   OPENINGS_DIR=/path/to/my/openings node server.js
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OPENINGS_DIR = path.resolve(process.env.OPENINGS_DIR || path.join(ROOT, 'openings'));
const PORT = Number(process.env.PORT) || 8080;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.md': 'text/markdown' };
const SKIP = new Set(['index.json', 'schema.json']);

export async function listOpeningFiles(dir = OPENINGS_DIR, prefix = '') {
  const out = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...await listOpeningFiles(path.join(dir, entry.name), rel));
    else if (entry.name.endsWith('.json') && !SKIP.has(entry.name)) out.push(rel);
  }
  return out.sort();
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://localhost');
  let pathname = decodeURIComponent(url.pathname);

  if (pathname === '/api/openings') {
    const files = await listOpeningFiles();
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    res.end(JSON.stringify({ files }));
    return;
  }

  if (pathname === '/') pathname = '/index.html';
  const base = pathname.startsWith('/openings/') ? OPENINGS_DIR : ROOT;
  const rel = pathname.startsWith('/openings/') ? pathname.slice('/openings/'.length) : pathname.slice(1);
  const file = path.resolve(base, rel);
  if (!file.startsWith(base + path.sep)) { res.writeHead(403).end('Forbidden'); return; }
  try {
    const data = await fs.readFile(file);
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(data);
  } catch {
    res.writeHead(404).end('Not found');
  }
}

export function createServer() {
  return http.createServer((req, res) => handle(req, res).catch((e) => { res.writeHead(500).end(String(e)); }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  createServer().listen(PORT, () => console.log(`Opening Trainer: http://localhost:${PORT}  (openings from ${OPENINGS_DIR})`));
}
