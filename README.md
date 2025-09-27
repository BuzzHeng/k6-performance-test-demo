# K6 Performance Testing

## Overview
Simple K6 Performance testing setup:
- Tests live in `tests/`
- Profiles and thresholds in `utils/options.js`
- HTML/JSON/TXT reports via `utils/summary.js` (Singapore time in title)
- Reports written to `summaries/` (you are committing this folder)

## Project Structure
```
k6-performance-demo/
├─ tests/
│  ├─ crud.js
│  └─ login.js
├─ utils/
│  ├─ options.js
│  └─ summary.js
├─ summaries/        # generated reports (kept in repo for samples)
├─ README.md
```

## Requirements
- k6 installed on the machine (no other dependencies)

## Run
Scenarios are selected with `SCENARIO`. `TEST_NAME` controls report filename prefix.

Windows (CMD)
```cmd
set SCENARIO=smoke && set TEST_NAME=crud  && k6 run tests\crud.js
set SCENARIO=smoke && set TEST_NAME=login && k6 run tests\login.js
```

Linux / macOS
```bash
SCENARIO=smoke TEST_NAME=crud  k6 run tests/crud.js
SCENARIO=smoke TEST_NAME=login k6 run tests/login.js
```

Other examples
```bash
# load with tighter p95
SCENARIO=load P95=600 TEST_NAME=crud k6 run tests/crud.js

# stress with lower rate on laptop
SCENARIO=stress RATE=60 TEST_NAME=crud k6 run tests/crud.js
```

## Scenarios
Defined in `utils/options.js`.
- `smoke`: quick health check, loose thresholds
- `load`: ramping VUs, stricter thresholds, p95 target configurable by `P95`
- `stress`: constant arrival rate, exploratory; tune with `RATE`, `PRE_VUS`, `DURATION`

## Thresholds
Example (from `options.js`):
```js
thresholds: {
  http_req_failed:   ['rate<0.05'],   // < 5% errors
  http_req_duration: ['p(95)<800'],   // 95% under 800 ms
}
```
Typical practice:
- Smoke: loose thresholds (validate availability)
- Load: tighter thresholds (validate SLOs)
- Stress: tolerant thresholds (observe failure modes)

## Reports
Each run generates (filenames without timestamp):
```
summaries/<test>-<scenario>-report.html
summaries/<test>-<scenario>-summary.json
summaries/<test>-<scenario>-summary.txt
```
Open the HTML file in a browser. Running the same test+scenario overwrites previous files.

## Tags
Attached automatically for filtering/reporting:
- `profile` = smoke | load | stress
- `test_type` = same as profile
- `test_name` = from TEST_NAME (e.g., crud, login)
- plus any `staticTags` from test files (e.g., suite, service, workload)

## Extending
1) Copy an existing file in `tests/` (e.g., `crud.js` → `checkout.js`).  
2) Change the HTTP requests only; keep imports and `handleSummary`.  
3) Run with any scenario:
```bash
SCENARIO=smoke TEST_NAME=checkout k6 run tests/checkout.js
```

## Environment Variables (optional)
- `TEST_NAME`   report base name (default per test)
- `BASE_URL`    target base URL
- `AUTH_TOKEN`  bearer token (added when present)
- `PACE_MS`     think time per iteration
- `P95`         load scenario latency threshold
- `VUS` `DURATION` `RATE` `PRE_VUS`  override scenario parameters
