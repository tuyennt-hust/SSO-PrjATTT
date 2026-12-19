import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const lab = path.resolve(process.env.LAB_TV1_DIR ?? path.join(here, '../../HUST-SSO-LAB'));
assert.ok(process.argv[2], 'Usage: node experiments/logout-and-offline-jwt.mjs <new-output-file>');
const output = path.resolve(process.argv[2]);
assert.ok(!fs.existsSync(output), 'Output already exists. Choose a new path.');
const CHROME_PATH = process.env.LAB_CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const BASELINE_ORIGINS = [
  'https://student.hust-sso.test:8444',
  'https://elearning.hust-sso.test:8445',
  'https://library.hust-sso.test:8446',
];
const SSO_ORIGINS = [
  'https://student.hust-sso.test',
  'https://elearning.hust-sso.test',
  'https://library.hust-sso.test',
];

function readStudentPassword() {
  if (process.env.LAB_STUDENT_PASSWORD) return process.env.LAB_STUDENT_PASSWORD;
  const env = fs.readFileSync(path.join(lab, '.env'), 'utf8');
  let val = /^LAB_STUDENT_PASSWORD=(.*)$/m.exec(env)?.[1]?.trim() ?? '';
  if (/^(['"]).*\1$/.test(val)) val = val.slice(1, -1);
  return val;
}

const delay = ms => new Promise(r => setTimeout(r, ms));
async function until(check, timeoutMs = 20_000, stepMs = 100) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const v = await check();
    if (v) return v;
    await delay(stepMs);
  }
  throw new Error('Timed out');
}

async function openBrowser(name) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), name));
  const chrome = spawn(CHROME_PATH, [
    '--headless=new', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank',
  ], { stdio: 'ignore', windowsHide: true });

  const [port, ep] = await until(() => {
    try { return fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').trim().split(/\r?\n/); }
    catch { return null; }
  });
  const ws = new WebSocket(`ws://127.0.0.1:${port}${ep}`);
  await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', rej, { once: true }); });
  let id = 0; const pending = new Map();
  ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id != null) pending.get(m.id)?.(m.result ?? {}); });
  const cdp = (method, params = {}, sessionId) => new Promise((res, rej) => {
    const i = ++id; const t = setTimeout(() => { pending.delete(i); rej(new Error('timeout ' + method)); }, 20_000);
    pending.set(i, d => { clearTimeout(t); pending.delete(i); res(d); });
    ws.send(JSON.stringify({ id: i, method, params, sessionId }));
  });
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp('Target.attachToTarget', { targetId, flatten: true });
  await cdp('Page.enable', {}, sessionId);

  return {
    go: u => cdp('Page.navigate', { url: u }, sessionId),
    eval: expr => cdp('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true, userGesture: true }, sessionId).then(r => r.result?.value),
    async cookieAttributes() {
      const { cookies } = await cdp('Network.getAllCookies', {}, sessionId);
      return cookies.filter(cookie => /^__Host-hust-(?:base-)?(?:student|elearning|library)$/.test(cookie.name))
        .map(({ name, domain, path, secure, httpOnly, sameSite }) => ({ name, domain, path, secure, httpOnly, sameSite }));
    },
    async close() {
      try { ws.close(); } catch {}
      try { chrome.kill(); } catch {}
      await delay(300);
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 4 });
    },
  };
}

function signSyntheticRs256(payload, privateKey) {
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.sign('RSA-SHA256', Buffer.from(`${header}.${body}`), privateKey).toString('base64url');
  return `${header}.${body}.${sig}`;
}

function verifySyntheticRs256Offline(token, publicKey, nowSec) {
  const parts = token.split('.');
  if (parts.length !== 3) return { valid: false, reason: 'malformed_jwt' };
  const okSig = crypto.verify('RSA-SHA256', Buffer.from(`${parts[0]}.${parts[1]}`), publicKey, Buffer.from(parts[2], 'base64url'));
  if (!okSig) return { valid: false, reason: 'invalid_signature' };
  const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  if (typeof claims.exp !== 'number' || nowSec >= claims.exp) {
    return { valid: false, reason: 'token_expired', exp: claims.exp };
  }
  return { valid: true, reason: 'valid_signature_and_unexpired', exp: claims.exp };
}

(async () => {
  const password = readStudentPassword();
  const report = { recordedAtUtc: new Date().toISOString(), trials: {} };

  // 1. Baseline session isolation & independent logout
  const baseBrowser = await openBrowser('hust-base-logout-');
  try {
    // Sign into Student Portal only -> verify E-Learning and Digital Library stay 401
    await baseBrowser.go(BASELINE_ORIGINS[0] + '/login');
    await until(() => baseBrowser.eval('Boolean(document.querySelector("#baseline-login-form"))'));
    await baseBrowser.eval(`(() => { document.querySelector('#username').value='lab-student'; document.querySelector('#password').value=${JSON.stringify(password)}; document.querySelector('#baseline-login-form').requestSubmit(); return true; })()`);
    await until(() => baseBrowser.eval('location.origin === ' + JSON.stringify(BASELINE_ORIGINS[0]) + ' && Boolean(document.querySelector(".hust-user-summary"))'));

    const isoCheck = {};
    for (const [idx, orig] of BASELINE_ORIGINS.entries()) {
      const apiPath = idx === 0 ? '/api/profile' : idx === 1 ? '/api/courses' : '/api/books';
      await baseBrowser.go(orig);
      await until(() => baseBrowser.eval('location.origin === ' + JSON.stringify(orig)));
      isoCheck[orig] = await baseBrowser.eval(`fetch('${apiPath}', {credentials:'include',cache:'no-store'}).then(r=>r.status)`);
    }
    assert.deepEqual(Object.values(isoCheck), [200, 401, 401]);

    // Sign into E-Learning and Digital Library independently too
    for (const orig of BASELINE_ORIGINS.slice(1)) {
      await baseBrowser.go(orig + '/login');
      await until(() => baseBrowser.eval('Boolean(document.querySelector("#baseline-login-form"))'));
      await baseBrowser.eval(`(() => { document.querySelector('#username').value='lab-student'; document.querySelector('#password').value=${JSON.stringify(password)}; document.querySelector('#baseline-login-form').requestSubmit(); return true; })()`);
      await until(() => baseBrowser.eval('location.origin === ' + JSON.stringify(orig) + ' && Boolean(document.querySelector(".hust-user-summary"))'));
    }

    const baselineOnly = [];
    for (const origin of SSO_ORIGINS) {
      await baseBrowser.go(origin);
      await until(() => baseBrowser.eval('location.origin === ' + JSON.stringify(origin)));
      baselineOnly.push(await baseBrowser.eval("fetch('/api/session', {cache:'no-store'}).then(r=>r.status)"));
    }
    assert.deepEqual(baselineOnly, [401, 401, 401]);

    // Independent logout on Student Portal -> Student becomes 401, E-Learning & Library remain 200
    await baseBrowser.go(BASELINE_ORIGINS[0]);
    await until(() => baseBrowser.eval('Boolean(document.querySelector(".hust-user-summary"))'));
    const baselineCsrf = await baseBrowser.eval("fetch('/logout/local', {method:'POST'}).then(r=>r.status)");
    assert.equal(baselineCsrf, 403);
    const t0 = Date.now();
    await baseBrowser.eval(`(async () => {
      const s = await fetch('/api/session', {credentials:'include'}).then(r=>r.json());
      const r = await fetch('/logout/local', {method:'POST', credentials:'include', headers:{'X-CSRF-TOKEN': s.csrfToken}});
      return r.status;
    })()`);
    const logoutMs = Date.now() - t0;

    const afterLogout = {};
    for (const [idx, orig] of BASELINE_ORIGINS.entries()) {
      const apiPath = idx === 0 ? '/api/profile' : idx === 1 ? '/api/courses' : '/api/books';
      await baseBrowser.go(orig);
      await until(() => baseBrowser.eval('location.origin === ' + JSON.stringify(orig)));
      afterLogout[orig] = await baseBrowser.eval(`fetch('${apiPath}', {credentials:'include',cache:'no-store'}).then(r=>r.status)`);
    }
    assert.deepEqual(Object.values(afterLogout), [401, 200, 200]);

    report.trials.baselineIsolationAndLogout = {
      status: 'PASS',
      afterSingleAppLoginStatuses: isoCheck,
      afterStudentIndependentLogoutStatuses: afterLogout,
      logoutDurationMs: logoutMs,
    };

    // Keep the baseline cookies in this same browser profile for the SSO checks.
    const ssoBrowser = baseBrowser;
    // Login across all 3 SSO RPs
    for (let i = 0; i < SSO_ORIGINS.length; i++) {
      await ssoBrowser.go(SSO_ORIGINS[i] + '/login');
      if (i === 0) {
        await until(() => ssoBrowser.eval('Boolean(document.querySelector("#kc-form-login"))'));
        await ssoBrowser.eval(`(() => { document.querySelector('#username').value='lab-student'; document.querySelector('#password').value=${JSON.stringify(password)}; document.querySelector('#kc-form-login').requestSubmit(); return true; })()`);
      }
      await until(() => ssoBrowser.eval('location.origin === ' + JSON.stringify(SSO_ORIGINS[i]) + ' && !location.pathname.startsWith("/login") && !location.pathname.startsWith("/oauth2")'));
    }

    await ssoBrowser.go(BASELINE_ORIGINS[0]);
    await until(() => ssoBrowser.eval('location.origin === ' + JSON.stringify(BASELINE_ORIGINS[0])));
    const ssoOnlyToBaseline = await ssoBrowser.eval("fetch('/api/session', {cache:'no-store'}).then(r=>r.status)");
    assert.equal(ssoOnlyToBaseline, 401);
    const attributes = await ssoBrowser.cookieAttributes();
    assert.equal(attributes.length, 5);
    for (const cookie of attributes) {
      const host = cookie.name.split('-').at(-1);
      assert.equal(cookie.domain, host + '.hust-sso.test');
      assert.equal(cookie.path, '/');
      assert.equal(cookie.secure, true);
      assert.equal(cookie.httpOnly, true);
      assert.equal(cookie.sameSite, 'Lax');
    }

    // Local logout on Student Portal -> Student 401, E-Learning & Library stay 200
    await ssoBrowser.go(SSO_ORIGINS[0]);
    await until(() => ssoBrowser.eval('Boolean(document.querySelector(".hust-user-summary"))'));
    const ssoCsrf = await ssoBrowser.eval("fetch('/logout/local', {method:'POST'}).then(r=>r.status)");
    assert.equal(ssoCsrf, 403);
    const localStart = Date.now();
    await ssoBrowser.eval(`(async () => {
      const s = await fetch('/api/session', {credentials:'include'}).then(r=>r.json());
      await fetch('/logout/local', {method:'POST', credentials:'include', headers:{'X-CSRF-TOKEN': s.csrfToken}});
      return true;
    })()`);
    const localLogoutMs = Date.now() - localStart;

    const afterLocal = {};
    for (const [idx, orig] of SSO_ORIGINS.entries()) {
      const apiPath = idx === 0 ? '/api/profile' : idx === 1 ? '/api/courses' : '/api/books';
      await ssoBrowser.go(orig);
      await until(() => ssoBrowser.eval('location.origin === ' + JSON.stringify(orig)));
      afterLocal[orig] = await ssoBrowser.eval(`fetch('${apiPath}', {credentials:'include',cache:'no-store'}).then(r=>r.status)`);
    }
    assert.deepEqual(Object.values(afterLocal), [401, 200, 200]);

    // SSO re-entry on Student without re-entering password
    await ssoBrowser.go(SSO_ORIGINS[0] + '/login');
    await until(() => ssoBrowser.eval('location.origin === ' + JSON.stringify(SSO_ORIGINS[0]) + ' && !location.pathname.startsWith("/login") && !location.pathname.startsWith("/oauth2")'));

    // Full SLO from Student Portal
    const sloStart = Date.now();
    await ssoBrowser.eval(`(async () => {
      const s = await fetch('/api/session', {credentials:'include'}).then(r=>r.json());
      const f = document.createElement('form');
      f.method = 'POST'; f.action = '/logout/sso';
      const inp = document.createElement('input');
      inp.type = 'hidden'; inp.name = '_csrf'; inp.value = s.csrfToken;
      f.append(inp); document.body.append(f);
      setTimeout(() => f.submit(), 0);
      return true;
    })()`);
    await until(async () => {
      const atHome = await ssoBrowser.eval('location.origin === ' + JSON.stringify(SSO_ORIGINS[0]) + ' && !location.pathname.startsWith("/login") && !location.pathname.startsWith("/oauth2")');
      if (atHome) return ssoBrowser.eval("fetch('/api/session').then(r => r.status === 401)");
      await ssoBrowser.eval("document.querySelector('#kc-logout,#kc-logout-form button,#kc-logout-form input[type=submit]')?.click()");
      return false;
    });
    const sloMs = Date.now() - sloStart;

    const afterSlo = {};
    for (const [idx, orig] of SSO_ORIGINS.entries()) {
      const apiPath = idx === 0 ? '/api/profile' : idx === 1 ? '/api/courses' : '/api/books';
      await ssoBrowser.go(orig);
      await until(() => ssoBrowser.eval('location.origin === ' + JSON.stringify(orig)));
      afterSlo[orig] = await ssoBrowser.eval(`fetch('${apiPath}', {credentials:'include',cache:'no-store'}).then(r=>r.status)`);
    }
    assert.deepEqual(Object.values(afterSlo), [401, 401, 401]);
    const baselineAfterSlo = [];
    for (const origin of BASELINE_ORIGINS) {
      await ssoBrowser.go(origin);
      await until(() => ssoBrowser.eval('location.origin === ' + JSON.stringify(origin)));
      baselineAfterSlo.push(await ssoBrowser.eval("fetch('/api/session', {cache:'no-store'}).then(r=>r.status)"));
    }
    assert.deepEqual(baselineAfterSlo, [401, 200, 200]);
    report.trials.sameProfile = { baselineOnlyToSso: baselineOnly, ssoOnlyToBaseline,
      baselineAfterSlo, missingCsrf: { baseline: baselineCsrf, sso: ssoCsrf }, attributes };

    // Isolated offline JWT validator fixture vs live SLO-invalidated RP session (no raw lab tokens)
    const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    const nowSec = Math.floor(Date.now() / 1000);
    const unexpiredJwt = signSyntheticRs256({ iss: 'synthetic-lab-fixture', sub: 'synthetic-user', aud: 'student-portal', iat: nowSec - 10, exp: nowSec + 170 }, privateKey);
    const expiredJwt = signSyntheticRs256({ iss: 'synthetic-lab-fixture', sub: 'synthetic-user', aud: 'student-portal', iat: nowSec - 300, exp: nowSec - 120 }, privateKey);

    const offlineUnexpired = verifySyntheticRs256Offline(unexpiredJwt, publicKey, nowSec);
    const offlineExpired = verifySyntheticRs256Offline(expiredJwt, publicKey, nowSec);
    assert.equal(offlineUnexpired.valid, true);
    assert.equal(offlineExpired.valid, false);

    report.trials.ssoLocalLogout = { status: 'PASS', afterLocalStatuses: afterLocal, durationMs: localLogoutMs };
    report.trials.ssoSingleLogout = { status: 'PASS', afterSloStatuses: afterSlo, durationMs: sloMs };
    report.trials.offlineJwtVsInvalidatedSession = {
      status: 'PASS',
      onlineInvalidatedRpApiStatus: afterSlo[SSO_ORIGINS[0]],
      offlineUnexpiredFixture: offlineUnexpired,
      offlineExpiredFixture: offlineExpired,
      note: 'An isolated RS256 fixture passed before expiration and failed after expiration. The live RP API returned HTTP 401 when probed after SLO.',
    };
  } finally {
    await baseBrowser.close();
  }

  fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(report, null, 2));
})();
