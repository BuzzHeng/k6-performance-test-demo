// tests/login.js
import http from 'k6/http';
import { check, sleep } from 'k6';
import { buildOptionsFromProfile, currentProfile } from '../utils/options.js';
import { generateSummary } from '../utils/summary.js';

// Use same profiles + tags as crud.js
export const options = buildOptionsFromProfile({
  staticTags: { suite: 'demo', service: 'jsonplaceholder', workload: 'login' },
});

const BASE_URL   = __ENV.BASE_URL   || 'https://jsonplaceholder.typicode.com';
const AUTH_TOKEN = __ENV.AUTH_TOKEN || '';
const PACE_MS    = Number(__ENV.PACE_MS || 300);

function authHeaders() {
  const h = { 'Content-Type': 'application/json' };
  if (AUTH_TOKEN) h.Authorization = `Bearer ${AUTH_TOKEN}`;
  return h;
}

export default function () {
  // “Login” simulated as a lightweight user fetch (demo-friendly, status-only check)
  const res = http.get(`${BASE_URL}/users/1`, { headers: authHeaders(), timeout: '5s' });
  check(res, { 'GET /users/1 200': (r) => r.status === 200 });
  sleep(PACE_MS / 1000);
}

// Filenames: <test>-<profile>-report.html (no timestamp)
export function handleSummary(data) {
  const profile = currentProfile();
  const base = __ENV.TEST_NAME || 'login';
  const name = `${base}-${profile}`;
  return generateSummary(name, data);
}
