// Prova in locale il ripetitore: node diretta/prova.mjs, poi apri la pagina con ?diretta=http://localhost:4683
import { createServer } from 'node:http';
import worker from './worker.js';
createServer(async (q, s) => {
  const r = await worker.fetch(new Request('http://localhost:4683' + q.url, { method: q.method, headers: q.headers.origin ? { origin: q.headers.origin } : {} }));
  s.writeHead(r.status, Object.fromEntries(r.headers)); s.end(await r.text());
}).listen(4683, '127.0.0.1');
