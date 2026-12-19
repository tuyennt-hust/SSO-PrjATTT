import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const lab = path.resolve(process.env.LAB_TV1_DIR ?? path.join(here, '../../HUST-SSO-LAB'));
const CHROME_PATH = process.env.LAB_CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const CONFIG_REF = process.env.LAB_EXPERIMENT_CONFIG_REF;
assert.ok(CONFIG_REF, 'Set LAB_EXPERIMENT_CONFIG_REF to the locally recorded configuration label.');
assert.ok(process.argv[2], 'Usage: node experiments/measure.mjs <new-run-directory>');
const PAIRS = Number(process.env.LAB_EXPERIMENT_PAIRS ?? 6);
const RESULTS_DIR = path.resolve(process.argv[2]);
assert.ok(Number.isSafeInteger(PAIRS) && PAIRS > 0);
fs.mkdirSync(RESULTS_DIR);


const GROUPS = {
  baseline: [
    { app: 'student-portal', origin: 'https://student.hust-sso.test:8444', protectedNeedle: 'Lịch trong kỳ' },
    { app: 'elearning', origin: 'https://elearning.hust-sso.test:8445', protectedNeedle: 'Tiến độ giả lập:', protectedSelector: '.hust-course-list' },
    { app: 'digital-library', origin: 'https://library.hust-sso.test:8446', protectedNeedle: 'OAuth 2 in Action', protectedSelector: 'table tbody' },
  ],
  sso: [
    { app: 'student-portal', origin: 'https://student.hust-sso.test', protectedNeedle: 'Lịch trong kỳ' },
    { app: 'elearning', origin: 'https://elearning.hust-sso.test', protectedNeedle: 'Tiến độ giả lập:', protectedSelector: '.hust-course-list' },
    { app: 'digital-library', origin: 'https://library.hust-sso.test', protectedNeedle: 'OAuth 2 in Action', protectedSelector: 'table tbody' },
  ],
};

function readStudentPassword() {
  if (process.env.LAB_STUDENT_PASSWORD) return process.env.LAB_STUDENT_PASSWORD;
  const env = fs.readFileSync(path.join(lab, '.env'), 'utf8');
  let val = /^LAB_STUDENT_PASSWORD=(.*)$/m.exec(env)?.[1]?.trim() ?? '';
  if (/^(['"]).*\1$/.test(val)) val = val.slice(1, -1);
  if (!val) throw new Error('Missing LAB_STUDENT_PASSWORD in .env');
  return val;
}

const delay = ms => new Promise(r => setTimeout(r, ms));
const nowMs = () => Number(process.hrtime.bigint()) / 1e6;

async function until(check, timeoutMs = 20_000, stepMs = 40) {
  const deadline = nowMs() + timeoutMs;
  while (nowMs() < deadline) {
    const val = await check();
    if (val) return val;
    await delay(stepMs);
  }
  throw new Error('Timed out waiting for condition');
}

async function openCleanBrowser(profilePrefix) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), profilePrefix));
  const chrome = spawn(CHROME_PATH, [
    '--headless=new',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--window-size=1280,800',
    '--remote-debugging-port=0',
    '--user-data-dir=' + profile,
    'about:blank',
  ], { stdio: 'ignore', windowsHide: true });

  let launchError;
  chrome.on('error', error => { launchError = error; });
  let ws;
  async function close() {
    if (chrome.pid && chrome.exitCode === null && chrome.signalCode === null) {
      const exited = once(chrome, 'exit', { signal: AbortSignal.timeout(8000) });
      if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ id: -1, method: 'Browser.close' }));
      else chrome.kill();
      await exited.catch(() => {});
      if (chrome.exitCode === null && chrome.signalCode === null) chrome.kill();
    }
    ws?.close();
    const resolved = fs.realpathSync(profile);
    if (path.dirname(resolved) === fs.realpathSync(os.tmpdir())) {
      fs.rmSync(resolved, { recursive: true, force: true, maxRetries: 8, retryDelay: 200 });
    }
  }

  try {
    const [port, ep] = await until(() => {
      if (launchError || chrome.exitCode !== null) throw new Error('Chrome startup failed');
      try {
        return fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').trim().split(/\r?\n/);
      } catch {
        return null;
      }
    }, 15_000, 100);

    ws = new WebSocket(`ws://127.0.0.1:${port}${ep}`);
    await once(ws, 'open', { signal: AbortSignal.timeout(5000) });

    let next = 0;
    const pending = new Map();
    ws.addEventListener('message', e => {
      const msg = JSON.parse(e.data);
      if (msg.id != null) pending.get(msg.id)?.(msg.result ?? {});
    });
    const cdp = (method, params = {}, sessionId) => new Promise((res, rej) => {
      const id = ++next;
      const t = setTimeout(() => { pending.delete(id); rej(new Error(`CDP timeout: ${method}`)); }, 20_000);
      pending.set(id, data => { clearTimeout(t); pending.delete(id); res(data); });
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });

    const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp('Target.attachToTarget', { targetId, flatten: true });
    await cdp('Page.enable', {}, sessionId);

    return {
      profileName: path.basename(profile),
      go: url => cdp('Page.navigate', { url }, sessionId),
      eval: async expr => {
        const res = await cdp('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true, userGesture: true }, sessionId);
        return res.result?.value;
      },
      close,
    };
  } catch (error) {
    await close();
    throw error;
  }
}

async function runSingleTrial({ group, pairId, trialOrder, runId, password }) {
  let browser;
  try {
    browser = await openCleanBrowser(`hust-exp-${group}-p${pairId}-`);
  } catch {
    for (const target of GROUPS[group]) {
      appendRow({ group, pairId, trialOrder, runId, target, profile: '', outcome: 'FAIL', errorCat: 'browser_startup' });
    }
    return false;
  }
  let passed = true;

  try {
    for (const target of GROUPS[group]) {
      let passwordSubmissions = 0;
      let outcome = 'PASS';
      let errorCat = '';
      let authDuration = 0;
      let accessDuration = 0;
      let stage = 'opening_app';

      try {
        const accessStart = nowMs();
        await browser.go(target.origin);

        // Wait until login trigger button is ready in unauthenticated SPA
        await until(() => browser.eval(`
          location.origin === ${JSON.stringify(target.origin)} &&
          Boolean([...document.querySelectorAll('button,a')].find(el => /đăng nhập/i.test(el.textContent || '')))
        `));

        stage = 'starting_authentication';
        const authStart = nowMs();
        await browser.eval(`(() => {
          const btn = [...document.querySelectorAll('button,a')].find(el => /đăng nhập/i.test(el.textContent || ''));
          btn.click();
          return true;
        })()`);

        // Wait until either login form appears OR OIDC SSO redirects straight back authenticated
        const formOrHome = await until(async () => {
          const state = await browser.eval(`(() => {
            if (document.querySelector('#username') && document.querySelector('#password')) return 'login-form';
            if (location.origin === ${JSON.stringify(target.origin)} && !location.pathname.startsWith('/login') && !location.pathname.startsWith('/oauth2') && Boolean(document.querySelector('.hust-user-summary'))) return 'authenticated';
            return null;
          })()`);
          return state;
        });

        if (formOrHome === 'login-form') {
          stage = 'submitting_password';
          const submitted = await browser.eval(`(() => {
            document.querySelector('#username').value = 'lab-student';
            document.querySelector('#password').value = ${JSON.stringify(password)};
            const form = document.querySelector('#baseline-login-form, #kc-form-login');
            form.requestSubmit();
            return true;
          })()`);
          assert.equal(submitted, true);
          passwordSubmissions = 1;
        }

        stage = 'confirming_authenticated_session';
        // Wait until returned to RP origin AND authenticated UI is present
        await until(() => browser.eval(`
          location.origin === ${JSON.stringify(target.origin)} &&
          !location.pathname.startsWith('/login') &&
          !location.pathname.startsWith('/oauth2') &&
          Boolean(document.querySelector('.hust-user-summary'))
        `));
        const authEnd = nowMs();
        authDuration = Number((authEnd - authStart).toFixed(2));

        stage = 'waiting_for_protected_content';
        // Wait until first protected academic content renders in DOM
        await until(() => browser.eval(`
          Boolean(document.querySelector('.hust-user-summary')) &&
          Boolean(document.querySelector(${JSON.stringify(target.protectedSelector ?? 'body')})
            ?.innerText.includes(${JSON.stringify(target.protectedNeedle)}))
        `));
        const accessEnd = nowMs();
        accessDuration = Number((accessEnd - accessStart).toFixed(2));
      } catch {
        outcome = 'FAIL';
        errorCat = stage;
        passed = false;
      }
      appendRow({ group, pairId, trialOrder, runId, target, profile: browser.profileName,
        passwordSubmissions, authDuration, accessDuration, outcome, errorCat });
    }
  } finally {
    await browser.close();
  }
  return passed;
}

const headers = [
  'run_id', 'group', 'pair_id', 'trial_order', 'execution_mode', 'app', 'profile',
  'password_submissions', 'auth_duration_ms', 'access_duration_ms', 'outcome',
  'config_ref', 'error', 'evidence_id',
];
const files = {
  warmup: path.join(RESULTS_DIR, 'warmup.csv'),
  timed: path.join(RESULTS_DIR, 'baseline_vs_sso.csv'),
};
for (const file of Object.values(files)) fs.writeFileSync(file, headers.join(',') + '\n', { flag: 'wx' });

function appendRow({ group, pairId, trialOrder, runId, target, profile, passwordSubmissions, authDuration,
  accessDuration, outcome, errorCat }) {
  const values = [runId, group, pairId, trialOrder, 'automated_chrome_cdp', target.app,
    profile, passwordSubmissions, authDuration, accessDuration, outcome, CONFIG_REF, errorCat, 'EV-04C-' + runId];
  fs.appendFileSync(pairId === 0 ? files.warmup : files.timed,
    values.map(value => JSON.stringify(value ?? '')).join(',') + '\n');
}

const password = readStudentPassword();
for (const group of ['baseline', 'sso']) {
  const passed = await runSingleTrial({ group, pairId: 0, trialOrder: 'warmup',
    runId: 'WARMUP-' + group.toUpperCase(), password });
  assert.ok(passed, 'Warm-up failed. See warmup.csv.');
}
for (let pair = 1; pair <= PAIRS; pair++) {
  const order = pair % 2 === 1 ? ['baseline', 'sso'] : ['sso', 'baseline'];
  for (const group of order) {
    const runId = 'P' + String(pair).padStart(2, '0') + '-' + group.toUpperCase();
    console.log('Executing ' + runId);
    await runSingleTrial({ group, pairId: pair, trialOrder: order[0] + '-first', runId, password });
  }
}
