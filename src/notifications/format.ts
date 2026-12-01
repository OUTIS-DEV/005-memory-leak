import type { FeedItem, Notification } from './types.js';

const PREVIEW_LENGTH = 96;

export function toFeedItem(notification: Notification, timeZone: string): FeedItem {
  const preview = notification.body.length > PREVIEW_LENGTH
    ? `${notification.body.slice(0, PREVIEW_LENGTH - 1).trimEnd()}…`
    : notification.body;
  return {
    id: notification.id,
    category: notification.category,
    title: notification.title,
    preview,
    link: notification.link,
    createdAt: notification.createdAt,
    createdAtLabel: new Intl.DateTimeFormat('en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone,
    }).format(new Date(notification.createdAt)),
    read: notification.read,
  };
}
