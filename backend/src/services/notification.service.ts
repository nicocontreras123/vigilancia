import admin from 'firebase-admin';
import { logger } from '../config/logger';
import { prisma } from '../config/database';

class NotificationService {
  private isInitialized = false;

  constructor() {
    this.initialize();
  }

  /**
   * Initialize Firebase Admin SDK
   */
  private initialize() {
    try {
      if (admin.apps.length === 0) {
        // Check if Firebase credentials are provided
        const projectId = process.env.FIREBASE_PROJECT_ID;
        const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
        const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;

        if (!projectId || !privateKey || !clientEmail) {
          logger.warn('Firebase credentials not configured. Push notifications will be disabled.');
          return;
        }

        admin.initializeApp({
          credential: admin.credential.cert({
            projectId,
            privateKey,
            clientEmail,
          }),
        });

        this.isInitialized = true;
        logger.info('Firebase Admin SDK initialized successfully');
      } else {
        this.isInitialized = true;
      }
    } catch (error) {
      logger.error('Failed to initialize Firebase Admin SDK:', error);
    }
  }

  /**
   * Send notification when a known person is detected
   */
  async sendKnownPersonAlert(personName: string, cameraLocation: string, imageUrl?: string): Promise<void> {
    if (!this.isInitialized) {
      logger.warn('Firebase not initialized, skipping notification');
      return;
    }

    try {
      // Get all active devices
      const devices = await prisma.device.findMany({
        where: { isActive: true },
      });

      if (devices.length === 0) {
        logger.info('No active devices to send notifications to');
        return;
      }

      const tokens = devices.map(d => d.fcmToken);

      const message: admin.messaging.MulticastMessage = {
        notification: {
          title: `${personName} ha llegado`,
          body: `${personName} ha sido detectado en ${cameraLocation}`,
        },
        data: {
          type: 'known_person',
          personName,
          location: cameraLocation,
          imageUrl: imageUrl || '',
          timestamp: new Date().toISOString(),
        },
        tokens,
      };

      const response = await admin.messaging().sendEachForMulticast(message);

      logger.info(`Sent known person notification to ${response.successCount} devices`, {
        personName,
        location: cameraLocation,
        successCount: response.successCount,
        failureCount: response.failureCount,
      });

      // Remove invalid tokens
      if (response.failureCount > 0) {
        await this.removeInvalidTokens(response, tokens);
      }
    } catch (error) {
      logger.error('Error sending known person notification:', error);
    }
  }

  /**
   * Send alert when an unknown person is detected
   */
  async sendUnknownPersonAlert(cameraLocation: string, imageUrl?: string): Promise<void> {
    if (!this.isInitialized) {
      logger.warn('Firebase not initialized, skipping notification');
      return;
    }

    try {
      // Get all active devices
      const devices = await prisma.device.findMany({
        where: { isActive: true },
      });

      if (devices.length === 0) {
        logger.info('No active devices to send notifications to');
        return;
      }

      const tokens = devices.map(d => d.fcmToken);

      const message: admin.messaging.MulticastMessage = {
        notification: {
          title: '⚠️ Persona desconocida detectada',
          body: `Se ha detectado una persona no identificada en ${cameraLocation}`,
        },
        data: {
          type: 'unknown_person',
          location: cameraLocation,
          imageUrl: imageUrl || '',
          timestamp: new Date().toISOString(),
          priority: 'high',
        },
        android: {
          priority: 'high',
          notification: {
            sound: 'default',
            priority: 'high',
          },
        },
        apns: {
          payload: {
            aps: {
              sound: 'default',
              badge: 1,
            },
          },
        },
        tokens,
      };

      const response = await admin.messaging().sendEachForMulticast(message);

      logger.info(`Sent unknown person alert to ${response.successCount} devices`, {
        location: cameraLocation,
        successCount: response.successCount,
        failureCount: response.failureCount,
      });

      // Remove invalid tokens
      if (response.failureCount > 0) {
        await this.removeInvalidTokens(response, tokens);
      }
    } catch (error) {
      logger.error('Error sending unknown person alert:', error);
    }
  }

  /**
   * Remove invalid FCM tokens from database
   */
  private async removeInvalidTokens(
    response: admin.messaging.BatchResponse,
    tokens: string[]
  ): Promise<void> {
    const failedTokens: string[] = [];

    response.responses.forEach((resp, idx) => {
      if (!resp.success) {
        const errorCode = resp.error?.code;
        if (
          errorCode === 'messaging/invalid-registration-token' ||
          errorCode === 'messaging/registration-token-not-registered'
        ) {
          failedTokens.push(tokens[idx]);
        }
      }
    });

    if (failedTokens.length > 0) {
      await prisma.device.deleteMany({
        where: { fcmToken: { in: failedTokens } },
      });

      logger.info(`Removed ${failedTokens.length} invalid FCM tokens`);
    }
  }

  /**
   * Register a new device token
   */
  async registerDevice(userId: string, fcmToken: string, deviceInfo?: any): Promise<void> {
    try {
      // Check if token already exists
      const existing = await prisma.device.findFirst({
        where: { fcmToken },
      });

      if (existing) {
        // Update existing device
        await prisma.device.update({
          where: { id: existing.id },
          data: {
            userId,
            isActive: true,
            lastActive: new Date(),
          },
        });
      } else {
        // Create new device
        await prisma.device.create({
          data: {
            userId,
            fcmToken,
            isActive: true,
            lastActive: new Date(),
          },
        });
      }

      logger.info(`Registered device token for user ${userId}`);
    } catch (error) {
      logger.error('Error registering device:', error);
      throw error;
    }
  }

  /**
   * Unregister a device token
   */
  async unregisterDevice(fcmToken: string): Promise<void> {
    try {
      await prisma.device.deleteMany({
        where: { fcmToken },
      });

      logger.info(`Unregistered device token`);
    } catch (error) {
      logger.error('Error unregistering device:', error);
      throw error;
    }
  }
}

// Singleton instance
export const notificationService = new NotificationService();
