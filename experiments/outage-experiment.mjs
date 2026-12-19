import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const lab = path.resolve(process.env.LAB_TV1_DIR ?? path.join(here, '../../HUST-SSO-LAB'));
const docker = process.env.LAB_DOCKER ?? 'docker';
const dockerContext = process.env.LAB_DOCKER_CONTEXT ?? 'desktop-linux';
const chromePath = process.env.LAB_CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const project = 'hust-sso-lab';
const issuer = 'https://idp.hust-sso.test/realms/hust-sso-lab';
const discoveryUrl = issuer + '/.well-known/openid-configuration';
const jwksUrl = issuer + '/protocol/openid-connect/certs';
const requestTimeoutMs = 12_000;
const apps = [
  ['student-portal', 'student', '/api/profile', 8444],
  ['elearning', 'elearning', '/api/courses', 8445],
  ['digital-library', 'library', '/api/books', 8446],
].map(([id, host, api, port]) => {
  const origin = 'https://' + host + '.hust-sso.test';
  return { id, origin, api, baseline: origin + ':' + port };
});

async function until(check, timeoutMs, stepMs = 150) {
  const deadline = performance.now() + timeoutMs;
  while (performance.now() < deadline) {
    const value = await check();
    if (value) return value;
    await delay(stepMs);
  }
  throw new Error('condition_timeout');
}

function control(args) {
  return execFileSync(docker, ['--context', dockerContext, ...args], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 15_000, windowsHide: true,
  }).trim();
}

function parentAlive(pid) {
  try { process.kill(pid, 0); return true; }
  catch (error) { return error.code === 'EPERM'; }
}

async function restore(container) {
  await until(() => {
    try { control(['start', container]); return true; }
    catch { return false; }
  }, 35_000, 1000);
  await until(() => control(['inspect', '--format', '{{.State.Health.Status}}', container]) === 'healthy', 90_000, 1000);
}

async function watchdog(container, parentPid, statusFile) {
  assert.match(container, /^[a-f0-9]{64}$/);
  process.send?.('ready');
  const deadline = performance.now() + 270_000;
  while (parentAlive(parentPid) && performance.now() < deadline) await delay(1000);
  let status = 'healthy';
  try { await restore(container); }
  catch { status = 'recovery_failed'; }
  fs.writeFileSync(statusFile, JSON.stringify({ status, observedAtUtc: new Date().toISOString() }) + '\n', { flag: 'wx' });
}

async function browser() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'hust-04c-outage-'));
  const child = spawn(chromePath, [
    '--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
    '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank',
  ], { stdio: 'ignore', windowsHide: true });
  let ws;
  const pending = new Map();
  let spawnFailed = false;
  child.on('error', () => { spawnFailed = true; });
  async function close() {
    if (child.pid && child.exitCode === null && child.signalCode === null) {
      const exited = once(child, 'exit', { signal: AbortSignal.timeout(8000) });
      if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ id: -1, method: 'Browser.close' }));
      else child.kill();
      await exited.catch(() => {});
      if (child.exitCode === null && child.signalCode === null) child.kill();
    }
    ws?.close();
    if (path.dirname(fs.realpathSync(profile)) === fs.realpathSync(os.tmpdir())) {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    }
  }
  try {
    const [port, endpoint] = await until(() => {
      if (spawnFailed || child.exitCode !== null) throw new Error('chrome_launch_failed');
      try { return fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').trim().split(/\r?\n/); }
      catch { return null; }
    }, 12_000);
    ws = new WebSocket('ws://127.0.0.1:' + port + endpoint);
    await once(ws, 'open', { signal: AbortSignal.timeout(5000) });
    let id = 0;
    ws.addEventListener('message', event => {
      const message = JSON.parse(event.data);
      pending.get(message.id)?.(message);
    });
    const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
      const requestId = ++id;
      const timeout = setTimeout(() => {
        pending.delete(requestId);
        reject(new Error('cdp_timeout'));
      }, requestTimeoutMs);
      pending.set(requestId, message => {
        clearTimeout(timeout);
        pending.delete(requestId);
        if (message.error) reject(new Error('cdp_command_failed'));
        else resolve(message.result);
      });
      ws.send(JSON.stringify({ id: requestId, method, params, sessionId }));
    });
    return {
      close,
      async tab() {
        const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
        const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
        return {
          go: url => send('Page.navigate', { url }, sessionId),
          async eval(expression) {
            const reply = await send('Runtime.evaluate', {
              expression, returnByValue: true, awaitPromise: true, userGesture: true,
            }, sessionId);
            return reply.exceptionDetails ? null : reply.result?.value;
          },
        };
      },
    };
  } catch (error) {
    await close();
    throw error;
  }
}

function httpsStatus(url, read = false) {
  const started = performance.now();
  return new Promise((resolve, reject) => {
    const request = https.get(url, {
      ca: fs.readFileSync(path.join(lab, 'secrets/tls/lab-ca.crt')),
      signal: AbortSignal.timeout(requestTimeoutMs),
    }, response => {
      let body = '';
      if (read) {
        response.setEncoding('utf8');
        response.on('data', chunk => { body += chunk; });
      } else response.resume();
      response.on('error', reject);
      response.on('end', () => resolve({
        status: response.statusCode,
        elapsedMs: Math.round(performance.now() - started),
        location: response.headers.location,
        body,
      }));
    });
    request.on('error', reject);
  });
}

async function issuerHealth() {
  const [discovery, jwks] = await Promise.all([httpsStatus(discoveryUrl, true), httpsStatus(jwksUrl, true)]);
  assert.equal(discovery.status, 200);
  assert.equal(jwks.status, 200);
  const metadata = JSON.parse(discovery.body);
  assert.equal(metadata.issuer, issuer);
  assert.equal(metadata.jwks_uri, jwksUrl);
  assert.ok(JSON.parse(jwks.body).keys.length > 0);
  return { discoveryStatus: discovery.status, jwksStatus: jwks.status };
}

async function freshLoginDuringOutage() {
  const started = performance.now();
  let url = apps[0].origin + '/login';
  const steps = [];
  for (let i = 0; i < 4; i++) {
    const service = new URL(url).origin === apps[0].origin ? 'student-portal' : 'idp';
    let result;
    try {
      result = await httpsStatus(url);
    } catch (error) {
      steps.push({ service, status: null, error: error.code === 'ABORT_ERR' ? 'request_deadline' : 'network_error' });
      break;
    }
    steps.push({ service, status: result.status });
    if (result.status < 300 || result.status >= 400 || !result.location) break;
    const next = new URL(result.location, url);
    assert.ok(next.origin === apps[0].origin || next.origin === new URL(issuer).origin);
    url = next.href;
  }
  return { steps, elapsedMs: Math.round(performance.now() - started) };
}

async function api(tab, route) {
  const started = performance.now();
  const result = await tab.eval(`(async () => {
    const started = performance.now();
    const response = await fetch(${JSON.stringify(route)}, {
      credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(10000),
    });
    const payload = response.status === 503 ? await response.json().catch(() => ({})) : {};
    return { status: response.status, elapsedMs: Math.round(performance.now() - started),
      idpUnavailable: payload.code === 'idp_unavailable' };
  })()`).catch(() => null);
  return result ?? { status: null, elapsedMs: Math.round(performance.now() - started), error: 'browser_request_failed' };
}

function submit(tab, password, form) {
  return tab.eval(`(() => {
    document.querySelector('#username').value = 'lab-student';
    document.querySelector('#password').value = ${JSON.stringify(password)};
    document.querySelector(${JSON.stringify(form)}).requestSubmit();
    return true;
  })()`);
}

async function login(tab, app, origin, password, mode) {
  await tab.go(origin + '/login');
  const form = mode === 'baseline' ? '#baseline-login-form' : '#kc-form-login';
  const state = await until(() => tab.eval(`(() => {
    if (document.querySelector(${JSON.stringify(form)})) return 'form';
    if (location.origin === ${JSON.stringify(origin)} && location.pathname === '/') return 'home';
    return null;
  })()`), 15_000);
  if (state === 'form') assert.equal(await submit(tab, password, form), true);
  await until(() => tab.eval('location.origin === ' + JSON.stringify(origin) + ' && location.pathname === "/"'), 15_000);
  const result = await api(tab, app.api);
  return { ...result, submittedPassword: state === 'form' };
}

async function run() {
  const output = process.env.LAB_EXPERIMENT_OUTAGE ?? path.join(here, 'results/outage_and_recovery.json');
  const preflight = process.argv.includes('--preflight');
  if (!preflight && !process.argv.includes('--approved-local-outage')) throw new Error('explicit_outage_flag_required');
  if (!preflight && fs.existsSync(output)) throw new Error('outage_evidence_already_exists');
  const [container, service, status] = control([
    'inspect', '--format', '{{.Id}} {{index .Config.Labels "com.docker.compose.service"}} {{.State.Health.Status}}',
    project + '-keycloak-1',
  ]).split(/\s+/);
  assert.match(container, /^[a-f0-9]{64}$/);
  assert.equal(service, 'keycloak');
  assert.equal(status, 'healthy');
  const report = { status: 'INCOMPLETE', startedAtUtc: new Date().toISOString(), requestTimeoutMs };
  report.preflight = await issuerHealth();
  const realm = JSON.parse(fs.readFileSync(path.join(lab, 'identity-provider/realm/hust-sso-lab-realm.json')));
  const ttlSeconds = Number(process.env.LAB_ACCESS_TOKEN_TTL_SECONDS ?? realm.accessTokenLifespan);
  assert.ok(Number.isInteger(ttlSeconds) && ttlSeconds >= 45 && ttlSeconds <= 210);
  report.accessTokenTtlReferenceSeconds = ttlSeconds;
  const password = process.env.LAB_STUDENT_PASSWORD ?? fs.readFileSync(path.join(lab, '.env'), 'utf8')
    .match(/^LAB_STUDENT_PASSWORD=(.*)$/m)?.[1]?.trim().replace(/^(['"])(.*)\1$/, '$2');
  assert.ok(password, 'missing_student_fixture');

  const browsers = [];
  let guard;
  let stopAttempted = false;
  let phase = 'browser_setup';
  let interrupted = false;
  const markInterrupted = () => { interrupted = true; };
  process.on('SIGINT', markInterrupted);
  process.on('SIGTERM', markInterrupted);
  const activeTabs = [];
  try {
    const active = await browser();
    browsers.push(active);
    const baseline = await browser();
    browsers.push(baseline);
    const recovery = await browser();
    browsers.push(recovery);
    const baselineTabs = [];
    phase = 'normal_sso_preflight';
    report.beforeOutage = [];
    for (const app of apps) {
      const tab = await active.tab();
      activeTabs.push(tab);
      baselineTabs.push(await baseline.tab());
      const before = await login(tab, app, app.origin, password, 'sso');
      assert.equal(before.status, 200);
      assert.equal(before.submittedPassword, activeTabs.length === 1);
      report.beforeOutage.push({ app: app.id, ...before, authenticatedAtUtc: new Date().toISOString() });
    }
    if (preflight) {
      console.log('Preflight passed: TLS, Discovery, JWKS and normal SSO on all three RPs.');
      return;
    }
    phase = 'arm_recovery';
    if (interrupted) throw new Error('interrupted');
    guard = spawn(process.execPath, [fileURLToPath(import.meta.url), '--watchdog', container, String(process.pid),
      path.resolve(output + '.watchdog.json')], {
      detached: true, windowsHide: true, stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
    });
    const [ready] = await once(guard, 'message', { signal: AbortSignal.timeout(5000) });
    assert.equal(ready, 'ready');
    guard.disconnect();
    guard.unref();
    phase = 'stop_existing_container';
    stopAttempted = true;
    try {
      control(['stop', '--time', '5', container]);
      report.outageStartedAtUtc = new Date().toISOString();
      phase = 'new_login_and_early_protected_requests';
      const [request, ...early] = await Promise.all([
        freshLoginDuringOutage(), ...apps.map((app, i) => api(activeTabs[i], app.api)),
      ]);
      report.newLoginDuringOutage = request;
      report.existingBeforeExpiry = early.map((result, i) => ({ app: apps[i].id, ...result }));
      const failedLogin = request.steps.at(-1);
      assert.equal(failedLogin?.service, 'idp');
      assert.ok([502, 503, 504].includes(failedLogin.status) || failedLogin.error === 'request_deadline');
      assert.ok(early.every(result => result?.status === 200));
      phase = 'independent_baseline_during_outage';
      report.baselineDuringOutage = [];
      for (let i = 0; i < apps.length; i++) {
        const app = apps[i];
        const result = await login(baselineTabs[i], app, app.baseline, password, 'baseline');
        report.baselineDuringOutage.push({ app: app.id, ...result });
        assert.equal(result.status, 200);
        assert.equal(result.submittedPassword, true);
      }
      phase = 'wait_for_observed_expiry';
      // Successful API observation bounds token issuance from above. The RP status endpoint reports ID-token metadata.
      const expiryBound = Math.max(...report.beforeOutage.map(result => Date.parse(result.authenticatedAtUtc))) + ttlSeconds * 1000;
      report.accessTokenExpiryBoundUtc = new Date(expiryBound).toISOString();
      while (!interrupted && Date.now() < expiryBound + 2000) await delay(300);
      if (interrupted) throw new Error('interrupted');
      phase = 'protected_requests_after_expiry';
      const expired = await Promise.all(apps.map((app, i) => api(activeTabs[i], app.api)));
      report.existingAfterExpiry = expired.map((result, i) => ({ app: apps[i].id, ...result }));
      assert.ok(expired.every(result => result?.status === 503 && result.idpUnavailable && result.elapsedMs < requestTimeoutMs));
      report.outageChecksPassed = true;
    } finally {
      await restore(container);
      report.restoredAtUtc = new Date().toISOString();
      guard.kill();
    }
  } catch (error) {
    report.failedPhase = phase;
    report.failure = interrupted ? 'interrupted' : error.code === 'ERR_ASSERTION' ? 'assertion_failed' : 'operation_failed';
  } finally {
    if (stopAttempted && report.restoredAtUtc) {
      try {
        report.recovery = await issuerHealth();
        const app = apps[0];
        report.recovery.newLogin = await login(await browsers[2].tab(), app, app.origin, password, 'sso');
        assert.equal(report.recovery.newLogin.status, 200);
        assert.equal(report.recovery.newLogin.submittedPassword, true);
        report.recovery.existingRpStatuses = await Promise.all(apps.map(async (app, i) => ({
          app: app.id, ...(await api(activeTabs[i], app.api)),
        })));
        assert.ok(report.recovery.existingRpStatuses.every(result => [200, 401].includes(result.status)));
        if (report.outageChecksPassed) report.status = 'PASS';
      } catch {
        report.recoveryFailure = 'recovery_check_failed';
      }
    }
    const cleanup = await Promise.allSettled(browsers.map(value => value.close()));
    if (cleanup.some(result => result.status === 'rejected')) report.browserCleanupFailure = true;
    process.off('SIGINT', markInterrupted);
    process.off('SIGTERM', markInterrupted);
    if (!preflight) fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
    if (report.status !== 'PASS' && (!preflight || report.failedPhase)) {
      console.error('Outage experiment incomplete at ' + (report.failedPhase ?? 'recovery'));
      process.exitCode = 1;
    }
  }
}

const command = process.argv[2];
try {
  if (command === '--watchdog') await watchdog(process.argv[3], Number(process.argv[4]), process.argv[5]);
  else await run();
} catch {
  console.error('Outage command failed during setup or recovery.');
  process.exitCode = 1;
}
