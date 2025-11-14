import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { notificationService } from '../services/notification.service';
import { logger } from '../config/logger';

const router = Router();

/**
 * Register device for push notifications
 * POST /api/notifications/register
 */
router.post(
  '/register',
  [
    body('fcmToken').notEmpty().withMessage('FCM token is required'),
    body('userId').notEmpty().withMessage('User ID is required'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { fcmToken, userId } = req.body;

      await notificationService.registerDevice(userId, fcmToken);

      res.json({
        success: true,
        message: 'Device registered successfully'
      });
    } catch (error: any) {
      logger.error('Error registering device:', error);
      res.status(500).json({ error: error.message });
    }
  }
);

/**
 * Unregister device
 * POST /api/notifications/unregister
 */
router.post(
  '/unregister',
  [
    body('fcmToken').notEmpty().withMessage('FCM token is required'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { fcmToken } = req.body;

      await notificationService.unregisterDevice(fcmToken);

      res.json({
        success: true,
        message: 'Device unregistered successfully'
      });
    } catch (error: any) {
      logger.error('Error unregistering device:', error);
      res.status(500).json({ error: error.message });
    }
  }
);

export default router;
