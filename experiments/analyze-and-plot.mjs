import fs from 'node:fs';
import path from 'node:path';
if (!process.argv[2]) throw new Error('Usage: node experiments/analyze-and-plot.mjs <run-directory>');
const RESULTS_DIR = path.resolve(process.argv[2]);
const CHARTS_DIR = path.join(RESULTS_DIR, 'charts');
fs.mkdirSync(CHARTS_DIR, { recursive: true });

function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/);
  const headers = JSON.parse('[' + lines[0].split(',').map(h => JSON.stringify(h)).join(',') + ']');
  return lines.slice(1).map(line => {
    const vals = JSON.parse('[' + line + ']');
    const obj = {};
    headers.forEach((h, i) => { obj[h] = vals[i]; });
    obj.pair_id = Number(obj.pair_id);
    obj.password_submissions = Number(obj.password_submissions);
    obj.auth_duration_ms = Number(obj.auth_duration_ms);
    obj.access_duration_ms = Number(obj.access_duration_ms);
    return obj;
  });
}

function quantile(sorted, q) {
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

function stats(values) {
  if (values.length === 0) return { n: 0, min: null, q1: null, median: null, q3: null, iqr: null, max: null };
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = quantile(sorted, 0.25);
  const median = quantile(sorted, 0.5);
  const q3 = quantile(sorted, 0.75);
  return {
    n: sorted.length,
    min: Number(sorted[0].toFixed(2)),
    q1: Number(q1.toFixed(2)),
    median: Number(median.toFixed(2)),
    q3: Number(q3.toFixed(2)),
    iqr: Number((q3 - q1).toFixed(2)),
    max: Number(sorted[sorted.length - 1].toFixed(2)),
  };
}

const rows = parseCsv(fs.readFileSync(path.join(RESULTS_DIR, 'baseline_vs_sso.csv'), 'utf8'));
const validRows = rows.filter(r => r.outcome === 'PASS');

const apps = ['student-portal', 'elearning', 'digital-library'];
const appLabels = {
  'student-portal': 'Student Portal',
  elearning: 'E-Learning',
  'digital-library': 'Digital Library',
};

const groups = ['baseline', 'sso'];
const metrics = { authMs: 'auth_duration_ms', accessMs: 'access_duration_ms', passwordSubmissions: 'password_submissions' };
const pairs = new Map();
for (const row of rows) {
  if (!pairs.has(row.pair_id)) pairs.set(row.pair_id, []);
  pairs.get(row.pair_id).push(row);
}
const complete = [];
const excludedPairs = [];
for (const [pairId, observations] of pairs) {
  const reasons = [];
  for (const group of groups) {
    const trial = observations.filter(row => row.group === group);
    if (trial.length !== apps.length || new Set(trial.map(row => row.run_id)).size !== 1
      || apps.some(app => trial.filter(row => row.app === app).length !== 1)) {
      reasons.push(group + ': incomplete or duplicate observations');
      continue;
    }
    for (const failed of trial.filter(row => row.outcome !== 'PASS')) {
      reasons.push(group + ': failed ' + failed.app + ' (' + (failed.error || 'unspecified') + ')');
    }
  }
  if (reasons.length) excludedPairs.push({ pairId, reason: reasons.join('; ') });
  else complete.push(observations);
}

const summary = {
  totalRows: rows.length,
  passedRows: validRows.length,
  failedRows: rows.length - validRows.length,
  completePairs: complete.length,
  excludedPairs,
  perApp: {},
  totalWorkflow: {},
  pairedDeltaSsoMinusBaseline: {},
};
const totals = Object.fromEntries(groups.map(group => [group, {}]));
for (const group of groups) {
  const trials = complete.map(pair => pair.filter(row => row.group === group));
  summary.perApp[group] = {};
  for (const app of apps) {
    const sub = trials.map(trial => trial.find(row => row.app === app));
    summary.perApp[group][app] = Object.fromEntries(Object.entries(metrics).map(([key, field]) =>
      [key, stats(sub.map(row => row[field]))]));
  }
  summary.totalWorkflow[group] = {};
  for (const [key, field] of Object.entries(metrics)) {
    totals[group][key] = trials.map(trial => trial.reduce((sum, row) => sum + row[field], 0));
    summary.totalWorkflow[group][key] = stats(totals[group][key]);
  }
}
for (const key of Object.keys(metrics)) {
  summary.pairedDeltaSsoMinusBaseline[key] = stats(totals.sso[key].map((value, i) => value - totals.baseline[key][i]));
}

fs.writeFileSync(path.join(RESULTS_DIR, 'summary.json'), JSON.stringify(summary, null, 2), 'utf8');

function renderGroupedBarSvg({ title, subtitle, categories, series, unit }) {
  const width = 780;
  const height = 420;
  const margin = { top: 84, right: 32, bottom: 76, left: 72 };
  const plotW = width - margin.left - margin.right;
  const plotH = height - margin.top - margin.bottom;
  const maxVal = Math.max(...series.flatMap(s => s.values)) * 1.2 || 10;

  const groupW = plotW / categories.length;
  const barW = Math.min(52, (groupW - 36) / series.length);

  let bars = '';
  let xLabels = '';
  categories.forEach((cat, ci) => {
    const gx = margin.left + ci * groupW + (groupW - barW * series.length - 10) / 2;
    series.forEach((s, si) => {
      const val = s.values[ci];
      if (val === null) return;
      const h = (val / maxVal) * plotH;
      const x = gx + si * (barW + 10);
      const y = margin.top + plotH - h;
      bars += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" fill="${s.color}" rx="3" />`;
      bars += `<text x="${(x + barW / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="600" fill="#15283d">${val}${unit}</text>`;
    });
    xLabels += `<text x="${(margin.left + ci * groupW + groupW / 2).toFixed(1)}" y="${height - 34}" text-anchor="middle" font-size="13" font-weight="600" fill="#15283d">${cat}</text>`;
  });

  let yGrid = '';
  for (let i = 0; i <= 4; i++) {
    const val = (maxVal / 4) * i;
    const y = margin.top + plotH - (val / maxVal) * plotH;
    yGrid += `<line x1="${margin.left}" y1="${y.toFixed(1)}" x2="${width - margin.right}" y2="${y.toFixed(1)}" stroke="#d6dde6" stroke-dasharray="3 3" />`;
    yGrid += `<text x="${margin.left - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="#475569">${Math.round(val)}</text>`;
  }

  const legend = series.map((s, idx) =>
    `<g transform="translate(${margin.left + idx * 195}, 56)"><rect width="14" height="14" rx="2" fill="${s.color}" /><text x="20" y="12" font-size="12" font-weight="600" fill="#15283d">${s.name}</text></g>`
  ).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="background:#ffffff;font-family:'Be Vietnam Pro',system-ui,sans-serif">
    <text x="${margin.left}" y="28" font-size="18" font-weight="700" fill="#15283d">${title}</text>
    <text x="${margin.left}" y="46" font-size="12" fill="#475569">${subtitle}</text>
    ${legend}
    ${yGrid}
    <line x1="${margin.left}" y1="${margin.top + plotH}" x2="${width - margin.right}" y2="${margin.top + plotH}" stroke="#64748b" />
    ${bars}
    ${xLabels}
    <text x="${margin.left}" y="${height - 10}" font-size="11" fill="#64748b">Nguồn: baseline_vs_sso.csv cùng bộ dữ liệu (n = ${summary.completePairs} cặp lượt đo Chrome CDP)</text>
  </svg>`;
}

const charts = [
  {
    name: 'auth_duration_by_app',
    svg: renderGroupedBarSvg({
      title: 'Trung vị thời gian xác thực theo ứng dụng (ms)',
      subtitle: 'Từ khi nhấn Đăng nhập tới khi xác nhận phiên RP (thực nghiệm tự động qua Chrome CDP)',
      categories: apps.map(a => appLabels[a]),
      series: [
        { name: 'Baseline độc lập (median)', color: '#64748b', values: apps.map(a => summary.perApp.baseline[a].authMs.median) },
        { name: 'SSO OIDC + PKCE (median)', color: '#15283d', values: apps.map(a => summary.perApp.sso[a].authMs.median) },
      ],
      unit: ' ms',
    }),
  },
  {
    name: 'access_duration_by_app',
    svg: renderGroupedBarSvg({
      title: 'Trung vị thời gian truy cập nội dung bảo vệ đầu tiên (ms)',
      subtitle: 'Từ khi mở ứng dụng tới khi hiển thị dữ liệu học vụ sau xác thực',
      categories: apps.map(a => appLabels[a]),
      series: [
        { name: 'Baseline độc lập (median)', color: '#64748b', values: apps.map(a => summary.perApp.baseline[a].accessMs.median) },
        { name: 'SSO OIDC + PKCE (median)', color: '#8f1d2c', values: apps.map(a => summary.perApp.sso[a].accessMs.median) },
      ],
      unit: ' ms',
    }),
  },
  {
    name: 'password_submissions_comparison',
    svg: renderGroupedBarSvg({
      title: 'Số lần gửi mật khẩu cho luồng 3 ứng dụng',
      subtitle: 'Thứ tự: Student Portal → E-Learning → Digital Library (mỗi lượt profile sạch)',
      categories: ['Student Portal', 'E-Learning', 'Digital Library', 'Tổng 3 ứng dụng'],
      series: [
        {
          name: 'Baseline độc lập (lần)',
          color: '#64748b',
          values: [...apps.map(a => summary.perApp.baseline[a].passwordSubmissions.median), summary.totalWorkflow.baseline.passwordSubmissions.median],
        },
        {
          name: 'SSO OIDC + PKCE (lần)',
          color: '#15283d',
          values: [...apps.map(a => summary.perApp.sso[a].passwordSubmissions.median), summary.totalWorkflow.sso.passwordSubmissions.median],
        },
      ],
      unit: '',
    }),
  },
];

for (const c of charts) {
  fs.writeFileSync(path.join(CHARTS_DIR, `${c.name}.svg`), c.svg, 'utf8');
}

console.log('Generated summary and SVG charts for ' + summary.completePairs + ' complete pairs.');
