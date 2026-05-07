import { prisma } from '../lib/prisma.js';

// Cast to any to bypass CJS interop type gap for newly-generated Prisma models
const db = prisma as any;

// Mirror the enum values from schema.prisma as a TS string literal union
type NotificationType = 'ASSIGNMENT' | 'MESSAGE' | 'REQUEST' | 'SYSTEM' | 'ACHIEVEMENT';

export class NotificationService {
  static async createNotification({
    userId,
    title,
    message,
    type,
    link
  }: {
    userId: string;
    title: string;
    message: string;
    type: NotificationType;
    link?: string;
  }) {
    return await db.notification.create({
      data: {
        userId,
        title,
        message,
        type: type as any,
        link,
      },
    });
  }

  static async getUserNotifications(userId: string) {
    return await db.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  static async markAsRead(notificationId: string) {
    return await db.notification.update({
      where: { id: notificationId },
      data: { isRead: true },
    });
  }

  static async markAllAsRead(userId: string) {
    return await db.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  }

  static async getUnreadCount(userId: string) {
    return await db.notification.count({
      where: { userId, isRead: false },
    });
  }

  static async deleteAllNotifications(userId: string) {
    return await db.notification.deleteMany({
      where: { userId },
    });
  }

  static async deleteNotification(notificationId: string) {
    return await db.notification.delete({
      where: { id: notificationId },
    });
  }
}
