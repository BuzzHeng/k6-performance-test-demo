// utils/options.js

// Profiles = HOW traffic runs (real practice)
const profiles = {
  // Smoke: quick health check
  smoke: ({ vus = 2, duration = '10s' } = {}) => ({
    vus,
    duration,
    thresholds: {
      http_req_failed: ['rate<0.10'], // loose; demo APIs can be flaky
      checks:          ['rate>0.90'],
    },
  }),

  // Load: validate SLOs
  load: ({ p95 = 500 } = {}) => ({
    scenarios: {
      ramp: {
        executor: 'ramping-vus',
        stages: [
          { duration: '20s', target: 10 },
          { duration: '30s', target: 30 },
          { duration: '20s', target: 0  },
        ],
        gracefulRampDown: '5s',
      },
    },
    thresholds: {
      http_req_duration: [`p(95)<${p95}`],
      http_req_failed:   ['rate<0.01'],
      checks:            ['rate>0.99'],
    },
  }),

  // Stress: push limits
  stress: ({ rate = 100, duration = '30s', preAllocatedVUs = 200 } = {}) => ({
    scenarios: {
      spike: {
        executor: 'constant-arrival-rate',
        rate, timeUnit: '1s',
        duration,
        preAllocatedVUs,
        maxVUs: preAllocatedVUs,
      },
    },
    thresholds: {
      http_req_failed: ['rate<0.20'],
      checks:          ['rate>0.80'],
    },
  }),
};

// safe number parse
function num(v, d) { const n = Number(v); return Number.isFinite(n) ? n : d; }

// must choose a profile (no silent default)
export function currentProfile() {
  if (!__ENV.SCENARIO) {
    throw new Error(
      "No SCENARIO selected. Run one:\n" +
      "  set SCENARIO=smoke  && k6 run tests\\crud.js\n" +
      "  set SCENARIO=load   && k6 run tests\\crud.js\n" +
      "  set SCENARIO=stress && k6 run tests\\crud.js"
    );
  }
  return __ENV.SCENARIO.toLowerCase().trim();
}

// Build options and attach tags used in reports/dashboards
export function buildOptionsFromProfile({ staticTags = {} } = {}) {
  const profile = currentProfile();

  // optional env overrides
  const env = {
    VUS:      num(__ENV.VUS, undefined),
    DURATION: __ENV.DURATION,
    RATE:     num(__ENV.RATE, undefined),
    PRE_VUS:  num(__ENV.PRE_VUS, undefined),
    P95:      num(__ENV.P95, undefined),
    TEST_NAME: __ENV.TEST_NAME || staticTags.test_name || 'crud_api',
  };

  let opts;
  switch (profile) {
    case 'smoke':
      opts = profiles.smoke({ vus: env.VUS, duration: env.DURATION }); break;
    case 'load':
      opts = profiles.load({ p95: env.P95 }); break;
    case 'stress':
      opts = profiles.stress({ rate: env.RATE, duration: env.DURATION, preAllocatedVUs: env.PRE_VUS }); break;
    default:
      throw new Error(`Unknown SCENARIO: "${profile}". Use smoke | load | stress.`);
  }

  const tags = {
    profile,                  // smoke | load | stress
    test_type: profile,       // explicit
    test_name: env.TEST_NAME, // e.g., crud_api
    ...staticTags,            // suite/service/workload if you pass them
  };

  if (opts.scenarios) {
    for (const k of Object.keys(opts.scenarios)) {
      opts.scenarios[k].tags = { ...(opts.scenarios[k].tags || {}), ...tags };
    }
  } else {
    opts.tags = { ...(opts.tags || {}), ...tags };
  }

  return opts;
}
