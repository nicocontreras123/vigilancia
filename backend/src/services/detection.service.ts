import axios from 'axios';
import FormData from 'form-data';
import fs from 'fs';
import path from 'path';
import ffmpeg from 'fluent-ffmpeg';
import { spawn } from 'child_process';
import { logger } from '../config/logger';
import { prisma } from '../config/database';
import { notificationService } from './notification.service';

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';
const VIDEO_DURATION_SECONDS = 10; // Record 10 seconds of video

export interface DetectionResult {
  type: string; // 'person' or 'pet'
  confidence: number;
  is_known: boolean;
  identity?: string;
  bounding_box?: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
}

class DetectionService {
  private isProcessing: Map<string, boolean> = new Map();

  /**
   * Check if ML service is available
   */
  async isMLServiceHealthy(): Promise<boolean> {
    try {
      const response = await axios.get(`${ML_SERVICE_URL}/health`, {
        timeout: 5000
      });
      return response.data.status === 'ok' && response.data.models_loaded;
    } catch (error) {
      logger.error('ML service health check failed:', error);
      return false;
    }
  }

  /**
   * Detect faces and pets in an image
   */
  async detectAll(imageBuffer: Buffer): Promise<DetectionResult[]> {
    try {
      const formData = new FormData();
      formData.append('file', imageBuffer, {
        filename: 'frame.jpg',
        contentType: 'image/jpeg',
      });

      const response = await axios.post(
        `${ML_SERVICE_URL}/api/detect/all`,
        formData,
        {
          headers: formData.getHeaders(),
          timeout: 30000, // 30 seconds timeout
        }
      );

      return response.data;
    } catch (error: any) {
      logger.error('Detection error:', error.message);
      throw new Error(`Failed to detect: ${error.message}`);
    }
  }

  /**
   * Process a frame from a camera and save detections
   */
  async processFrame(cameraId: string, imageBuffer: Buffer): Promise<void> {
    // Check if already processing this camera
    if (this.isProcessing.get(cameraId)) {
      logger.debug(`Already processing frame for camera ${cameraId}, skipping`);
      return;
    }

    try {
      this.isProcessing.set(cameraId, true);

      // Detect faces and pets
      const detections = await this.detectAll(imageBuffer);

      if (detections.length === 0) {
        logger.debug(`No detections for camera ${cameraId}`);
        return;
      }

      logger.info(`Found ${detections.length} detection(s) for camera ${cameraId}`);

      // Save detections to database
      for (const detection of detections) {
        await this.saveDetection(cameraId, detection, imageBuffer);
      }
    } catch (error) {
      logger.error(`Error processing frame for camera ${cameraId}:`, error);
    } finally {
      this.isProcessing.set(cameraId, false);
    }
  }

  /**
   * Save detection image to filesystem
   */
  private async saveImage(imageBuffer: Buffer, detectionId: string): Promise<string> {
    try {
      const uploadDir = path.join(process.cwd(), 'uploads', 'detections');
      
      // Create directory if it doesn't exist
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }

      // Generate unique filename
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      const filename = `detection-${detectionId}-${uniqueSuffix}.jpg`;
      const filePath = path.join(uploadDir, filename);

      // Write image buffer to file
      fs.writeFileSync(filePath, imageBuffer);

      // Return URL path (will be served by express.static)
      return `/uploads/detections/${filename}`;
    } catch (error) {
      logger.error('Error saving detection image:', error);
      throw error;
    }
  }

  /**
   * Record a short video clip from a camera
   */
  private async recordVideoClip(cameraId: string, detectionId: string): Promise<string | null> {
    try {
      // Get camera details
      const camera = await prisma.camera.findUnique({
        where: { id: cameraId },
      });

      if (!camera || !camera.isActive) {
        logger.warn(`Camera ${cameraId} not found or not active, skipping video recording`);
        return null;
      }

      const videosDir = path.join(process.cwd(), 'uploads', 'detections', 'videos');
      
      // Create directory if it doesn't exist
      if (!fs.existsSync(videosDir)) {
        fs.mkdirSync(videosDir, { recursive: true });
      }

      // Generate unique filename
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      const filename = `detection-${detectionId}-${uniqueSuffix}.mp4`;
      const filePath = path.join(videosDir, filename);

      logger.info(`Recording ${VIDEO_DURATION_SECONDS}s video clip for detection ${detectionId} from camera ${cameraId}`);

      // Record video based on camera type
      if (camera.type === 'RTSP' && camera.rtspUrl) {
        await this.recordRTSPVideo(camera.rtspUrl, filePath);
      } else if (camera.type === 'WEBCAM' && camera.webcamId) {
        await this.recordWebcamVideo(camera.webcamId, cameraId, filePath);
      } else {
        logger.warn(`Cannot record video: camera ${cameraId} missing required configuration`);
        return null;
      }

      // Return URL path
      return `/uploads/detections/videos/${filename}`;
    } catch (error) {
      logger.error('Error recording video clip:', error);
      return null; // Don't fail detection if video recording fails
    }
  }

  /**
   * Record video from RTSP stream
   */
  private async recordRTSPVideo(rtspUrl: string, outputPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      ffmpeg(rtspUrl)
        .inputOptions([
          '-rtsp_transport', 'tcp',
          '-analyzeduration', '2000000',
          '-probesize', '2000000',
        ])
        .outputOptions([
          '-t', VIDEO_DURATION_SECONDS.toString(), // Duration
          '-c:v', 'libx264', // Video codec
          '-preset', 'ultrafast', // Fast encoding
          '-crf', '28', // Quality (higher = lower quality, smaller file)
          '-c:a', 'aac', // Audio codec
          '-movflags', '+faststart', // Optimize for streaming
        ])
        .output(outputPath)
        .on('start', (commandLine) => {
          logger.debug(`FFmpeg command: ${commandLine}`);
        })
        .on('end', () => {
          logger.info(`RTSP video recorded: ${outputPath}`);
          resolve();
        })
        .on('error', (err) => {
          logger.error(`FFmpeg error recording RTSP video: ${err.message}`);
          reject(err);
        })
        .run();
    });
  }

  /**
   * Record video from webcam
   * Tries to record from HLS stream first (if available) to avoid device conflicts
   */
  private async recordWebcamVideo(webcamId: string, cameraId: string, outputPath: string): Promise<void> {
    // First, try to record from HLS stream if available (avoids device conflict)
    const streamDir = path.join(process.cwd(), 'streams', cameraId);
    const m3u8Path = path.join(streamDir, 'stream.m3u8');

    if (fs.existsSync(m3u8Path)) {
      logger.info(`Recording video from HLS stream for camera ${cameraId}`);
      return this.recordFromHLSStream(m3u8Path, outputPath);
    }

    // If no stream available, try direct webcam access
    logger.info(`No HLS stream found, recording directly from webcam ${webcamId}`);
    return this.recordDirectWebcamVideo(webcamId, outputPath);
  }

  /**
   * Record video from HLS stream
   */
  private async recordFromHLSStream(m3u8Path: string, outputPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      ffmpeg(m3u8Path)
        .outputOptions([
          '-t', VIDEO_DURATION_SECONDS.toString(),
          '-c:v', 'libx264',
          '-preset', 'ultrafast',
          '-crf', '28',
          '-c:a', 'aac',
          '-movflags', '+faststart',
        ])
        .output(outputPath)
        .on('start', (commandLine) => {
          logger.debug(`FFmpeg command: ${commandLine}`);
        })
        .on('end', () => {
          logger.info(`HLS video recorded: ${outputPath}`);
          resolve();
        })
        .on('error', (err) => {
          logger.error(`FFmpeg error recording from HLS: ${err.message}`);
          reject(err);
        })
        .run();
    });
  }

  /**
   * Record video directly from webcam device
   */
  private async recordDirectWebcamVideo(webcamId: string, outputPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const platform = process.platform;
      let inputDevice: string;
      let inputFormat: string;
      let inputOptions: string[] = [];

      if (platform === 'darwin') {
        // macOS - use AVFoundation
        // Try to list available devices first to get the correct index
        inputDevice = `${webcamId}:none`;
        inputFormat = 'avfoundation';
        inputOptions = [
          '-framerate', '30', // Specify framerate
          '-video_size', '1280x720', // Specify video size to avoid resolution issues
        ];
      } else if (platform === 'linux') {
        inputDevice = `/dev/video${webcamId}`;
        inputFormat = 'v4l2';
        inputOptions = [
          '-framerate', '30',
          '-video_size', '1280x720',
        ];
      } else {
        inputDevice = `video=Integrated Camera`;
        inputFormat = 'dshow';
        inputOptions = [
          '-framerate', '30',
          '-video_size', '1280x720',
        ];
      }

      const args = [
        '-f', inputFormat,
        ...inputOptions,
        '-i', inputDevice,
        '-t', VIDEO_DURATION_SECONDS.toString(),
        '-c:v', 'libx264',
        '-preset', 'ultrafast',
        '-crf', '28',
        '-pix_fmt', 'yuv420p', // Ensure compatibility
        '-movflags', '+faststart',
        '-y', // Overwrite output file
        outputPath,
      ];

      logger.debug(`Recording webcam video: ffmpeg ${args.join(' ')}`);

      const ffmpegProcess = spawn('ffmpeg', args);
      let stderrBuffer = '';

      ffmpegProcess.stderr?.on('data', (data) => {
        const dataStr = data.toString();
        stderrBuffer += dataStr;
        // Log progress (FFmpeg writes to stderr)
        if (dataStr.includes('time=')) {
          logger.debug(`Video recording progress: ${dataStr.trim()}`);
        }
      });

      ffmpegProcess.on('error', (err) => {
        reject(new Error(`FFmpeg spawn error: ${err.message}`));
      });

      ffmpegProcess.on('close', (code) => {
        if (code === 0) {
          logger.info(`Webcam video recorded: ${outputPath}`);
          resolve();
        } else {
          const errorMsg = stderrBuffer.slice(-1000);
          logger.error(`FFmpeg stderr: ${errorMsg}`);
          // If device is busy, provide a helpful error message
          if (errorMsg.includes('Input/output error') || errorMsg.includes('Device or resource busy')) {
            reject(new Error(`Webcam device is busy or in use. Try recording from HLS stream instead.`));
          } else {
            reject(new Error(`FFmpeg exited with code ${code}`));
          }
        }
      });

      // Timeout after duration + 10 seconds buffer
      setTimeout(() => {
        if (!ffmpegProcess.killed) {
          ffmpegProcess.kill('SIGTERM');
          reject(new Error('Video recording timeout'));
        }
      }, (VIDEO_DURATION_SECONDS + 10) * 1000);
    });
  }

  /**
   * Save a detection to the database
   */
  private async saveDetection(
    cameraId: string,
    detection: DetectionResult,
    imageBuffer: Buffer
  ): Promise<void> {
    try {
      const detectionType = detection.type.toUpperCase() as 'PERSON' | 'PET';

      // Prepare detection data
      const detectionData: any = {
        type: detectionType,
        confidence: detection.confidence,
        isKnown: detection.is_known,
        cameraId: cameraId,
        timestamp: new Date(),
        notificationSent: false,
      };

      // Link to known person or pet if identified
      if (detection.is_known && detection.identity) {
        if (detectionType === 'PERSON') {
          detectionData.personId = detection.identity;
        } else if (detectionType === 'PET') {
          detectionData.petId = detection.identity;
        }
      }

      // Create detection record first to get the ID
      const savedDetection = await prisma.detection.create({
        data: detectionData,
      });

      // Save image and update detection with imageUrl
      let imageUrl: string | null = null;
      try {
        imageUrl = await this.saveImage(imageBuffer, savedDetection.id);
        logger.info(`Saved detection image: ${imageUrl}`);
      } catch (imageError) {
        logger.error('Error saving detection image, detection saved without image:', imageError);
        // Continue even if image save fails
      }

      // Record video clip (async, don't wait for it)
      this.recordVideoClip(cameraId, savedDetection.id)
        .then((videoUrl) => {
          if (videoUrl) {
            prisma.detection.update({
              where: { id: savedDetection.id },
              data: { videoClipUrl: videoUrl },
            }).then(() => {
              logger.info(`Saved detection video: ${videoUrl}`);
            }).catch((err) => {
              logger.error('Error updating detection with video URL:', err);
            });
          }
        })
        .catch((err) => {
          logger.error('Error recording video clip:', err);
        });

      // Update detection with imageUrl
      if (imageUrl) {
        await prisma.detection.update({
          where: { id: savedDetection.id },
          data: { imageUrl },
        });
      }

      logger.info(
        `Saved detection: ${detectionType} (${detection.is_known ? 'known' : 'unknown'}) - ID: ${savedDetection.id}`
      );

      // Send push notification
      await this.sendNotification(cameraId, detection, imageUrl);
    } catch (error) {
      logger.error('Error saving detection:', error);
      throw error;
    }
  }

  /**
   * Train the ML model with a person's images
   */
  async trainPerson(personId: string, images: Buffer[]): Promise<void> {
    try {
      const formData = new FormData();

      // Add person_id as a field
      formData.append('person_id', personId);

      // Add all images
      images.forEach((imageBuffer, index) => {
        formData.append('files', imageBuffer, {
          filename: `person_${personId}_${index}.jpg`,
          contentType: 'image/jpeg',
        });
      });

      await axios.post(
        `${ML_SERVICE_URL}/api/train/face`,
        formData,
        {
          headers: formData.getHeaders(),
          timeout: 60000, // 60 seconds for training
        }
      );

      logger.info(`Successfully trained model for person ${personId} with ${images.length} images`);
    } catch (error: any) {
      logger.error('Training error:', error.message);
      throw new Error(`Failed to train model: ${error.message}`);
    }
  }

  /**
   * Train the ML model with a pet's images
   */
  async trainPet(petId: string, images: Buffer[]): Promise<void> {
    try {
      const formData = new FormData();

      // Add pet_id as a field
      formData.append('pet_id', petId);

      // Add all images
      images.forEach((imageBuffer, index) => {
        formData.append('files', imageBuffer, {
          filename: `pet_${petId}_${index}.jpg`,
          contentType: 'image/jpeg',
        });
      });

      await axios.post(
        `${ML_SERVICE_URL}/api/train/pet`,
        formData,
        {
          headers: formData.getHeaders(),
          timeout: 60000, // 60 seconds for training
        }
      );

      logger.info(`Successfully trained model for pet ${petId} with ${images.length} images`);
    } catch (error: any) {
      logger.error('Training error:', error.message);
      throw new Error(`Failed to train model: ${error.message}`);
    }
  }

  /**
   * Remove a person from the ML model
   */
  async removePerson(personId: string): Promise<void> {
    try {
      await axios.delete(`${ML_SERVICE_URL}/api/train/face/${personId}`);
      logger.info(`Successfully removed person ${personId} from ML model`);
    } catch (error: any) {
      logger.error('Remove person error:', error.message);
      throw new Error(`Failed to remove person: ${error.message}`);
    }
  }

  /**
   * Remove a pet from the ML model
   */
  async removePet(petId: string): Promise<void> {
    try {
      await axios.delete(`${ML_SERVICE_URL}/api/train/pet/${petId}`);
      logger.info(`Successfully removed pet ${petId} from ML model`);
    } catch (error: any) {
      logger.error('Remove pet error:', error.message);
      throw new Error(`Failed to remove pet: ${error.message}`);
    }
  }

  /**
   * Get whether a camera is currently being processed
   */
  isProcessingCamera(cameraId: string): boolean {
    return this.isProcessing.get(cameraId) || false;
  }

  /**
   * Send push notification for detection
   */
  private async sendNotification(
    cameraId: string,
    detection: DetectionResult,
    imageUrl?: string | null
  ): Promise<void> {
    try {
      // Get camera details
      const camera = await prisma.camera.findUnique({
        where: { id: cameraId },
        select: { name: true, location: true }
      });

      if (!camera) {
        logger.warn(`Camera ${cameraId} not found, skipping notification`);
        return;
      }

      const fullImageUrl = imageUrl ? `${process.env.BACKEND_URL || 'http://localhost:3000'}${imageUrl}` : undefined;

      if (detection.is_known && detection.identity) {
        // Known person detected
        if (detection.type === 'person') {
          const person = await prisma.knownPerson.findUnique({
            where: { id: detection.identity },
            select: { name: true }
          });

          if (person) {
            await notificationService.sendKnownPersonAlert(
              person.name,
              camera.location || camera.name,
              fullImageUrl
            );
          }
        }
        // For pets, you could add similar logic here
      } else {
        // Unknown person detected - send alert
        if (detection.type === 'person') {
          await notificationService.sendUnknownPersonAlert(
            camera.location || camera.name,
            fullImageUrl
          );
        }
      }
    } catch (error) {
      logger.error('Error sending notification:', error);
      // Don't throw - notification failure shouldn't break detection
    }
  }
}

// Singleton instance
export const detectionService = new DetectionService();
