import { Router } from 'express';
import {
  getNotifications,
  triggerNotification,
  markAsRead,
  markAllAsRead,
  deleteNotification,
} from '../controllers/notification';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

/**
 * GET /notifications
 * Fetch user's notification list
 */
router.get('/', getNotifications);

/**
 * POST /notifications
 * Create a new debug notification for self
 */
router.post('/', triggerNotification);

/**
 * PUT /notifications/read-all
 * Mark all notifications for the active user as read
 */
router.put('/read-all', markAllAsRead);

/**
 * PUT /notifications/:id/read
 * Mark a single notification as read
 */
router.put('/:id/read', markAsRead);

/**
 * DELETE /notifications/:id
 * Delete a single notification
 */
router.delete('/:id', deleteNotification);

export default router;
