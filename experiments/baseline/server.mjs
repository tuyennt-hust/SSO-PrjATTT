import http from 'node:http';
import { createBaselineAppHandler, createPasswordVerifier } from './app-core.mjs';

const appId = process.env.BASELINE_APP_ID;
const origin = process.env.BASELINE_ORIGIN;
const port = Number(process.env.PORT ?? 8080);
const staticDir = process.env.BASELINE_STATIC_DIR ?? '/app/public';
const rawPassword = process.env.BASELINE_STUDENT_PASSWORD;

const verifier = createPasswordVerifier(rawPassword);
delete process.env.BASELINE_STUDENT_PASSWORD;

const handler = createBaselineAppHandler({ appId, origin, verifier, staticDir });
const server = http.createServer((req, res) => {
  void handler(req, res).catch(() => {
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ error: 'internal_error' }));
    }
  });
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Baseline ${appId} listening on :${port}`);
});
