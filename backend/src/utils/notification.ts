import { prisma } from '../config/db';
import { logger } from '../config/logger';

/**
 * Creates a database-backed notification for a specific user.
 * In a real application, this can also trigger email dispatches or websocket pushes.
 */
export async function createUserNotification(
  userId: string,
  title: string,
  message: string
): Promise<void> {
  try {
    await prisma.notification.create({
      data: {
        userId,
        title,
        message,
        isRead: false,
      },
    });
    logger.info(`[NotificationService]: Queued notification for User ${userId}: "${title}" - ${message}`);
  } catch (err) {
    logger.error('Failed to create user notification:', err);
  }
}
