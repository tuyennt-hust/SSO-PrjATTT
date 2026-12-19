import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

test('analysis reports incomplete pairs and never aggregates partial workflows', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hust-analysis-test-'));
  t.after(() => {
    assert.equal(path.dirname(fs.realpathSync(dir)), fs.realpathSync(os.tmpdir()));
    fs.rmSync(dir, { recursive: true });
  });
  const columns = ['run_id', 'group', 'pair_id', 'app', 'outcome', 'auth_duration_ms', 'access_duration_ms', 'password_submissions', 'error'];
  const rows = [];
  for (const pair of [1, 2]) {
    for (const group of ['baseline', 'sso']) {
      for (const app of ['student-portal', 'elearning', 'digital-library']) {
        const failed = pair === 2 && group === 'sso' && app === 'digital-library';
        rows.push([group + pair, group, pair, app, failed ? 'FAIL' : 'PASS', 1, 2, 1, failed ? 'access_timeout' : '']);
      }
    }
  }
  fs.writeFileSync(path.join(dir, 'baseline_vs_sso.csv'), columns.join(',') + '\n'
    + rows.map(row => row.map(value => JSON.stringify(value)).join(',')).join('\n') + '\n');
  const run = spawnSync(process.execPath, ['experiments/analyze-and-plot.mjs', dir], { encoding: 'utf8', timeout: 5000 });
  assert.equal(run.status, 0, run.stderr);
  const summary = JSON.parse(fs.readFileSync(path.join(dir, 'summary.json')));
  assert.equal(summary.completePairs, 1);
  assert.deepEqual(summary.excludedPairs, [{ pairId: 2, reason: 'sso: failed digital-library (access_timeout)' }]);
  assert.equal(summary.totalWorkflow.baseline.accessMs.n, 1);
  assert.equal(summary.totalWorkflow.sso.accessMs.median, 6);
  assert.equal(summary.failedRows, 1);
});
