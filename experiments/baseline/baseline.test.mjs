import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  BaselineSessionStore,
  createBaselineAppHandler,
  createPasswordVerifier,
} from './app-core.mjs';

function makeStaticDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'base-static-'));
  fs.writeFileSync(path.join(dir, 'index.html'), '<!doctype html><html><body>OK</body></html>');
  return dir;
}

function startApp(appId, origin, verifier, staticDir) {
  const store = new BaselineSessionStore();
  const handler = createBaselineAppHandler({ appId, origin, verifier, staticDir, store });
  const server = http.createServer((req, res) => void handler(req, res));
  return new Promise(resolve => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}`, store });
    });
  });
}

test('password verifier uses salted scrypt and rejects invalid inputs', () => {
  const v = createPasswordVerifier('synthetic-pass-123');
  assert.equal(v.verify('synthetic-pass-123'), true);
  assert.equal(v.verify('wrong-pass'), false);
  assert.equal(v.verify(''), false);
});

test('baseline login enforces CSRF, validates credentials, rotates session, and isolates sessions across apps', async () => {
  const staticDir = makeStaticDir();
  const v1 = createPasswordVerifier('pass-one');
  const v2 = createPasswordVerifier('pass-two');
  const student = await startApp('student-portal', 'https://student.hust-sso.test:8444', v1, staticDir);
  const elearning = await startApp('elearning', 'https://elearning.hust-sso.test:8445', v2, staticDir);

  try {
    // 1. Protected API returns 401 before login
    const unauth = await fetch(`${student.url}/api/profile`);
    assert.equal(unauth.status, 401);

    // 2. GET /login issues CSRF cookie + form token
    const loginPage = await fetch(`${student.url}/login`);
    assert.equal(loginPage.status, 200);
    const html = await loginPage.text();
    const csrfMatch = /name="_csrf" value="([^"]+)"/.exec(html);
    assert.ok(csrfMatch);
    const loginCookie = loginPage.headers.get('set-cookie').split(';')[0];

    // 3. POST /login missing CSRF -> 403
    const badCsrf = await fetch(`${student.url}/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', cookie: loginCookie },
      body: 'username=lab-student&password=pass-one&_csrf=invalid',
    });
    assert.equal(badCsrf.status, 403);

    // 4. POST /login wrong password -> 401 and no session cookie
    const badPass = await fetch(`${student.url}/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', cookie: loginCookie },
      body: `username=lab-student&password=wrong&_csrf=${encodeURIComponent(csrfMatch[1])}`,
    });
    assert.equal(badPass.status, 401);
    const retryHtml = await badPass.text();
    const retryCsrf = /name="_csrf" value="([^"]+)"/.exec(retryHtml)[1];
    const retryLoginCookie = badPass.headers.get('set-cookie').split(';')[0];

    // 5. POST /login valid password -> 302 + host-only HttpOnly Secure SameSite=Lax cookie
    const goodLogin = await fetch(`${student.url}/login`, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'content-type': 'application/x-www-form-urlencoded', cookie: retryLoginCookie },
      body: `username=lab-student&password=pass-one&_csrf=${encodeURIComponent(retryCsrf)}`,
    });
    assert.equal(goodLogin.status, 302);
    const setCookies = goodLogin.headers.getSetCookie();
    const sessionHeader = setCookies.find(c => c.startsWith('__Host-hust-base-student='));
    assert.ok(sessionHeader);
    assert.ok(sessionHeader.includes('HttpOnly'));
    assert.ok(sessionHeader.includes('Secure'));
    assert.ok(sessionHeader.includes('SameSite=Lax'));
    const sessionCookie = sessionHeader.split(';')[0];

    // 6. Authenticated Student API returns 200; E-Learning rejects Student session cookie (401)
    const profRes = await fetch(`${student.url}/api/profile`, { headers: { cookie: sessionCookie } });
    assert.equal(profRes.status, 200);
    const elUnauth = await fetch(`${elearning.url}/api/courses`, { headers: { cookie: sessionCookie } });
    assert.equal(elUnauth.status, 401);

    // 7. Local logout requires CSRF token and invalidates session
    const sessInfo = await (await fetch(`${student.url}/api/session`, { headers: { cookie: sessionCookie } })).json();
    assert.equal(sessInfo.authenticated, true);
    const logoutForbidden = await fetch(`${student.url}/logout/local`, {
      method: 'POST',
      headers: { cookie: sessionCookie },
    });
    assert.equal(logoutForbidden.status, 403);

    const logoutOk = await fetch(`${student.url}/logout/local`, {
      method: 'POST',
      headers: { cookie: sessionCookie, 'x-csrf-token': sessInfo.csrfToken },
    });
    assert.equal(logoutOk.status, 200);

    const afterLogout = await fetch(`${student.url}/api/profile`, { headers: { cookie: sessionCookie } });
    assert.equal(afterLogout.status, 401);
  } finally {
    student.server.close();
    elearning.server.close();
    fs.rmSync(staticDir, { recursive: true, force: true });
  }
});
