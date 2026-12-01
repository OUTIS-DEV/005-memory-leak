import { notificationBus } from '../events/notificationBus.js';
import { store } from '../data/store.js';
import { toFeedItem } from './format.js';
import type { Feed, Notification, Preferences } from './types.js';

export type FeedSources = {
  listNotifications: (userId: string) => Promise<Notification[]>;
  loadPreferences: (userId: string) => Promise<Preferences>;
};

export type FeedOptions = {
  limit: number;
  unreadOnly: boolean;
};

const defaultSources: FeedSources = {
  listNotifications: (userId) => store.listNotifications(userId),
  loadPreferences: (userId) => store.loadPreferences(userId),
};

/**
 * Builds a user's notification feed, newest first.
 *
 * Loading the stored notifications and the user's preferences takes a couple
 * of round trips. A notification published in between would be missing from
 * the response, so the feed also listens for live notifications while it is
 * being assembled and merges them in.
 */
export async function buildFeed(
  userId: string,
  options: FeedOptions,
  sources: FeedSources = defaultSources,
): Promise<Feed> {
  const collected = new Map<string, Notification>();
  const collect = (notification: Notification) => {
    if (notification.userId === userId) collected.set(notification.id, notification);
  };

  notificationBus.on('notification', collect);

  const stored = await sources.listNotifications(userId);
  for (const notification of stored) collect(notification);
  const preferences = await sources.loadPreferences(userId);

  const visible = [...collected.values()]
    .filter((notification) => !preferences.mutedCategories.includes(notification.category))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
  const matching = options.unreadOnly ? visible.filter((notification) => !notification.read) : visible;

  return {
    userId,
    unreadCount: visible.filter((notification) => !notification.read).length,
    total: matching.length,
    items: matching.slice(0, options.limit).map((notification) => toFeedItem(notification, preferences.timeZone)),
  };
}
