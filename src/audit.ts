import { notificationBus } from './events/notificationBus.js';
import type { Notification } from './notifications/types.js';

const MAX_ENTRIES = 500;
const entries: { id: string; userId: string; category: string; at: string }[] = [];

function record(notification: Notification) {
  entries.push({ id: notification.id, userId: notification.userId, category: notification.category, at: notification.createdAt });
  if (entries.length > MAX_ENTRIES) entries.splice(0, entries.length - MAX_ENTRIES);
}

let started = false;

/** Keeps a bounded audit trail of published notifications for the lifetime of the process. */
export function startAuditLog() {
  if (started) return;
  started = true;
  notificationBus.on('notification', record);
}

export function recentAuditEntries() {
  return [...entries];
}
