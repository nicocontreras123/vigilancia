import { Router, Request, Response } from 'express';
import { prisma } from '../config/database';
import { logger } from '../config/logger';
import { frameCaptureService } from '../services/frame-capture.service';
import { detectionService } from '../services/detection.service';

const router = Router();

// Get all detections with optional filtering
router.get('/', async (req: Request, res: Response) => {
  try {
    const {
      type,
      isKnown,
      cameraId,
      startDate,
      endDate,
      limit = '50',
      offset = '0'
    } = req.query;

    const where: any = {};

    if (type) {
      where.type = (type as string).toUpperCase();
    }

    if (isKnown !== undefined) {
      where.isKnown = isKnown === 'true';
    }

    if (cameraId) {
      where.cameraId = cameraId as string;
    }

    if (startDate || endDate) {
      where.timestamp = {};
      if (startDate) {
        where.timestamp.gte = new Date(startDate as string);
      }
      if (endDate) {
        where.timestamp.lte = new Date(endDate as string);
      }
    }

    const detections = await prisma.detection.findMany({
      where,
      take: parseInt(limit as string),
      skip: parseInt(offset as string),
      orderBy: {
        timestamp: 'desc',
      },
      include: {
        camera: {
          select: {
            id: true,
            name: true,
            location: true,
          },
        },
        person: {
          select: {
            id: true,
            name: true,
            relationship: true,
          },
        },
        pet: {
          select: {
            id: true,
            name: true,
            species: true,
          },
        },
      },
    });

    res.json(detections);
  } catch (error) {
    logger.error('Get detections error:', error);
    res.status(500).json({ error: 'Error al obtener detecciones' });
  }
});

// Get detection by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const detection = await prisma.detection.findUnique({
      where: { id },
      include: {
        camera: true,
        person: true,
        pet: true,
      },
    });

    if (!detection) {
      return res.status(404).json({ error: 'Detección no encontrada' });
    }

    res.json(detection);
  } catch (error) {
    logger.error('Get detection error:', error);
    res.status(500).json({ error: 'Error al obtener detección' });
  }
});

// Start detection for a camera
router.post('/:cameraId/start', async (req: Request, res: Response) => {
  try {
    const { cameraId } = req.params;
    const { intervalSeconds } = req.body;

    // Check ML service health
    const isHealthy = await detectionService.isMLServiceHealthy();
    if (!isHealthy) {
      return res.status(503).json({
        error: 'ML service no está disponible'
      });
    }

    // Check if camera exists and is active
    const camera = await prisma.camera.findUnique({
      where: { id: cameraId },
    });

    if (!camera) {
      return res.status(404).json({ error: 'Cámara no encontrada' });
    }

    if (!camera.isActive) {
      return res.status(400).json({ error: 'La cámara debe estar activa' });
    }

    // Start frame capture
    await frameCaptureService.startCapture(cameraId, intervalSeconds);

    res.json({
      message: 'Detección iniciada',
      cameraId,
      intervalSeconds: intervalSeconds || 5
    });
  } catch (error: any) {
    logger.error('Start detection error:', error);
    res.status(500).json({ error: error.message || 'Error al iniciar detección' });
  }
});

// Stop detection for a camera
router.post('/:cameraId/stop', async (req: Request, res: Response) => {
  try {
    const { cameraId } = req.params;

    frameCaptureService.stopCapture(cameraId);

    res.json({
      message: 'Detección detenida',
      cameraId
    });
  } catch (error: any) {
    logger.error('Stop detection error:', error);
    res.status(500).json({ error: error.message || 'Error al detener detección' });
  }
});

// Get detection status for a camera
router.get('/:cameraId/status', async (req: Request, res: Response) => {
  try {
    const { cameraId } = req.params;

    const isActive = frameCaptureService.isCameraActive(cameraId);

    res.json({
      cameraId,
      isActive,
      isProcessing: detectionService.isProcessingCamera(cameraId)
    });
  } catch (error: any) {
    logger.error('Get detection status error:', error);
    res.status(500).json({ error: error.message || 'Error al obtener estado' });
  }
});

// Get all active detection sessions
router.get('/sessions/active', async (req: Request, res: Response) => {
  try {
    const activeSessions = frameCaptureService.getActiveSessions();

    res.json({
      count: activeSessions.length,
      camerasIds: activeSessions
    });
  } catch (error: any) {
    logger.error('Get active sessions error:', error);
    res.status(500).json({ error: error.message || 'Error al obtener sesiones activas' });
  }
});

// Check ML service health
router.get('/ml/health', async (req: Request, res: Response) => {
  try {
    const isHealthy = await detectionService.isMLServiceHealthy();

    res.json({
      healthy: isHealthy,
      service: 'ml-service'
    });
  } catch (error: any) {
    logger.error('ML health check error:', error);
    res.status(500).json({ error: error.message || 'Error al verificar ML service' });
  }
});

export default router;
