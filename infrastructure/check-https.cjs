const assert = require('node:assert/strict');
const fs = require('node:fs');
const https = require('node:https');
const path = require('node:path');

const idp = 'https://idp.hust-sso.test';
const issuer = idp + '/realms/hust-sso-lab';
const ca = fs.readFileSync(path.join(__dirname, '../secrets/tls/lab-ca.crt'));

function get(url, expectedStatus = 200) {
    const hostname = new URL(url).hostname;
    return new Promise((resolve, reject) => {
        const request = https.get(url, {
            ca,
            servername: hostname,
            rejectUnauthorized: true,
            family: 4,
            lookup: (_hostname, _options, callback) => callback(null, '127.0.0.1', 4),
            timeout: 5000,
        }, response => {
            if (expectedStatus !== null && response.statusCode !== expectedStatus) {
                response.resume();
                reject(new Error(hostname + ': unexpected HTTP ' + response.statusCode));
                return;
            }
            response.setEncoding('utf8');
            let body = '';
            response.on('data', chunk => { body += chunk; });
            response.on('end', () => resolve(body));
            response.on('error', reject);
        });
        request.on('error', reject);
        request.on('timeout', () => request.destroy(new Error(hostname + ': TLS request timed out')));
    });
}

async function check() {
    const discovery = JSON.parse(await get(issuer + '/.well-known/openid-configuration'));
    assert.equal(discovery.issuer, issuer);
    assert.equal(discovery.authorization_endpoint, issuer + '/protocol/openid-connect/auth');
    assert.equal(discovery.token_endpoint, issuer + '/protocol/openid-connect/token');
    assert.equal(discovery.jwks_uri, issuer + '/protocol/openid-connect/certs');
    assert.equal(discovery.end_session_endpoint, issuer + '/protocol/openid-connect/logout');
    assert.ok(discovery.code_challenge_methods_supported.includes('S256'));
    assert.ok(JSON.parse(await get(discovery.jwks_uri)).keys.length > 0);
    await get(idp + '/admin/realms/hust-sso-lab/events', 404);
    // These origins can respond before their applications are deployed.
    await Promise.all(['student', 'elearning', 'library', 'visualizer'].map(
        app => get('https://' + app + '.hust-sso.test/', null),
    ));
    console.log('TLS for five lab hostnames, Discovery, issuer, JWKS, S256 advertisement and host-facing audit route verified.');
}

check().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
