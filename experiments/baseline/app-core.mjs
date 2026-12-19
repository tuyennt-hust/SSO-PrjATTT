import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
};

const APP_LABELS = {
  'student-portal': {
    name: 'Student Portal',
    subtitle: 'Đăng nhập độc lập (Baseline · Tài khoản giả lập)',
    cookieName: '__Host-hust-base-student',
  },
  elearning: {
    name: 'E-Learning',
    subtitle: 'Đăng nhập độc lập (Baseline · Tài khoản giả lập)',
    cookieName: '__Host-hust-base-elearning',
  },
  'digital-library': {
    name: 'Digital Library',
    subtitle: 'Đăng nhập độc lập (Baseline · Tài khoản giả lập)',
    cookieName: '__Host-hust-base-library',
  },
};

export function createPasswordVerifier(plainPassword) {
  if (!plainPassword || typeof plainPassword !== 'string') {
    throw new Error('Baseline synthetic password must be a non-empty string.');
  }
  const salt = crypto.randomBytes(16);
  const expectedHash = crypto.scryptSync(plainPassword, salt, 64, SCRYPT_OPTIONS);
  return {
    verify(candidate) {
      if (typeof candidate !== 'string' || candidate.length === 0) {
        return false;
      }
      const derived = crypto.scryptSync(candidate, salt, 64, SCRYPT_OPTIONS);
      return crypto.timingSafeEqual(derived, expectedHash);
    },
  };
}

export function timingSafeStringEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function parseCookies(cookieHeader) {
  const result = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    result[key] = val;
  }
  return result;
}

export class BaselineSessionStore {
  constructor(ttlSeconds = 2700, idleSeconds = 900) {
    this.ttlMs = ttlSeconds * 1000;
    this.idleMs = idleSeconds * 1000;
    this.sessions = new Map();
  }

  create(user, now = Date.now()) {
    const sid = crypto.randomBytes(32).toString('base64url');
    const csrfToken = crypto.randomBytes(24).toString('base64url');
    const record = {
      sid,
      csrfToken,
      user,
      createdAt: now,
      lastSeenAt: now,
      absoluteExpiresAt: now + this.ttlMs,
    };
    this.sessions.set(sid, record);
    return record;
  }

  getValid(sid, now = Date.now(), touch = true) {
    if (!sid) return null;
    const record = this.sessions.get(sid);
    if (!record) return null;
    if (now >= record.absoluteExpiresAt || now - record.lastSeenAt >= this.idleMs) {
      this.sessions.delete(sid);
      return null;
    }
    if (touch) {
      record.lastSeenAt = now;
    }
    return record;
  }

  destroy(sid) {
    if (!sid) return false;
    return this.sessions.delete(sid);
  }
}

export function getFixtures(appId, origin) {
  if (appId === 'student-portal') {
    return {
      account: {
        username: 'lab-student',
        displayName: 'Nguyễn Minh Hoàng (Giả lập)',
        role: 'STUDENT',
        roles: ['STUDENT'],
        appOrigin: origin,
      },
      profile: {
        studentId: 'SV-SIM-20229901',
        fullName: 'Nguyễn Minh Hoàng (Giả lập)',
        email: 'lab-student@lab.hust-sso.test',
        faculty: 'Trường CNTT & TT (Mô phỏng)',
        program: 'Kỹ thuật Phần mềm (Giả lập)',
        cpa: 3.48,
        earnedCredits: 96,
        totalCredits: 132,
        semester: '2026.1 (Giả lập)',
      },
      grades: [
        { code: 'IT4015', titleVi: 'Nhập môn An toàn thông tin', credits: 3, midtermSynthetic: 8.5, finalSynthetic: 9.0, letterSynthetic: 'A' },
        { code: 'IT3080', titleVi: 'Mạng máy tính', credits: 3, midtermSynthetic: 8.0, finalSynthetic: 8.5, letterSynthetic: 'B+' },
        { code: 'IT3070', titleVi: 'Nguyên lý hệ điều hành', credits: 3, midtermSynthetic: 7.5, finalSynthetic: 8.0, letterSynthetic: 'B' },
        { code: 'IT3020', titleVi: 'Toán rời rạc', credits: 3, midtermSynthetic: 9.0, finalSynthetic: 9.5, letterSynthetic: 'A+' },
        { code: 'JP3110', titleVi: 'Tiếng Nhật chuyên ngành 1', credits: 3, midtermSynthetic: 8.0, finalSynthetic: 8.5, letterSynthetic: 'B+' },
      ],
      schedule: [
        { day: 'Thứ Hai', timeRange: '08:25 – 10:05', courseCode: 'IT4015', courseTitle: 'Nhập môn An toàn thông tin', roomSynthetic: 'B1-304 (Giả lập)' },
        { day: 'Thứ Ba', timeRange: '12:30 – 14:55', courseCode: 'IT3080', courseTitle: 'Mạng máy tính', roomSynthetic: 'D3-201 (Giả lập)' },
        { day: 'Thứ Tư', timeRange: '09:20 – 11:45', courseCode: 'IT4082', courseTitle: 'Kỹ thuật phần mềm', roomSynthetic: 'TC-405 (Giả lập)' },
        { day: 'Thứ Năm', timeRange: '14:10 – 16:40', courseCode: 'JP3110', courseTitle: 'Tiếng Nhật chuyên ngành 1', roomSynthetic: 'D6-102 (Giả lập)' },
      ],
    };
  }
  if (appId === 'elearning') {
    return {
      courses: [
        { code: 'IT4015', titleVi: 'Nhập môn An toàn thông tin', credits: 3, department: 'SoICT', semester: '2026.1 (Giả lập)', syntheticProgressPct: 78, syntheticInstructor: 'TS. Trần Quốc Việt (Giả lập)', nextDeadlineLabel: 'Báo cáo OIDC Threat Model · Thứ Sáu' },
        { code: 'IT3080', titleVi: 'Mạng máy tính', credits: 3, department: 'SoICT', semester: '2026.1 (Giả lập)', syntheticProgressPct: 65, syntheticInstructor: 'ThS. Phạm Lan Anh (Giả lập)', nextDeadlineLabel: 'Bài tập TLS Handshake · Thứ Ba' },
        { code: 'IT3070', titleVi: 'Nguyên lý hệ điều hành', credits: 3, department: 'SoICT', semester: '2026.1 (Giả lập)', syntheticProgressPct: 84, syntheticInstructor: 'TS. Lê Hải Nam (Giả lập)', nextDeadlineLabel: 'Lab Process Isolation · Đã nộp (Giả lập)' },
        { code: 'IT4240', titleVi: 'Quản trị dự án công nghệ thông tin', credits: 3, department: 'SoICT', semester: '2026.1 (Giả lập)', syntheticProgressPct: 54, syntheticInstructor: 'TS. Trần Quốc Việt (Giả lập)', nextDeadlineLabel: 'Phân tích kiểm soát truy cập RBAC' },
      ],
      materials: [
        { id: 'mat-it4015-01', courseCode: 'IT4015', title: 'Chương 4: Xác thực tập trung với OAuth 2.0 & OIDC', kind: 'PDF Slide (GL)', updatedAt: '2026-12-08' },
        { id: 'mat-it3080-02', courseCode: 'IT3080', title: 'Thực hành TLS 1.3 & X.509 Trust Chain', kind: 'Lab Guide (GL)', updatedAt: '2026-12-05' },
        { id: 'mat-it4240-03', courseCode: 'IT4240', title: 'Mô hình hóa đe dọa STRIDE cho Web BFF', kind: 'Reading (GL)', updatedAt: '2026-12-10' },
      ],
      assignments: [
        { id: 'asg-it4015-01', courseCode: 'IT4015', title: 'Thiết kế luồng Authorization Code + PKCE S256', dueLabel: 'Thứ Sáu · 23:59 (Giả lập)', statusLabel: 'Đang mở (Giả lập)' },
        { id: 'asg-it3080-02', courseCode: 'IT3080', title: 'Phân tích gói tin TLS Handshake', dueLabel: 'Thứ Ba · 18:00 (Giả lập)', statusLabel: 'Đã nộp (Giả lập)' },
      ],
    };
  }
  return {
    books: [
      { id: 'bk-stallings-sec', title: 'Cryptography and Network Security: Principles and Practice', authors: 'William Stallings', publisherYear: 'Pearson · 8th Ed.', courseCode: 'IT4015', accessTier: 'PUBLIC_CATALOG', availabilityLabel: 'Có bản đọc tại chỗ (Mô phỏng)' },
      { id: 'bk-kurose-net', title: 'Computer Networking: A Top-Down Approach', authors: 'James F. Kurose, Keith W. Ross', publisherYear: 'Pearson · 8th Ed.', courseCode: 'IT3080', accessTier: 'PUBLIC_CATALOG', availabilityLabel: 'Có bản đọc số (Mô phỏng)' },
      { id: 'bk-silberschatz-os', title: 'Operating System Concepts', authors: 'Abraham Silberschatz, Peter B. Galvin, Greg Gagne', publisherYear: 'Wiley · 10th Ed.', courseCode: 'IT3070', accessTier: 'PUBLIC_CATALOG', availabilityLabel: 'Có bản đọc tại chỗ (Mô phỏng)' },
      { id: 'bk-richer-oauth', title: 'OAuth 2 in Action', authors: 'Justin Richer, Antonio Sanso', publisherYear: 'Manning · 2017', courseCode: 'IT4240', accessTier: 'TEACHING_RESOURCE', availabilityLabel: 'Tài liệu giảng dạy (TEACHER/ADMIN)' },
      { id: 'bk-nist-800-63', title: 'NIST Special Publication 800-63B: Digital Identity Guidelines', authors: 'National Institute of Standards and Technology', publisherYear: 'NIST · Public Standard', courseCode: 'IT4015', accessTier: 'RESTRICTED_LAB', availabilityLabel: 'Hồ sơ lab hạn chế (ADMIN)' },
    ],
  };
}

function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function renderLoginHtml({ appId, csrfToken, errorMessage = '', attemptedUsername = '' }) {
  const meta = APP_LABELS[appId];
  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(meta.name)} — Đăng nhập độc lập</title>
  <style>
    :root { --navy: #15283d; --burgundy: #8f1d2c; --neutral: #f5f6f8; --border: #758396; --subtle: #d6dde6; --slate: #475569; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: "Be Vietnam Pro", system-ui, "Segoe UI", sans-serif; background: var(--neutral); color: var(--navy); min-height: 100vh; display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); }
    aside { background: var(--navy); color: #fff; padding: clamp(2rem, 5vw, 5rem); display: grid; align-items: center; }
    .brand { max-width: 26rem; margin-inline: auto; width: 100%; }
    .brand h1 { margin: 0; font-size: clamp(1.75rem, 3vw, 2.75rem); letter-spacing: -0.02em; }
    .brand p { color: #d0dae7; margin: .65rem 0 0; line-height: 1.5; }
    .badge { display: inline-block; margin-top: 1rem; padding: .25rem .6rem; border: 1px solid #415368; border-radius: .25rem; font-size: .8125rem; color: #e2e8f0; }
    main { background: #fff; padding: clamp(2rem, 6vw, 5rem); display: flex; flex-direction: column; justify-content: center; }
    .panel { width: 100%; max-width: 29rem; margin: 0 auto; }
    h2 { margin: 0 0 .5rem; font-size: clamp(1.5rem, 2.4vw, 2.125rem); letter-spacing: -0.02em; }
    .subtitle { margin: 0 0 1.5rem; color: var(--slate); font-size: .9375rem; }
    .alert { border: 1px solid var(--burgundy); background: #fdf2f4; color: #741827; padding: .75rem 1rem; border-radius: .25rem; margin-bottom: 1rem; font-size: .9375rem; }
    .field { margin-bottom: 1.125rem; }
    label { display: block; font-weight: 600; font-size: .875rem; margin-bottom: .375rem; }
    input[type="text"], input[type="password"] { width: 100%; min-height: 2.875rem; padding: .5rem .75rem; background: var(--neutral); border: 1px solid var(--border); border-radius: .25rem; color: var(--navy); font-size: 1rem; font-family: inherit; }
    input[type="text"]:focus-visible, input[type="password"]:focus-visible { outline: 2px solid var(--navy); outline-offset: 2px; border-color: var(--navy); }
    button { width: 100%; min-height: 3rem; border: 0; border-radius: .25rem; background: var(--burgundy); color: #fff; font-weight: 600; font-size: 1rem; font-family: inherit; cursor: pointer; margin-top: .25rem; }
    button:hover { background: #741827; }
    button:focus-visible { outline: 2px solid var(--navy); outline-offset: 2px; }
    .notice { margin-top: 1.5rem; padding-top: 1rem; border-top: 1px solid var(--subtle); color: var(--slate); font-size: .875rem; }
    @media (max-width: 767px) { body { grid-template-columns: 1fr; grid-template-rows: auto 1fr; } }
  </style>
</head>
<body>
  <aside>
    <div class="brand">
      <h1>${escapeHtml(meta.name)}</h1>
      <p>${escapeHtml(meta.subtitle)}</p>
      <span class="badge">HUST SSO Lab · Baseline độc lập</span>
    </div>
  </aside>
  <main>
    <div class="panel">
      <h2>Đăng nhập</h2>
      <p class="subtitle">Xác thực cục bộ riêng cho ${escapeHtml(meta.name)} (không dùng phiên SSO).</p>
      ${errorMessage ? `<div class="alert" role="alert">${escapeHtml(errorMessage)}</div>` : ''}
      <form id="baseline-login-form" method="post" action="/login">
        <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}" />
        <div class="field">
          <label for="username">Tên đăng nhập</label>
          <input id="username" name="username" type="text" autocomplete="username" required autofocus value="${escapeHtml(attemptedUsername)}" />
        </div>
        <div class="field">
          <label for="password">Mật khẩu</label>
          <input id="password" name="password" type="password" autocomplete="current-password" required />
        </div>
        <button id="baseline-submit" type="submit">Đăng nhập</button>
      </form>
      <p class="notice">Chỉ dùng tài khoản giả lập trong phòng lab cục bộ.</p>
    </div>
  </main>
</body>
</html>`;
}

function readBody(req, limitBytes = 16384) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', chunk => {
      total += chunk.length;
      if (total > limitBytes) {
        reject(new Error('Body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function jsonResponse(res, status, payload, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    ...extraHeaders,
  });
  res.end(JSON.stringify(payload));
}

function serveStaticFile(res, staticDir, relPath) {
  let safePath;
  try {
    const root = fs.realpathSync(staticDir);
    safePath = fs.realpathSync(path.resolve(root, relPath));
    const relative = path.relative(root, safePath);
    if (relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)
      || !fs.statSync(safePath).isFile()) {
      res.writeHead(404);
      res.end();
      return;
    }
  } catch {
    res.writeHead(404);
    res.end();
    return;
  }
  const ext = path.extname(safePath).toLowerCase();
  const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
  const cacheControl = relPath.startsWith('assets/') ? 'public, max-age=31536000, immutable' : 'no-cache';
  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': cacheControl,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  });
  const stream = fs.createReadStream(safePath);
  stream.on('error', () => res.destroy());
  stream.pipe(res);
}

export function createBaselineAppHandler({ appId, origin, verifier, staticDir, store = new BaselineSessionStore() }) {
  const meta = APP_LABELS[appId];
  if (!meta) throw new Error(`Unsupported baseline appId: ${appId}`);
  const fixtures = getFixtures(appId, origin);
  const loginCsrfCookie = `${meta.cookieName}-login-csrf`;

  function isAllowedOrigin(req) {
    const reqOrigin = req.headers.origin;
    if (!reqOrigin) return true;
    return reqOrigin === origin;
  }

  return async function handleRequest(req, res) {
    const url = new URL(req.url ?? '/', origin);
    const pathname = url.pathname;
    const cookies = parseCookies(req.headers.cookie);
    const sid = cookies[meta.cookieName];

    if (req.method === 'GET' && pathname === '/actuator/health') {
      return jsonResponse(res, 200, { status: 'UP', mode: 'baseline', app: appId });
    }

    if (req.method === 'GET' && pathname === '/api/session/status') {
      const record = store.getValid(sid, Date.now(), false);
      return jsonResponse(res, 200, {
        app: appId,
        mode: 'baseline',
        status: record ? 'active' : 'inactive',
        observedAt: new Date().toISOString(),
      });
    }

    if (req.method === 'GET' && pathname === '/api/session') {
      const record = store.getValid(sid, Date.now(), false);
      if (!record) {
        return jsonResponse(res, 401, { code: 'unauthorized' });
      }
      return jsonResponse(res, 200, {
        app: appId,
        authenticated: true,
        user: record.user,
        role: record.user.role,
        roles: record.user.roles,
        expiresAt: new Date(record.absoluteExpiresAt).toISOString(),
        csrfToken: record.csrfToken,
        csrfHeaderName: 'X-CSRF-TOKEN',
      });
    }

    if (req.method === 'GET' && pathname === '/login') {
      const loginCsrf = crypto.randomBytes(24).toString('base64url');
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'same-origin',
        'Set-Cookie': `${loginCsrfCookie}=${loginCsrf}; Path=/; HttpOnly; Secure; SameSite=Lax`,
      });
      res.end(renderLoginHtml({ appId, csrfToken: loginCsrf }));
      return;
    }

    if (req.method === 'POST' && pathname === '/login') {
      if (!isAllowedOrigin(req)) {
        return jsonResponse(res, 403, { error: 'forbidden_origin' });
      }
      const raw = await readBody(req);
      const form = new URLSearchParams(raw);
      const formCsrf = form.get('_csrf') ?? '';
      const cookieCsrf = cookies[loginCsrfCookie] ?? '';
      if (!cookieCsrf || !timingSafeStringEqual(formCsrf, cookieCsrf)) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end('CSRF verification failed');
        return;
      }

      const username = (form.get('username') ?? '').trim();
      const password = form.get('password') ?? '';
      if (username !== 'lab-student' || !verifier.verify(password)) {
        const nextCsrf = crypto.randomBytes(24).toString('base64url');
        res.writeHead(401, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
          'X-Frame-Options': 'DENY',
          'Set-Cookie': `${loginCsrfCookie}=${nextCsrf}; Path=/; HttpOnly; Secure; SameSite=Lax`,
        });
        res.end(renderLoginHtml({
          appId,
          csrfToken: nextCsrf,
          errorMessage: 'Tên đăng nhập hoặc mật khẩu không đúng.',
          attemptedUsername: username,
        }));
        return;
      }

      if (sid) store.destroy(sid);
      const record = store.create({
        username: 'lab-student',
        displayName: 'Nguyễn Minh Hoàng (Giả lập)',
        role: 'STUDENT',
        roles: ['STUDENT'],
      });
      res.writeHead(302, {
        Location: '/',
        'Cache-Control': 'no-store',
        'Set-Cookie': [
          `${meta.cookieName}=${record.sid}; Path=/; HttpOnly; Secure; SameSite=Lax`,
          `${loginCsrfCookie}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`,
        ],
      });
      res.end();
      return;
    }

    if (req.method === 'POST' && pathname === '/logout/local') {
      if (!isAllowedOrigin(req)) {
        return jsonResponse(res, 403, { error: 'forbidden_origin' });
      }
      const record = store.getValid(sid, Date.now(), false);
      if (!record) {
        return jsonResponse(res, 401, { code: 'unauthorized' });
      }
      const headerCsrf = String(req.headers['x-csrf-token'] ?? '');
      let formCsrf = '';
      const ctype = String(req.headers['content-type'] ?? '');
      if (ctype.includes('application/x-www-form-urlencoded')) {
        formCsrf = new URLSearchParams(await readBody(req)).get('_csrf') ?? '';
      }
      const submittedCsrf = headerCsrf || formCsrf;
      if (!timingSafeStringEqual(submittedCsrf, record.csrfToken)) {
        return jsonResponse(res, 403, { error: 'invalid_csrf' });
      }
      store.destroy(sid);
      return jsonResponse(
        res,
        200,
        { loggedOut: true, scope: 'local', app: appId },
        { 'Set-Cookie': `${meta.cookieName}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` },
      );
    }

    if (pathname.startsWith('/api/')) {
      const record = store.getValid(sid, Date.now(), true);
      if (!record) {
        return jsonResponse(res, 401, { code: 'unauthorized', message: 'Phiên làm việc đã hết hạn hoặc chưa đăng nhập.' });
      }
      if (appId === 'student-portal') {
        if (pathname === '/api/account') return jsonResponse(res, 200, fixtures.account);
        if (pathname === '/api/profile') return jsonResponse(res, 200, fixtures.profile);
        if (pathname === '/api/grades') return jsonResponse(res, 200, fixtures.grades);
        if (pathname === '/api/schedule') return jsonResponse(res, 200, fixtures.schedule);
      } else if (appId === 'elearning') {
        if (pathname === '/api/courses') return jsonResponse(res, 200, fixtures.courses);
        if (pathname === '/api/materials') return jsonResponse(res, 200, fixtures.materials);
        if (pathname === '/api/assignments') return jsonResponse(res, 200, fixtures.assignments);
        if (pathname === '/api/teacher') return jsonResponse(res, 403, { error: 'forbidden', requiredRole: 'TEACHER' });
      } else if (appId === 'digital-library') {
        if (pathname === '/api/books') {
          const q = (url.searchParams.get('q') ?? '').trim().toLowerCase();
          const list = !q
            ? fixtures.books
            : fixtures.books.filter(
                b =>
                  b.title.toLowerCase().includes(q) ||
                  b.authors.toLowerCase().includes(q) ||
                  b.courseCode.toLowerCase().includes(q),
              );
          return jsonResponse(res, 200, list);
        }
        if (pathname.startsWith('/api/resources/')) {
          const id = decodeURIComponent(pathname.slice('/api/resources/'.length));
          const book = fixtures.books.find(b => b.id === id);
          if (!book) return jsonResponse(res, 404, { error: 'not_found' });
          if (book.accessTier === 'TEACHING_RESOURCE') {
            return jsonResponse(res, 403, { error: 'forbidden', requiredRole: 'TEACHER hoặc ADMIN' });
          }
          if (book.accessTier === 'RESTRICTED_LAB') {
            return jsonResponse(res, 403, { error: 'forbidden', requiredRole: 'ADMIN' });
          }
          return jsonResponse(res, 200, {
            id: book.id,
            title: book.title,
            accessTier: book.accessTier,
            summary: `Tóm tắt tham chiếu học thuật cho học phần ${book.courseCode} (Dữ liệu mô phỏng HUST SSO Lab).`,
            referenceUrl: 'https://library.hust.edu.vn',
          });
        }
      }
      return jsonResponse(res, 404, { error: 'not_found' });
    }

    if (req.method === 'GET') {
      if (pathname.startsWith('/assets/')) {
        return serveStaticFile(res, staticDir, pathname.slice(1));
      }
      return serveStaticFile(res, staticDir, 'index.html');
    }

    res.writeHead(405);
    res.end();
  };
}
