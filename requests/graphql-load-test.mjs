import { performance } from 'node:perf_hooks';

const REQUESTS_PER_ROUTE = 20;
const CONCURRENCY = 2;
const WARMUP_REQUESTS_PER_ROUTE = 2;
const REQUEST_TIMEOUT_MS = 5000;
const HYPOTHESIS_P95_MS = 500;

const configuredBaseUrl = process.env.LOAD_TEST_BASE_URL ?? 'http://localhost:3000';
const token = process.env.LOAD_TEST_TOKEN;
const courseId = Number(process.env.LOAD_TEST_COURSE_ID ?? '1');

const baseUrl = new URL(configuredBaseUrl);
const localHosts = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

if (!['http:', 'https:'].includes(baseUrl.protocol) || !localHosts.has(baseUrl.hostname)) {
  throw new Error('Por seguridad, la prueba solo admite una URL loopback local.');
}
if (
  baseUrl.pathname !== '/' ||
  baseUrl.username ||
  baseUrl.password ||
  baseUrl.search ||
  baseUrl.hash
) {
  throw new Error('LOAD_TEST_BASE_URL debe ser un origen local sin credenciales ni query.');
}
if (!token) {
  throw new Error('Define LOAD_TEST_TOKEN con un JWT de prueba válido.');
}
if (!Number.isInteger(courseId) || courseId < 1) {
  throw new Error('LOAD_TEST_COURSE_ID debe ser un entero positivo.');
}

const routes = [
  {
    name: 'REST pública: GET /v1/courses/:id',
    request: async () => {
      const response = await fetch(`${baseUrl.origin}/v1/courses/${courseId}`, {
        redirect: 'error',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      const body = await response.json();
      return { response, hasGraphqlErrors: false, body };
    },
  },
  {
    name: 'GraphQL protegida: POST /graphql course(id)',
    request: async () => {
      const response = await fetch(`${baseUrl.origin}/graphql`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${token}`,
        },
        redirect: 'error',
        body: JSON.stringify({
          query: 'query CourseLoadTest($id: Int!) { course(id: $id) { id title level createdByUserId } }',
          variables: { id: courseId },
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      const body = await response.json();
      return { response, hasGraphqlErrors: Array.isArray(body.errors) && body.errors.length > 0 };
    },
  },
];

function percentile(values, fraction) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((left, right) => left - right);
  const index = Math.ceil(fraction * sorted.length) - 1;
  return Number(sorted[Math.max(0, index)].toFixed(2));
}

async function measureRoute(route) {
  const latencies = [];
  const statuses = {};
  const failures = [];
  const failureKinds = {};
  const started = performance.now();
  let nextRequest = 0;

  async function worker() {
    while (nextRequest < REQUESTS_PER_ROUTE) {
      const requestNumber = nextRequest++;
      const requestStarted = performance.now();
      try {
        const { response, hasGraphqlErrors } = await route.request();
        const latency = performance.now() - requestStarted;
        latencies.push(latency);
        statuses[response.status] = (statuses[response.status] ?? 0) + 1;
        if (!response.ok || hasGraphqlErrors) {
          const kind = hasGraphqlErrors ? 'GraphQL_ERRORS' : `HTTP_${response.status}`;
          failures.push({ request: requestNumber + 1, kind });
          failureKinds[kind] = (failureKinds[kind] ?? 0) + 1;
        }
      } catch (error) {
        latencies.push(performance.now() - requestStarted);
        const kind = error instanceof Error ? error.name : 'UnknownError';
        failures.push({ request: requestNumber + 1, kind });
        failureKinds[kind] = (failureKinds[kind] ?? 0) + 1;
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  const elapsedMs = performance.now() - started;

  return {
    route: route.name,
    requests: REQUESTS_PER_ROUTE,
    concurrency: CONCURRENCY,
    elapsedMs: Number(elapsedMs.toFixed(2)),
    throughputRequestsPerSecond: Number((REQUESTS_PER_ROUTE / (elapsedMs / 1000)).toFixed(2)),
    statusCounts: statuses,
    errors: failures.length,
    failureKinds,
    latencyMs: {
      p50: percentile(latencies, 0.5),
      p95: percentile(latencies, 0.95),
      max: latencies.length ? Number(Math.max(...latencies).toFixed(2)) : null,
    },
  };
}

for (const route of routes) {
  for (let warmup = 0; warmup < WARMUP_REQUESTS_PER_ROUTE; warmup += 1) {
    const { response, hasGraphqlErrors } = await route.request();
    if (!response.ok || hasGraphqlErrors) {
      throw new Error(`El warm-up falló para ${route.name}.`);
    }
  }
}

const startedAt = new Date().toISOString();
const results = [];
for (const route of routes) {
  results.push(await measureRoute(route));
}

const allSuccessful = results.every((result) => result.errors === 0);
const p95WithinHypothesis = results.every(
  (result) => result.latencyMs.p95 !== null && result.latencyMs.p95 <= HYPOTHESIS_P95_MS,
);

console.log(
  JSON.stringify(
    {
      environment: 'local loopback',
      baseUrl: baseUrl.origin,
      courseId,
      startedAt,
      hypothesis: `20 solicitudes por ruta, concurrencia ${CONCURRENCY}, sin errores y p95 <= ${HYPOTHESIS_P95_MS} ms`,
      warmupRequestsPerRoute: WARMUP_REQUESTS_PER_ROUTE,
      hypothesisResult: {
        noErrors: allSuccessful,
        p95WithinLimit: p95WithinHypothesis,
      },
      results,
      note: 'Carga pequeña de observación local; no certifica escalabilidad.',
    },
    null,
    2,
  ),
);

if (!allSuccessful || !p95WithinHypothesis) {
  process.exitCode = 1;
}
