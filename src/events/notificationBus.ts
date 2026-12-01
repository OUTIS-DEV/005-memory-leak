import { EventEmitter } from 'node:events';
import type { Notification } from '../notifications/types.js';

/**
 * Process-wide event bus. Publishing a notification emits `notification`
 * so other parts of the API (audit log, live feeds) can react to it.
 * It lives for as long as the process does.
 */
export class NotificationBus extends EventEmitter {
  publish(notification: Notification) {
    this.emit('notification', notification);
  }
}

export const notificationBus = new NotificationBus();
