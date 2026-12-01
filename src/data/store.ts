import { createSeedNotifications, preferences, users } from './seed.js';
import type { NewNotification, Notification, Preferences, User } from '../notifications/types.js';

/**
 * In-memory stand-in for the notifications database. Methods are async and
 * return copies, like a real driver would, so callers never mutate stored rows.
 */
const notifications = createSeedNotifications();
let sequence = 0;

const io = () => new Promise<void>((resolve) => setImmediate(resolve));

export const store = {
  async findUser(userId: string): Promise<User | undefined> {
    await io();
    const user = users.find((candidate) => candidate.id === userId);
    return user && { ...user };
  },

  async listNotifications(userId: string): Promise<Notification[]> {
    await io();
    return notifications
      .filter((notification) => notification.userId === userId)
      .map((notification) => structuredClone(notification));
  },

  async loadPreferences(userId: string): Promise<Preferences> {
    await io();
    const stored = preferences[userId];
    return stored
      ? { mutedCategories: [...stored.mutedCategories], timeZone: stored.timeZone }
      : { mutedCategories: [], timeZone: 'UTC' };
  },

  async insertNotification(input: NewNotification): Promise<Notification> {
    await io();
    sequence += 1;
    const notification: Notification = {
      ...input,
      id: `live-${String(sequence).padStart(6, '0')}`,
      createdAt: new Date().toISOString(),
      read: false,
    };
    notifications.push(notification);
    return structuredClone(notification);
  },

  async markRead(userId: string, notificationId: string): Promise<boolean> {
    await io();
    const notification = notifications.find((item) => item.id === notificationId && item.userId === userId);
    if (!notification) return false;
    notification.read = true;
    return true;
  },
};
