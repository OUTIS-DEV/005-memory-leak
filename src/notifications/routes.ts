import { Router, type NextFunction, type Request, type Response } from 'express';
import { notificationBus } from '../events/notificationBus.js';
import { store } from '../data/store.js';
import { buildFeed } from './feed.js';
import type { Category, NewNotification } from './types.js';

const CATEGORIES: Category[] = ['mention', 'comment', 'deploy', 'billing', 'digest'];
const MAX_LIMIT = 50;

type Handler = (request: Request, response: Response) => Promise<void>;
const route = (handler: Handler) => (request: Request, response: Response, next: NextFunction) => {
  handler(request, response).catch(next);
};

function parseLimit(value: unknown): number | null {
  if (value === undefined) return 20;
  const limit = Number(value);
  return Number.isInteger(limit) && limit >= 1 && limit <= MAX_LIMIT ? limit : null;
}

export const notificationsRouter = Router();

notificationsRouter.get('/users/:userId/notifications', route(async (request, response) => {
  const { userId } = request.params;
  const limit = parseLimit(request.query.limit);
  if (limit === null) {
    response.status(400).json({ error: `limit must be an integer between 1 and ${MAX_LIMIT}` });
    return;
  }
  if (!(await store.findUser(userId))) {
    response.status(404).json({ error: 'User not found' });
    return;
  }
  const feed = await buildFeed(userId, { limit, unreadOnly: request.query.unreadOnly === 'true' });
  response.json(feed);
}));

notificationsRouter.get('/users/:userId/notifications/unread-count', route(async (request, response) => {
  const { userId } = request.params;
  if (!(await store.findUser(userId))) {
    response.status(404).json({ error: 'User not found' });
    return;
  }
  const feed = await buildFeed(userId, { limit: 1, unreadOnly: true });
  response.json({ userId, unreadCount: feed.unreadCount });
}));

notificationsRouter.post('/users/:userId/notifications/:notificationId/read', route(async (request, response) => {
  const updated = await store.markRead(request.params.userId, request.params.notificationId);
  if (!updated) {
    response.status(404).json({ error: 'Notification not found' });
    return;
  }
  response.status(204).end();
}));

notificationsRouter.post('/notifications', route(async (request, response) => {
  const body = request.body as Partial<NewNotification> | undefined;
  if (
    !body
    || typeof body.userId !== 'string'
    || typeof body.title !== 'string' || body.title.trim() === ''
    || typeof body.body !== 'string'
    || !CATEGORIES.includes(body.category as Category)
  ) {
    response.status(400).json({ error: 'userId, category, title and body are required' });
    return;
  }
  if (!(await store.findUser(body.userId))) {
    response.status(404).json({ error: 'User not found' });
    return;
  }
  const notification = await store.insertNotification({
    userId: body.userId,
    category: body.category as Category,
    title: body.title.trim(),
    body: body.body,
    link: typeof body.link === 'string' ? body.link : '/inbox',
  });
  notificationBus.publish(notification);
  response.status(201).json(notification);
}));
