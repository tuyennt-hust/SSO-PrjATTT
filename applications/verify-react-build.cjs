const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');

async function verifyReactBuild(app) {
  const root = join(__dirname, app, 'frontend');
  const resolve = createRequire(join(root, 'package.json')).resolve;
  const { build } = await import(pathToFileURL(resolve('vite')).href);
  const runtimes = { react: new Set(), 'react-dom': new Set() };
  await build({
    root,
    logLevel: 'error',
    build: { write: false },
    plugins: [{
      name: 'inspect-react-packages',
      generateBundle(_, bundle) {
        for (const output of Object.values(bundle)) {
          if (output.type !== 'chunk') continue;
          for (const id of Object.keys(output.modules)) {
            const match = id.replaceAll('\\', '/').match(/^(.+\/node_modules\/(react|react-dom))\//);
            if (match) runtimes[match[2]].add(match[1]);
          }
        }
      },
    }],
  });
  for (const [name, roots] of Object.entries(runtimes)) {
    assert.equal(roots.size, 1,
      `${app} must bundle one ${name} runtime. Found: ${[...roots].join(', ')}`);
  }
  console.log(`PASS ${app}: one React and one React DOM runtime`);
}

async function main() {
  let failed = false;
  for (const app of ['student-portal', 'elearning', 'digital-library']) {
    try {
      await verifyReactBuild(app);
    } catch (error) {
      failed = true;
      console.error(error.message);
    }
  }
  if (failed) process.exitCode = 1;
}

void main();
