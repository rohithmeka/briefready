// Runs the site on your own computer. Vercel does not use this file.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import * as review from './api/review.js';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const root = join(import.meta.dirname, 'public');

export const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (pathname === '/api/review') {
    if (!review[req.method]) return res.writeHead(405).end();
    let body = '';
    for await (const part of req) if ((body += part).length > 50000) return res.writeHead(413).end();
    const r = await review[req.method](new Request('http://localhost' + req.url, { method: req.method, body: body || undefined }));
    return res.writeHead(r.status, { 'Content-Type': 'application/json' }).end(await r.text());
  }
  try {
    const file = join(root, normalize(pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(root + sep)) throw 0;
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': (types[extname(file)] || 'text/plain') + '; charset=utf-8' }).end(data);
  } catch { res.writeHead(404).end('Not found'); }
});
const port = process.env.PORT || 3000;
if (process.argv[1] === import.meta.filename) server.listen(port, () => console.log('BriefReady is running at http://localhost:' + port));
