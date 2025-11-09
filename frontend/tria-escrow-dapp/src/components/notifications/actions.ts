'use server';

import { db } from '@/lib/db';

export type NotificationType = 
  | 'NEW_MESSAGE'
  | 'ORDER_STATUS_CHANGED'
  | 'APPEAL_OPENED'
  | 'APPEAL_RESOLVED'
  | 'ORDER_COMPLETED'
  | 'NEW_REVIEW'
  | 'PAYMENT_MARKED'
  | 'ESCROW_RELEASED';

export async function createNotificationAction(data: {
  userAddress: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  metadata?: any;
}) {
  try {
    const user = await db.user.findFirst({
      where: {
        address: {
          equals: data.userAddress,
          mode: 'insensitive',
        }
      }
    });

    if (!user) {
      return { ok: false, error: 'User not found' };
    }

    const notification = await db.notification.create({
      data: {
        userId: user.id,
        type: data.type,
        title: data.title,
        message: data.message,
        link: data.link,
        metadata: data.metadata || {},
      },
    });

    return { ok: true, notification };
  } catch (error: any) {
    console.error('Error creating notification:', error);
    return { ok: false, error: error.message };
  }
}

export async function getNotificationsAction(userAddress: string, limit = 20) {
  try {
    const user = await db.user.findFirst({
      where: {
        address: {
          equals: userAddress,
          mode: 'insensitive',
        }
      }
    });

    if (!user) {
      return { ok: false, error: 'User not found' };
    }

    const notifications = await db.notification.findMany({
      where: {
        userId: user.id,
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: limit,
    });

    const unreadCount = await db.notification.count({
      where: {
        userId: user.id,
        read: false,
      },
    });

    return { ok: true, notifications, unreadCount };
  } catch (error: any) {
    console.error('Error fetching notifications:', error);
    return { ok: false, error: error.message };
  }
}

export async function markAsReadAction(notificationId: string) {
  try {
    await db.notification.update({
      where: { id: notificationId },
      data: { read: true },
    });

    return { ok: true };
  } catch (error: any) {
    console.error('Error marking as read:', error);
    return { ok: false, error: error.message };
  }
}

export async function markAllAsReadAction(userAddress: string) {
  try {
    const user = await db.user.findFirst({
      where: {
        address: {
          equals: userAddress,
          mode: 'insensitive',
        }
      }
    });

    if (!user) {
      return { ok: false, error: 'User not found' };
    }

    await db.notification.updateMany({
      where: {
        userId: user.id,
        read: false,
      },
      data: {
        read: true,
      },
    });

    return { ok: true };
  } catch (error: any) {
    console.error('Error marking all as read:', error);
    return { ok: false, error: error.message };
  }
}

export async function deleteNotificationAction(notificationId: string) {
  try {
    await db.notification.delete({
      where: { id: notificationId },
    });

    return { ok: true };
  } catch (error: any) {
    console.error('Error deleting notification:', error);
    return { ok: false, error: error.message };
  }
}
