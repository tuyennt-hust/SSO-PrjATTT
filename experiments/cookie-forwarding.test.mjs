import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.env.LAB_TV1_DIR ?? '../HUST-SSO-LAB', 'infrastructure/nginx');
const main = fs.readFileSync(path.join(root, 'hosts.conf'), 'utf8');
const baseline = fs.readFileSync(path.join(root, 'baseline.conf'), 'utf8');
const maps = source => [...source.matchAll(/^map [^\r\n]+\{\r?\n[\s\S]*?^}/gm)].map(match => match[0]).join('\n');
const forwarding = source => /proxy_set_header Cookie [^;]+;/.exec(source)?.[0] ?? '';
const state = 'a'.repeat(43);
const session = '__Host-hust-student=SSO';
const baseSession = '__Host-hust-base-student=BASE';
const baseCsrf = '__Host-hust-base-student-login-csrf=CSRF';
const logout = '__Host-hust-logout=12345678-1234-1234-1234-123456789abc';
const probe = '__Host-hust-probe-' + state + '=' + 'b'.repeat(43);
const tests = [
  [8083, session, session],
  [8083, baseSession, ''],
  [8083, [session, baseSession, logout, probe, '__Host-hust-elearning=OTHER'].join('; '), [session, logout, probe].join('; ')],
  [8083, session + '; __Host-hust-student=SECOND', ''],
  [8083, '__Host-hust-student=bad/value', ''],
  [8083, '', ''],
  [8444, [baseSession,baseCsrf].join('; '), [baseSession,baseCsrf].join('; ')],
  [8444, session, ''],
  [8444, [session,baseSession,baseCsrf,logout,probe].join('; '), [baseSession,baseCsrf].join('; ')],
  [8444, baseSession + '; __Host-hust-base-student=SECOND', ''],
  [8444, '__Host-hust-base-student=bad/value', ''],
  [8444, '', ''],
  [8083, probe, '', 'student', '/'],
  [8083, probe, '', 'student', '/visualizer/probe/callback?state=' + 'c'.repeat(43)],
  [8083, logout + '; ' + logout, ''],
  [8083, probe + '; ' + probe, ''],
  [8083, [session, baseSession, '__Host-hust-elearning=EL', logout, probe].join('; '),
    '__Host-hust-elearning=EL; ' + logout, 'elearning'],
  [8083, [session, '__Host-hust-library=LIB'].join('; '), '__Host-hust-library=LIB', 'library'],
  [8445, baseSession + '; __Host-hust-base-elearning=EL', '__Host-hust-base-elearning=EL', 'elearning'],
  [8446, baseSession + '; __Host-hust-base-library=LIB', '__Host-hust-base-library=LIB', 'library'],
];
const conf = `pid /tmp/test.pid;
events {}
http {
 access_log off;
 ${maps(main)}
 ${maps(baseline)}
 server { listen 127.0.0.1:8084; location / { return 200 "echo:$http_cookie"; } }
 server { listen 127.0.0.1:8083; server_name student.hust-sso.test elearning.hust-sso.test library.hust-sso.test;
   location / { ${forwarding(main)} proxy_pass http://127.0.0.1:8084; } }
 server { listen 127.0.0.1:8444; listen 127.0.0.1:8445; listen 127.0.0.1:8446;
   location / { ${forwarding(baseline)} proxy_pass http://127.0.0.1:8084; } }
}`;
const quote = value => "'" + value.replaceAll("'", "'\"'\"'") + "'";
const shell = [
  "cat >/tmp/test.conf <<'NGINX'", conf, 'NGINX',
  'nginx -c /tmp/test.conf || exit 2',
  ...tests.map(([port, cookie, , host = 'student', route = '/visualizer/probe/callback?state=' + state]) =>
    `wget -q -O - --header=${quote('Host: ' + host + '.hust-sso.test')} --header=${quote('Cookie: ' + cookie)} ${quote('http://127.0.0.1:' + port + route)} || exit 3; printf '\n'`),
].join('\n');
const image = 'nginx:1.30.8-alpine@sha256:8eb04fe3b385090e9aa02961f77398ad09b6bf33ab07f6669a5bb7acce22c0d3';
const result = spawnSync('docker', ['--context', 'desktop-linux', 'run', '--pull=never', '--rm', '-i', '--network', 'none', '--entrypoint', 'sh', image, '-s'], {
  input: shell + '\n', encoding: 'utf8', timeout: 20000, windowsHide: true,
});
assert.equal(result.status, 0, result.stderr);
const replies = result.stdout.trimEnd().split(/\r?\n/);
assert.equal(replies.length, tests.length);
for (let i = 0; i < tests.length; i++) {
  assert.ok(replies[i].startsWith('echo:'));
  const pairs = replies[i].slice(5).split(';').map(pair => pair.trim()).filter(Boolean);
  assert.ok(pairs.join('; ') === tests[i][2], 'Cookie forwarding mismatch in synthetic case ' + (i + 1));
}
console.log(tests.length + ' synthetic cookie-forwarding cases passed');
