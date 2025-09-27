# K6 Performance Testing Framework

## Project Structure
```
k6-performance-demo/
├─ tests/           # API test scripts (CRUD, login, etc.)
├─ utils/           # Shared options and summary helpers
├─ summaries/       # Generated HTML, JSON, and TXT reports
├─ README.md
```

- `tests/` contains individual test scripts.
- `utils/options.js` defines scenarios (smoke, load, stress) and thresholds.
- `utils/summary.js` generates HTML, JSON, and TXT reports in Singapore time.
- `summaries/` stores generated reports.

## Running Tests
Scenarios are selected using the `SCENARIO` environment variable.  

Windows (CMD):
```cmd
set SCENARIO=smoke && k6 run tests\crud.js
```

Linux / macOS:
```bash
SCENARIO=smoke k6 run tests/crud.js
```

Available scenarios:
- `smoke` – short validation run
- `load` – sustained traffic with tighter thresholds
- `stress` – spike or stress conditions

## Thresholds
Each scenario applies different thresholds to reflect realistic SLAs/SLOs.

Example from `utils/options.js`:
```js
thresholds: {
  http_req_failed: ['rate<0.05'],          // < 5% errors allowed
  http_req_duration: ['p(95)<800'],        // 95% of requests under 800ms
},
```

- Smoke: loose thresholds (quick validation)
- Load: tighter thresholds (stable performance)
- Stress: strict thresholds (system under pressure)

## Reports
Each run generates:
- `summaries/<test>-<scenario>-report.html`  
- `summaries/<test>-<scenario>-summary.json`  
- `summaries/<test>-<scenario>-summary.txt`

Open the HTML report in a browser for detailed metrics and charts.

## Example Test (CRUD)
```js
import http from 'k6/http';
import { check } from 'k6';
import { buildOptions } from '../utils/options.js';
import { generateSummary } from '../utils/summary.js';

export const options = buildOptions();

export default function () {
  let res = http.get('https://jsonplaceholder.typicode.com/posts/1');
  check(res, { 'status is 200': (r) => r.status === 200 });
}

export function handleSummary(data) {
  return generateSummary(__ENV.TEST_NAME || 'crud', data);
}
```

## Design Notes
- Tests are independent of scenarios. The same test can run as smoke, load, or stress.
- Reports are standardized with filenames based on `SCENARIO`.
- No machine-specific scripts are required; environment variables control execution.
