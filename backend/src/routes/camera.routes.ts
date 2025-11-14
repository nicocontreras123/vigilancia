import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import axios from 'axios';
import { prisma } from '../config/database';
import { logger } from '../config/logger';
import { streamingService } from '../services/streaming.service';

const router = Router();

// Get all cameras
router.get('/', async (req: Request, res: Response) => {
  try {
    const cameras = await prisma.camera.findMany({
      select: {
        id: true,
        name: true,
        location: true,
        type: true,
        ip: true,
        port: true,
        webcamId: true,
        isActive: true,
        hasFlash: true,
        createdAt: true,
        updatedAt: true,
        // No incluir password ni username por seguridad
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.json(cameras);
  } catch (error) {
    logger.error('Get cameras error:', error);
    res.status(500).json({ error: 'Error al obtener cámaras' });
  }
});

// Get camera by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const camera = await prisma.camera.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        location: true,
        type: true,
        ip: true,
        port: true,
        webcamId: true,
        isActive: true,
        rtspUrl: true, // Incluir para streaming
        hasFlash: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!camera) {
      return res.status(404).json({ error: 'Cámara no encontrada' });
    }

    res.json(camera);
  } catch (error) {
    logger.error('Get camera error:', error);
    res.status(500).json({ error: 'Error al obtener cámara' });
  }
});

// Create camera
router.post(
  '/',
  [
    body('name').notEmpty().withMessage('Nombre requerido'),
    body('location').notEmpty().withMessage('Ubicación requerida'),
    body('type').isIn(['RTSP', 'WEBCAM']).withMessage('Tipo debe ser RTSP o WEBCAM'),
  ],
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { name, location, type, ip, port, username, password, webcamId } = req.body;

      // Validar campos según tipo
      if (type === 'RTSP') {
        if (!ip || !port || !username || !password) {
          return res.status(400).json({
            error: 'Para cámara RTSP se requiere: ip, port, username, password'
          });
        }
      } else if (type === 'WEBCAM') {
        // webcamId es opcional, por defecto usará '0'
      }

      // Construir datos de cámara
      const cameraData: any = {
        name,
        location,
        type,
        isActive: true,
      };

      if (type === 'RTSP') {
        // Construir URL RTSP (formato ONVIF estándar)
        const rtspUrl = `rtsp://${username}:${password}@${ip}:${port}/onvif1`;
        cameraData.ip = ip;
        cameraData.port = parseInt(port);
        cameraData.username = username;
        cameraData.password = password;
        cameraData.rtspUrl = rtspUrl;
      } else if (type === 'WEBCAM') {
        cameraData.webcamId = webcamId || '0'; // Default to device 0
        cameraData.rtspUrl = null; // Explicitly set to null for WEBCAM
      }

      const camera = await prisma.camera.create({
        data: cameraData,
      });

      logger.info(`Camera created: ${camera.name} (${camera.type})`);

      // No retornar password
      const { password: _, username: __, ...safeCameraData } = camera;
      res.status(201).json(safeCameraData);
    } catch (error) {
      logger.error('Create camera error:', error);
      res.status(500).json({ error: 'Error al crear cámara' });
    }
  }
);

// Update camera
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, location, ip, port, username, password, isActive, hasFlash, webcamId } = req.body;

    // Verificar que existe
    const existingCamera = await prisma.camera.findUnique({ where: { id } });
    if (!existingCamera) {
      return res.status(404).json({ error: 'Cámara no encontrada' });
    }

    // Construir datos de actualización
    const updateData: any = {};
    if (name) updateData.name = name;
    if (location) updateData.location = location;
    if (ip) updateData.ip = ip;
    if (port) updateData.port = parseInt(port);
    if (username) updateData.username = username;
    if (password) updateData.password = password;
    if (typeof isActive === 'boolean') updateData.isActive = isActive;
    if (typeof hasFlash === 'boolean') updateData.hasFlash = hasFlash;
    if (webcamId !== undefined) updateData.webcamId = webcamId;

    // Si se actualizan credenciales, actualizar RTSP URL
    if (ip || port || username || password) {
      const newIp = ip || existingCamera.ip;
      const newPort = port || existingCamera.port;
      const newUsername = username || existingCamera.username;
      const newPassword = password || existingCamera.password;
      updateData.rtspUrl = `rtsp://${newUsername}:${newPassword}@${newIp}:${newPort}/onvif1`;
    }

    const camera = await prisma.camera.update({
      where: { id },
      data: updateData,
    });

    logger.info(`Camera updated: ${camera.name}`);

    const { password: _, username: __, ...cameraData } = camera;
    res.json(cameraData);
  } catch (error) {
    logger.error('Update camera error:', error);
    res.status(500).json({ error: 'Error al actualizar cámara' });
  }
});

// Delete camera
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const camera = await prisma.camera.findUnique({ where: { id } });
    if (!camera) {
      return res.status(404).json({ error: 'Cámara no encontrada' });
    }

    await prisma.camera.delete({ where: { id } });

    logger.info(`Camera deleted: ${camera.name}`);
    res.json({ message: 'Cámara eliminada exitosamente' });
  } catch (error) {
    logger.error('Delete camera error:', error);
    res.status(500).json({ error: 'Error al eliminar cámara' });
  }
});

// Get camera stream URL (para uso interno)
router.get('/:id/stream-url', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const camera = await prisma.camera.findUnique({
      where: { id },
      select: {
        rtspUrl: true,
        isActive: true,
      },
    });

    if (!camera) {
      return res.status(404).json({ error: 'Cámara no encontrada' });
    }

    if (!camera.isActive) {
      return res.status(400).json({ error: 'Cámara no está activa' });
    }

    res.json({ streamUrl: camera.rtspUrl });
  } catch (error) {
    logger.error('Get stream URL error:', error);
    res.status(500).json({ error: 'Error al obtener URL de stream' });
  }
});

// Start HLS stream
router.post('/:id/stream/start', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const camera = await prisma.camera.findUnique({
      where: { id },
      select: {
        type: true,
        rtspUrl: true,
        webcamId: true,
        isActive: true,
        name: true,
      },
    });

    if (!camera) {
      return res.status(404).json({ error: 'Cámara no encontrada' });
    }

    if (!camera.isActive) {
      return res.status(400).json({ error: 'Cámara no está activa' });
    }

    // Check if already streaming
    if (streamingService.isStreamActive(id)) {
      const streamPath = streamingService.getStreamPath(id);
      return res.json({
        message: 'Stream already active',
        streamPath,
        hlsUrl: `${req.protocol}://${req.get('host')}${streamPath}`
      });
    }

    // Start streaming based on camera type
    let streamPath: string;

    if (camera.type === 'WEBCAM') {
      const webcamId = camera.webcamId || '0';
      streamPath = await streamingService.startWebcamStream(id, webcamId);
      logger.info(`Webcam stream started for camera ${camera.name}`);
    } else {
      // RTSP
      if (!camera.rtspUrl) {
        return res.status(400).json({ error: 'URL RTSP no configurada' });
      }
      streamPath = await streamingService.startStream(id, camera.rtspUrl);
      logger.info(`RTSP stream started for camera ${camera.name}`);
    }

    res.json({
      message: 'Stream started successfully',
      streamPath,
      hlsUrl: `${req.protocol}://${req.get('host')}${streamPath}`
    });
  } catch (error) {
    logger.error('Start stream error:', error);
    res.status(500).json({ error: 'Error al iniciar stream' });
  }
});

// Stop HLS stream
router.post('/:id/stream/stop', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const camera = await prisma.camera.findUnique({
      where: { id },
      select: { name: true },
    });

    if (!camera) {
      return res.status(404).json({ error: 'Cámara no encontrada' });
    }

    streamingService.stopStream(id);

    logger.info(`Stream stopped for camera ${camera.name}`);

    res.json({ message: 'Stream stopped successfully' });
  } catch (error) {
    logger.error('Stop stream error:', error);
    res.status(500).json({ error: 'Error al detener stream' });
  }
});

// Control camera flash
router.post('/:id/flash', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { enabled } = req.body;

    const camera = await prisma.camera.findUnique({
      where: { id },
    });

    if (!camera) {
      return res.status(404).json({ error: 'Cámara no encontrada' });
    }

    if (!camera.hasFlash) {
      return res.status(400).json({ error: 'Esta cámara no tiene flash' });
    }

    if (camera.type !== 'RTSP' || !camera.ip || !camera.username || !camera.password) {
      return res.status(400).json({ error: 'Control de flash solo disponible para cámaras RTSP' });
    }

    // Control flash via HTTP API (common for IP cameras)
    // Many cameras support flash control via HTTP GET/POST requests
    // Example: http://ip:port/cgi-bin/flash.cgi?action=on
    const flashUrl = `http://${camera.username}:${camera.password}@${camera.ip}:${camera.port || 80}/cgi-bin/flash.cgi?action=${enabled ? 'on' : 'off'}`;
    
    try {
      await axios.get(flashUrl, { timeout: 5000 });
      logger.info(`Flash ${enabled ? 'activated' : 'deactivated'} for camera ${camera.name}`);
      res.json({ 
        message: `Flash ${enabled ? 'activado' : 'desactivado'} correctamente`,
        enabled 
      });
    } catch (httpError: any) {
      // If HTTP control fails, try alternative methods
      logger.warn(`HTTP flash control failed, trying alternative method: ${httpError.message}`);
      
      // Alternative: Some cameras use different endpoints
      const altUrl = `http://${camera.username}:${camera.password}@${camera.ip}:${camera.port || 80}/ISAPI/Image/channels/1/illuminators/${enabled ? '1' : '0'}`;
      try {
        await axios.put(altUrl, '', { timeout: 5000 });
        logger.info(`Flash ${enabled ? 'activated' : 'deactivated'} for camera ${camera.name} (alternative method)`);
        res.json({ 
          message: `Flash ${enabled ? 'activado' : 'desactivado'} correctamente`,
          enabled 
        });
      } catch (altError: any) {
        logger.error(`Flash control failed: ${altError.message}`);
        res.status(500).json({ 
          error: 'No se pudo controlar el flash. Verifica que la cámara soporte esta funcionalidad.',
          details: altError.message 
        });
      }
    }
  } catch (error: any) {
    logger.error('Flash control error:', error);
    res.status(500).json({ error: 'Error al controlar el flash' });
  }
});

// Get stream status
router.get('/:id/stream/status', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const camera = await prisma.camera.findUnique({
      where: { id },
    });

    if (!camera) {
      return res.status(404).json({ error: 'Cámara no encontrada' });
    }

    const isActive = streamingService.isStreamActive(id);
    const streamPath = isActive ? streamingService.getStreamPath(id) : null;

    res.json({
      isStreaming: isActive,
      streamPath,
      hlsUrl: isActive ? `${req.protocol}://${req.get('host')}${streamPath}` : null
    });
  } catch (error) {
    logger.error('Get stream status error:', error);
    res.status(500).json({ error: 'Error al obtener estado del stream' });
  }
});

export default router;
