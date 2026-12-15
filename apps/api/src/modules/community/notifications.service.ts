import { isValidObjectId, type Types } from 'mongoose';
import type { NotificationInfo, NotificationsResponse, NotificationType } from '@meridian/shared';
import { logger } from '../../lib/logger.js';
import { Notification } from '../../models/notification.model.js';

/**
 * In-app notifications. Sending one never breaks the action that caused it: if saving the
 * notification fails, we log it and carry on (the answer was still posted).
 */

const LIST_LIMIT = 50;

export async function notify(
  userId: Types.ObjectId | string | null | undefined,
  type: NotificationType,
  content: { title: string; body?: string; link: string },
): Promise<void> {
  if (!userId) return;
  try {
    await Notification.create({
      userId,
      type,
      ...content,
      body: content.body?.slice(0, 300) ?? '',
    });
  } catch (err) {
    logger.error({ err, type }, 'Could not save a notification');
  }
}

export async function listNotifications(userId: string): Promise<NotificationsResponse> {
  const [items, unreadCount] = await Promise.all([
    Notification.find({ userId }).sort({ createdAt: -1, _id: -1 }).limit(LIST_LIMIT).lean(),
    Notification.countDocuments({ userId, readAt: null }),
  ]);
  return {
    unreadCount,
    items: items.map((n): NotificationInfo => ({
      id: n._id.toString(),
      type: n.type as NotificationType,
      title: n.title,
      body: n.body,
      link: n.link,
      read: n.readAt !== null,
      createdAt: n.createdAt.toISOString(),
    })),
  };
}

export async function markRead(userId: string, id: string): Promise<void> {
  if (!isValidObjectId(id)) return;
  await Notification.updateOne({ _id: id, userId, readAt: null }, { readAt: new Date() });
}

export async function markAllRead(userId: string): Promise<void> {
  await Notification.updateMany({ userId, readAt: null }, { readAt: new Date() });
}
