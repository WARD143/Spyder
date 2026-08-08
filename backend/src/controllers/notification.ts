import { Response, NextFunction } from 'express';
import { prisma } from '../config/db';
import { AuthenticatedRequest } from '../middleware/auth';
import { ValidationError, NotFoundError, AuthorizationError, DatabaseError } from '../utils/errors';
import { createUserNotification } from '../utils/notification';

/**
 * GET /notifications
 * Retrieve all notifications for the authenticated user
 */
export async function getNotifications(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated request context'));
    }

    const notifications = await prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: { notifications },
    });
  } catch (err) {
    return next(new DatabaseError('Error retrieving notifications', err));
  }
}

/**
 * POST /notifications
 * For development/test triggers - create a notification
 */
export async function triggerNotification(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated request context'));
    }

    const { title, message } = req.body;
    if (!title || !message) {
      return next(new ValidationError('Title and message parameters are required'));
    }

    await createUserNotification(req.user.id, title, message);

    return res.status(201).json({
      status: 'success',
      statusCode: 201,
      message: 'Notification triggered successfully',
    });
  } catch (err) {
    return next(new DatabaseError('Error triggering notification', err));
  }
}

/**
 * PUT /notifications/:id/read
 * Mark a specific notification as read
 */
export async function markAsRead(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated request context'));
    }

    const { id } = req.params;

    const notification = await prisma.notification.findUnique({
      where: { id },
    });

    if (!notification) {
      return next(new NotFoundError('Notification not found'));
    }

    if (notification.userId !== req.user.id) {
      return next(new AuthorizationError('Forbidden: You can only mark your own notifications as read'));
    }

    const updated = await prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: { notification: updated },
    });
  } catch (err) {
    return next(new DatabaseError('Error marking notification as read', err));
  }
}

/**
 * PUT /notifications/read-all
 * Mark all notifications for the user as read
 */
export async function markAllAsRead(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated request context'));
    }

    await prisma.notification.updateMany({
      where: { userId: req.user.id, isRead: false },
      data: { isRead: true },
    });

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      message: 'All notifications marked as read successfully',
    });
  } catch (err) {
    return next(new DatabaseError('Error marking all notifications as read', err));
  }
}

/**
 * DELETE /notifications/:id
 * Delete a specific notification
 */
export async function deleteNotification(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated request context'));
    }

    const { id } = req.params;

    const notification = await prisma.notification.findUnique({
      where: { id },
    });

    if (!notification) {
      return next(new NotFoundError('Notification not found'));
    }

    if (notification.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return next(new AuthorizationError('Forbidden: You can only delete your own notifications'));
    }

    await prisma.notification.delete({
      where: { id },
    });

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      message: 'Notification deleted successfully',
    });
  } catch (err) {
    return next(new DatabaseError('Error deleting notification', err));
  }
}
