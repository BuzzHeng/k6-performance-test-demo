// utils/summary.js
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.0.4/index.js';
import { currentProfile } from './options.js';

// ---- Time helpers ----
function toSGTString(utcValue) {
  const d = utcValue instanceof Date ? utcValue : new Date(utcValue);
  if (Number.isNaN(d.getTime())) return null;
  const t = d.getTime() + 8 * 60 * 60 * 1000; // +08:00
  const s = new Date(t);
  const pad = (n) => String(n).padStart(2, '0');
  const yyyy = s.getUTCFullYear();
  const mm   = pad(s.getUTCMonth() + 1);
  const dd   = pad(s.getUTCDate());
  const hh   = pad(s.getUTCHours());
  const mi   = pad(s.getUTCMinutes());
  const ss   = pad(s.getUTCSeconds());
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss} +08:00`;
}
function sgtStamp() {
  // file-safe SGT timestamp
  const t = new Date(Date.now() + 8 * 60 * 60 * 1000);
  return t.toISOString().replace(/[:.]/g, '-');
}
function pickEndTime(data) {
  return data?.end || data?.state?.testRunEnd || data?.metadata?.timestamp || new Date();
}

// ---- Main entrypoint for k6 handleSummary() ----
export function generateSummary(name, data) {
  const profile = currentProfile(); // "smoke" | "load" | "stress"
  const out = JSON.parse(JSON.stringify(data)); // don’t mutate k6 object

  // Preserve UTC and add SGT for audit clarity
  if (out.start) out.start_utc = out.start;
  if (out.end)   out.end_utc   = out.end;
  const startSgt = toSGTString(out.start);
  const endSgt   = toSGTString(out.end);
  if (startSgt) out.start_sgt = startSgt;
  if (endSgt)   out.end_sgt   = endSgt;

  // Build title & filenames
  const whenSGT = toSGTString(pickEndTime(data)) || 'SGT time unavailable';
  const prettyProfile = profile.charAt(0).toUpperCase() + profile.slice(1);
  const title   = `K6 ${prettyProfile} Test: ${whenSGT}`;
  const stamp   = sgtStamp();
  const filename = `summaries/${name}`;

  // Generate HTML and force header text (avoid reporter’s default prefix)
  const htmlRaw  = htmlReport(out, { title });
  const titleH1  = `<h1>${title}</h1>`;
  const finalHtml = htmlRaw.replace(/<h1[^>]*>[\s\S]*?<\/h1>/i, titleH1);

  // Plain text summary for quick scan
  const txt = textSummary(out, { indent: ' ', enableColors: false });

  return {
    stdout: `\n   ${title}\n`,
    [`${filename}-report.html`]: finalHtml,
    [`${filename}-summary.json`]: JSON.stringify(out, null, 2),
    [`${filename}-summary.txt` ]: txt,
  };
}
