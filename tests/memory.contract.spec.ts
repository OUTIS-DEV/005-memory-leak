import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { notificationBus } from '../src/events/notificationBus.js';
import { getJson, postJson, settledHeapUsed, startApi, type RunningApi } from './helpers.js';

const USERS = ['u001', 'u002', 'u003', 'u004', 'u005', 'u006', 'u007', 'u008'];
let api: RunningApi;

async function sendTraffic(requests: number) {
  for (let index = 0; index < requests; index += 1) {
    const userId = USERS[index % USERS.length];
    const { status } = index % 100 === 99
      ? await postJson(`${api.baseUrl}/notifications`, { userId, category: 'comment', title: 'Ping', body: `Traffic ${index}` })
      : await getJson(`${api.baseUrl}/users/${userId}/notifications?limit=20`);
    expect(status).toBeLessThan(300);
  }
}

beforeAll(async () => {
  api = await startApi();
  await sendTraffic(50); // warm up
});

afterAll(async () => {
  await api?.close();
});

describe('long-running process health', () => {
  it('keeps the number of notification listeners flat across requests', async () => {
    const baseline = notificationBus.listenerCount('notification');
    await sendTraffic(300);
    expect(notificationBus.listenerCount('notification')).toBe(baseline);
  });

  it('keeps retained heap flat across many requests', async () => {
    const before = await settledHeapUsed();
    await sendTraffic(2000);
    const growthMb = ((await settledHeapUsed()) - before) / 1024 / 1024;
    expect(growthMb, `retained heap grew by ${growthMb.toFixed(1)} MB over 2,000 requests`).toBeLessThan(5);
  });
});
