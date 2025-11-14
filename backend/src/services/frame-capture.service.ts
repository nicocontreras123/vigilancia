import ffmpeg from 'fluent-ffmpeg';
import { logger } from '../config/logger';
import { prisma } from '../config/database';
import { detectionService, DetectionResult } from './detection.service';
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import { io } from '../index';

interface CaptureSession {
  cameraId: string;
  intervalId: NodeJS.Timeout;
  isCapturing: boolean;
}

class FrameCaptureService {
  private captureSessions: Map<string, CaptureSession> = new Map();
  private captureIntervalSeconds: number = 5; // Capture every 5 seconds by default

  /**
   * Start capturing frames from a camera for detection
   */
  async startCapture(cameraId: string, intervalSeconds?: number): Promise<void> {
    if (this.captureSessions.has(cameraId)) {
      logger.info(`Frame capture already active for camera ${cameraId}`);
      return;
    }

    // Get camera details
    const camera = await prisma.camera.findUnique({
      where: { id: cameraId },
    });

    if (!camera || !camera.isActive) {
      throw new Error(`Camera ${cameraId} not found or not active`);
    }

    const interval = intervalSeconds || this.captureIntervalSeconds;

    logger.info(`Starting frame capture for camera ${cameraId} (every ${interval}s)`);

    // Create capture session
    const intervalId = setInterval(async () => {
      try {
        await this.captureAndProcess(cameraId);
      } catch (error) {
        logger.error(`Error capturing frame for camera ${cameraId}:`, error);
      }
    }, interval * 1000);

    this.captureSessions.set(cameraId, {
      cameraId,
      intervalId,
      isCapturing: false,
    });

    // Capture first frame immediately
    setTimeout(() => this.captureAndProcess(cameraId), 1000);
  }

  /**
   * Stop capturing frames from a camera
   */
  stopCapture(cameraId: string): void {
    const session = this.captureSessions.get(cameraId);

    if (session) {
      clearInterval(session.intervalId);
      this.captureSessions.delete(cameraId);
      logger.info(`Stopped frame capture for camera ${cameraId}`);
    }
  }

  /**
   * Stop all capture sessions
   */
  stopAllCaptures(): void {
    logger.info('Stopping all frame captures');
    this.captureSessions.forEach((_, cameraId) => {
      this.stopCapture(cameraId);
    });
  }

  /**
   * Capture a frame and process it for detection
   */
  private async captureAndProcess(cameraId: string): Promise<void> {
    const session = this.captureSessions.get(cameraId);

    if (!session) {
      return;
    }

    // Skip if still processing previous frame
    if (session.isCapturing) {
      logger.debug(`Still processing previous frame for camera ${cameraId}, skipping`);
      return;
    }

    try {
      session.isCapturing = true;

      // Get camera details
      const camera = await prisma.camera.findUnique({
        where: { id: cameraId },
      });

      if (!camera || !camera.isActive) {
        logger.warn(`Camera ${cameraId} not found or not active, stopping capture`);
        this.stopCapture(cameraId);
        return;
      }

      // Capture frame based on camera type
      let frameBuffer: Buffer;

      if (camera.type === 'WEBCAM') {
        // For webcam, try to capture from HLS stream first (avoids device conflict)
        frameBuffer = await this.captureFromHLSStream(cameraId);
      } else {
        // RTSP
        if (!camera.rtspUrl) {
          logger.error(`Camera ${cameraId} has no RTSP URL`);
          return;
        }
        frameBuffer = await this.captureRTSPFrame(camera.rtspUrl);
      }

      // Detect faces/pets and get results
      const detections = await detectionService.detectAll(frameBuffer);

      // Emit real-time detections to connected clients
      if (detections && detections.length > 0) {
        // Enrich detections with person/pet names
        const enrichedDetections = await Promise.all(
          detections.map(async (d: DetectionResult) => {
            let name = null;

            if (d.is_known && d.identity) {
              if (d.type === 'person') {
                const person = await prisma.knownPerson.findUnique({
                  where: { id: d.identity },
                  select: { name: true }
                });
                name = person?.name;
              } else if (d.type === 'pet') {
                const pet = await prisma.knownPet.findUnique({
                  where: { id: d.identity },
                  select: { name: true }
                });
                name = pet?.name;
              }
            }

            return {
              type: d.type,
              confidence: d.confidence,
              isKnown: d.is_known,
              identity: d.identity,
              name: name,
              boundingBox: d.bounding_box
            };
          })
        );

        const roomName = `camera-${cameraId}`;
        const room = io.sockets.adapter.rooms.get(roomName);
        const clientCount = room ? room.size : 0;

        logger.info(`📡 Emitting to room ${roomName} (${clientCount} clients)`, {
          detections: enrichedDetections.map(d => ({
            type: d.type,
            isKnown: d.isKnown,
            name: d.name,
            confidence: d.confidence
          }))
        });

        io.to(roomName).emit('live-detections', {
          cameraId,
          detections: enrichedDetections,
          timestamp: new Date().toISOString()
        });
      }

      // Process frame for detection (save to DB)
      await detectionService.processFrame(cameraId, frameBuffer);
    } catch (error) {
      logger.error(`Error in captureAndProcess for camera ${cameraId}:`, error);
    } finally {
      session.isCapturing = false;
    }
  }

  /**
   * Capture a frame from the HLS stream (for webcams already streaming)
   */
  private async captureFromHLSStream(cameraId: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      // Path to HLS stream
      const streamDir = path.join(process.cwd(), 'streams', cameraId);
      const m3u8Path = path.join(streamDir, 'stream.m3u8');

      // Check if stream exists
      if (!fs.existsSync(m3u8Path)) {
        return reject(new Error(`HLS stream not found for camera ${cameraId}. Start the stream first.`));
      }

      const chunks: Buffer[] = [];

      // Use fluent-ffmpeg to extract a frame from the HLS stream
      ffmpeg(m3u8Path)
        .outputOptions([
          '-frames:v', '1', // Capture only 1 frame
          '-f', 'image2pipe',
          '-vcodec', 'mjpeg',
        ])
        .on('error', (err) => {
          reject(new Error(`FFmpeg error: ${err.message}`));
        })
        .pipe()
        .on('data', (chunk: Buffer) => {
          chunks.push(chunk);
        })
        .on('end', () => {
          const buffer = Buffer.concat(chunks);
          logger.debug(`Captured frame from HLS stream: ${buffer.length} bytes`);
          resolve(buffer);
        })
        .on('error', (err: Error) => {
          reject(err);
        });

      // Timeout after 10 seconds
      setTimeout(() => {
        reject(new Error('Frame capture timeout'));
      }, 10000);
    });
  }

  /**
   * Capture a single frame from a webcam (direct access - may conflict with streaming)
   */
  private async captureWebcamFrame(webcamId: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const platform = process.platform;
      let inputDevice: string;
      let inputFormat: string;

      if (platform === 'darwin') {
        inputDevice = `${webcamId}:none`;
        inputFormat = 'avfoundation';
      } else if (platform === 'linux') {
        inputDevice = `/dev/video${webcamId}`;
        inputFormat = 'v4l2';
      } else {
        inputDevice = `video=Integrated Camera`;
        inputFormat = 'dshow';
      }

      const args = [
        '-f', inputFormat,
        '-i', inputDevice,
        '-frames:v', '1', // Capture only 1 frame
        '-f', 'image2pipe',
        '-vcodec', 'mjpeg',
        'pipe:1' // Output to stdout
      ];

      logger.debug(`Capturing webcam frame: ffmpeg ${args.join(' ')}`);

      const ffmpegProcess = spawn('ffmpeg', args);

      const chunks: Buffer[] = [];
      let stderrBuffer = '';

      ffmpegProcess.stdout.on('data', (chunk) => {
        chunks.push(chunk);
      });

      ffmpegProcess.stderr?.on('data', (data) => {
        stderrBuffer += data.toString();
      });

      ffmpegProcess.on('error', (err) => {
        reject(new Error(`FFmpeg spawn error: ${err.message}`));
      });

      ffmpegProcess.on('close', (code) => {
        if (code === 0) {
          const buffer = Buffer.concat(chunks);
          logger.debug(`Captured webcam frame: ${buffer.length} bytes`);
          resolve(buffer);
        } else {
          logger.error(`FFmpeg stderr: ${stderrBuffer.slice(-500)}`);
          reject(new Error(`FFmpeg exited with code ${code}`));
        }
      });

      // Timeout after 10 seconds
      setTimeout(() => {
        ffmpegProcess.kill('SIGTERM');
        reject(new Error('Frame capture timeout'));
      }, 10000);
    });
  }

  /**
   * Capture a single frame from an RTSP stream
   */
  private async captureRTSPFrame(rtspUrl: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];

      ffmpeg(rtspUrl)
        .inputOptions([
          '-rtsp_transport', 'tcp',
          '-analyzeduration', '2000000',
          '-probesize', '2000000',
        ])
        .outputOptions([
          '-frames:v', '1', // Capture only 1 frame
          '-f', 'image2pipe',
          '-vcodec', 'mjpeg',
        ])
        .on('error', (err) => {
          reject(new Error(`FFmpeg error: ${err.message}`));
        })
        .pipe()
        .on('data', (chunk: Buffer) => {
          chunks.push(chunk);
        })
        .on('end', () => {
          resolve(Buffer.concat(chunks));
        })
        .on('error', (err: Error) => {
          reject(err);
        });
    });
  }

  /**
   * Check if a camera is currently being captured
   */
  isCameraActive(cameraId: string): boolean {
    return this.captureSessions.has(cameraId);
  }

  /**
   * Get all active capture sessions
   */
  getActiveSessions(): string[] {
    return Array.from(this.captureSessions.keys());
  }

  /**
   * Set capture interval (applies to new captures)
   */
  setCaptureInterval(seconds: number): void {
    this.captureIntervalSeconds = seconds;
  }
}

// Singleton instance
export const frameCaptureService = new FrameCaptureService();

// Cleanup on process exit
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, stopping all frame captures');
  frameCaptureService.stopAllCaptures();
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, stopping all frame captures');
  frameCaptureService.stopAllCaptures();
});
