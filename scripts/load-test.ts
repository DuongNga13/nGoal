/**
 * Lightweight HTTP load test for nGoal live endpoints.
 * Runs with Bun (no external k6 installation required).
 *
 * Usage:
 *   bun run scripts/load-test.ts
 *
 * Optional env vars:
 *   TARGET_URL   (default: https://api.23-100-91-186.sslip.io/health)
 *   CONCURRENCY  (default: 20)
 *   DURATION_SEC (default: 15)
 */

const TARGET_URL = process.env.TARGET_URL ?? 'https://api.23-100-91-186.sslip.io/health';
const CONCURRENCY = Math.max(1, Number(process.env.CONCURRENCY ?? 20));
const DURATION_SEC = Math.max(1, Number(process.env.DURATION_SEC ?? 15));

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[idx];
}

async function runLoadTest(url: string, concurrency: number, durationSec: number) {
  const latencies: number[] = [];
  let okCount = 0;
  let errorCount = 0;
  const statusCounts = new Map<number, number>();

  const startedAt = performance.now();
  const endAt = startedAt + durationSec * 1000;

  const worker = async () => {
    while (performance.now() < endAt) {
      const t0 = performance.now();
      try {
        const res = await fetch(url, { headers: { Connection: 'keep-alive' } });
        await res.arrayBuffer();
        const elapsed = performance.now() - t0;
        latencies.push(elapsed);
        statusCounts.set(res.status, (statusCounts.get(res.status) ?? 0) + 1);
        if (res.ok) okCount += 1;
        else errorCount += 1;
      } catch {
        const elapsed = performance.now() - t0;
        latencies.push(elapsed);
        errorCount += 1;
      }
    }
  };

  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  const totalSec = (performance.now() - startedAt) / 1000;
  const totalReq = okCount + errorCount;
  latencies.sort((a, b) => a - b);

  const avg = totalReq > 0 ? latencies.reduce((s, v) => s + v, 0) / totalReq : 0;
  const rps = totalSec > 0 ? totalReq / totalSec : 0;
  const errorRate = totalReq > 0 ? (errorCount / totalReq) * 100 : 0;

  console.log(`\n=== Load Test Result ===`);
  console.log(`Target       : ${url}`);
  console.log(`Concurrency  : ${concurrency} VUs`);
  console.log(`Duration     : ${totalSec.toFixed(2)} s`);
  console.log(`Requests     : ${totalReq} (OK: ${okCount}, Errors: ${errorCount})`);
  console.log(`Error rate   : ${errorRate.toFixed(2)}%`);
  console.log(`Throughput   : ${rps.toFixed(2)} req/s`);
  console.log(`Latency avg  : ${avg.toFixed(1)} ms`);
  console.log(`Latency p50  : ${percentile(latencies, 50).toFixed(1)} ms`);
  console.log(`Latency p95  : ${percentile(latencies, 95).toFixed(1)} ms`);
  console.log(`Latency p99  : ${percentile(latencies, 99).toFixed(1)} ms`);
  console.log(`Latency max  : ${(latencies[latencies.length - 1] ?? 0).toFixed(1)} ms`);
  console.log(`Status codes : ${JSON.stringify(Object.fromEntries(statusCounts))}`);
}

runLoadTest(TARGET_URL, CONCURRENCY, DURATION_SEC).catch((err) => {
  console.error(err);
  process.exit(1);
});
