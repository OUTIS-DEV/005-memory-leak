/**
 * Replays a burst of inbox traffic against a running API (npm run api) and
 * prints the process diagnostics as it goes.
 *
 *   npm run load                 # 2,000 requests
 *   npm run load -- 5000         # custom request count
 */
try {
  process.loadEnvFile('.env');
} catch {
  // Defaults apply.
}

const baseUrl = `http://127.0.0.1:${process.env.PORT ?? 3005}/api`;
const total = Number(process.argv[2] ?? 2000);
const userIds = ['u001', 'u002', 'u003', 'u004', 'u005', 'u006', 'u007', 'u008'];

async function timed(input: string, init?: RequestInit) {
  const started = performance.now();
  const response = await fetch(input, init);
  await response.arrayBuffer();
  if (!response.ok) throw new Error(`${init?.method ?? 'GET'} ${input} -> ${response.status}`);
  return performance.now() - started;
}

async function diagnostics() {
  const response = await fetch(`${baseUrl}/diagnostics`);
  return (await response.json()) as { requestsServed: number; memory: { heapUsedMb: number; rssMb: number } };
}

let feedMs: number[] = [];
let publishMs: number[] = [];
const average = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0);

console.log(`Sending ${total} requests to ${baseUrl}`);
console.log('requests   heapUsed   rss        avg feed   avg publish');
for (let index = 1; index <= total; index += 1) {
  const userId = userIds[index % userIds.length];
  if (index % 50 === 0) {
    publishMs.push(await timed(`${baseUrl}/notifications`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ userId, category: 'mention', title: 'Load test ping', body: `Synthetic notification ${index}` }),
    }));
  } else {
    feedMs.push(await timed(`${baseUrl}/users/${userId}/notifications?limit=20`));
  }

  if (index % 250 === 0) {
    const { memory } = await diagnostics();
    console.log(
      `${String(index).padEnd(10)} ${`${memory.heapUsedMb} MB`.padEnd(10)} ${`${memory.rssMb} MB`.padEnd(10)} `
      + `${`${average(feedMs).toFixed(2)} ms`.padEnd(10)} ${average(publishMs).toFixed(2)} ms`,
    );
    feedMs = [];
    publishMs = [];
  }
}
