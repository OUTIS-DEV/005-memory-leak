import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getJson, postJson, startApi, type RunningApi } from './helpers.js';

let api: RunningApi;

beforeAll(async () => {
  api = await startApi();
});

afterAll(async () => {
  await api?.close();
});

describe('notifications API contract', () => {
  it('returns a newest-first feed with an unread count', async () => {
    const { status, body } = await getJson(`${api.baseUrl}/users/u001/notifications?limit=10`);

    expect(status).toBe(200);
    expect(body.userId).toBe('u001');
    expect(body.items).toHaveLength(10);
    expect(body.total).toBe(40);
    expect(body.unreadCount).toBeGreaterThan(0);
    expect(body.items[0]).toMatchObject({
      id: expect.stringMatching(/^u001-n\d{3}$/),
      category: expect.any(String),
      title: expect.any(String),
      preview: expect.any(String),
      createdAtLabel: expect.any(String),
      read: expect.any(Boolean),
    });
    const times = body.items.map((item: { createdAt: string }) => item.createdAt);
    expect([...times].sort().reverse()).toEqual(times);
  });

  it('filters unread items and hides muted categories', async () => {
    const unread = await getJson(`${api.baseUrl}/users/u001/notifications?unreadOnly=true&limit=50`);
    expect(unread.body.items.every((item: { read: boolean }) => !item.read)).toBe(true);
    expect(unread.body.total).toBe(unread.body.unreadCount);

    const muted = await getJson(`${api.baseUrl}/users/u003/notifications?limit=50`);
    expect(muted.body.items.some((item: { category: string }) => item.category === 'digest')).toBe(false);
  });

  it('validates input', async () => {
    expect((await getJson(`${api.baseUrl}/users/u001/notifications?limit=500`)).status).toBe(400);
    expect((await getJson(`${api.baseUrl}/users/nobody/notifications`)).status).toBe(404);
    expect((await postJson(`${api.baseUrl}/notifications`, { userId: 'u001' })).status).toBe(400);
  });

  it('shows a published notification at the top of the feed and in the unread count', async () => {
    const before = await getJson(`${api.baseUrl}/users/u002/notifications/unread-count`);
    const published = await postJson(`${api.baseUrl}/notifications`, {
      userId: 'u002',
      category: 'deploy',
      title: 'checkout deployed to production',
      body: 'Release 4.18.0 is live.',
    });
    expect(published.status).toBe(201);

    const feed = await getJson(`${api.baseUrl}/users/u002/notifications?limit=5`);
    expect(feed.body.items[0]).toMatchObject({ id: published.body.id, read: false });
    const after = await getJson(`${api.baseUrl}/users/u002/notifications/unread-count`);
    expect(after.body.unreadCount).toBe(before.body.unreadCount + 1);
  });

  it('marks a notification as read', async () => {
    const feed = await getJson(`${api.baseUrl}/users/u004/notifications?unreadOnly=true&limit=1`);
    const [item] = feed.body.items;
    expect((await postJson(`${api.baseUrl}/users/u004/notifications/${item.id}/read`, {})).status).toBe(204);
    const after = await getJson(`${api.baseUrl}/users/u004/notifications/unread-count`);
    expect(after.body.unreadCount).toBe(feed.body.unreadCount - 1);
  });
});
