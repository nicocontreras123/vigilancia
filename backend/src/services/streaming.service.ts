import ffmpeg from 'fluent-ffmpeg';
import { logger } from '../config/logger';
import path from 'path';
import fs from 'fs';
import { spawn } from 'child_process';

interface StreamSession {
  cameraId: string;
  process: any;
  outputDir: string;
  type: 'rtsp' | 'webcam';
}

class StreamingService {
  private activeSessions: Map<string, StreamSession> = new Map();
  private streamDir: string;

  constructor() {
    this.streamDir = path.join(process.cwd(), 'streams');
    this.ensureStreamDir();
  }

  private ensureStreamDir() {
    if (!fs.existsSync(this.streamDir)) {
      fs.mkdirSync(this.streamDir, { recursive: true });
    }
  }

  /**
   * Start streaming from webcam to HLS
   */
  async startWebcamStream(cameraId: string, webcamId: string = '0'): Promise<string> {
    // Check if already streaming
    if (this.activeSessions.has(cameraId)) {
      logger.info(`Stream already active for camera ${cameraId}`);
      return this.getStreamPath(cameraId);
    }

    const outputDir = path.join(this.streamDir, cameraId);

    // Create output directory
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const outputPath = path.join(outputDir, 'stream.m3u8');

    // Determine webcam input based on platform
    const platform = process.platform;
    let inputDevice: string;
    let inputFormat: string;

    if (platform === 'darwin') {
      // macOS - use AVFoundation
      inputDevice = `${webcamId}:none`; // video device:audio device
      inputFormat = 'avfoundation';
    } else if (platform === 'linux') {
      // Linux - use Video4Linux2
      inputDevice = `/dev/video${webcamId}`;
      inputFormat = 'v4l2';
    } else {
      // Windows - use DirectShow
      inputDevice = `video=Integrated Camera`; // Adjust based on your webcam name
      inputFormat = 'dshow';
    }

    logger.info(`Starting webcam stream for camera ${cameraId} from device ${inputDevice}`);

    return new Promise((resolve, reject) => {
      // Build FFmpeg arguments manually to avoid fluent-ffmpeg format validation
      // Balanced for latency and stability
      const args = [
        '-f', inputFormat,
        '-framerate', '30',
        '-video_size', '1280x720',
        '-i', inputDevice,
        // Video encoding - balanced for latency and stability
        '-c:v', 'libx264',
        '-preset', 'ultrafast',        // Fastest encoding
        '-tune', 'zerolatency',         // Zero latency tuning
        '-profile:v', 'baseline',       // iOS compatible
        '-level', '3.0',
        '-pix_fmt', 'yuv420p',
        '-g', '30',                     // GOP size - balanced (was 15)
        '-keyint_min', '30',            // Min keyframe interval
        '-sc_threshold', '0',           // Disable scene change detection
        '-b:v', '1500k',                // Lower bitrate for faster encoding
        '-maxrate', '1500k',
        '-bufsize', '3000k',            // 2x bitrate
        // HLS output - balanced for latency and stability
        '-f', 'hls',
        '-hls_time', '2',               // 2 second segments - better stability
        '-hls_list_size', '5',          // Keep 5 segments - balance between latency and stability
        '-hls_flags', 'delete_segments+append_list',
        '-hls_allow_cache', '0',        // Disable caching for live stream
        '-hls_segment_filename', path.join(outputDir, 'segment_%03d.ts'),
        '-start_number', '0',
        outputPath
      ];

      logger.debug(`FFmpeg command: ffmpeg ${args.join(' ')}`);

      // Spawn FFmpeg process directly
      const ffmpegProcess = spawn('ffmpeg', args);

      let stderrBuffer = '';

      ffmpegProcess.stderr?.on('data', (data) => {
        stderrBuffer += data.toString();
        // Keep only last 2000 chars to avoid memory issues
        if (stderrBuffer.length > 2000) {
          stderrBuffer = stderrBuffer.slice(-2000);
        }
      });

      ffmpegProcess.on('error', (err) => {
        logger.error(`FFmpeg spawn error for webcam ${cameraId}:`, err);
        this.stopStream(cameraId);
        reject(new Error(`Failed to spawn FFmpeg: ${err.message}`));
      });

      ffmpegProcess.on('exit', (code, signal) => {
        if (code !== 0 && code !== null) {
          logger.error(`FFmpeg exited with code ${code} for webcam ${cameraId}`);
          logger.error(`FFmpeg stderr: ${stderrBuffer.slice(-500)}`);
          this.stopStream(cameraId);
          if (!this.activeSessions.has(cameraId)) {
            reject(new Error(`FFmpeg exited with code ${code}`));
          }
        } else {
          logger.info(`Webcam stream ended for camera ${cameraId}`);
          this.stopStream(cameraId);
        }
      });

      // Store session
      this.activeSessions.set(cameraId, {
        cameraId,
        process: ffmpegProcess,
        outputDir,
        type: 'webcam'
      });

      logger.info(`FFmpeg process started for webcam ${cameraId}`);

      // Wait for playlist file to be created AND have at least 2 segments
      let checkCount = 0;
      const waitForPlaylist = setInterval(() => {
        if (fs.existsSync(outputPath)) {
          // Check if we have at least 2 segment files
          const segmentFiles = fs.readdirSync(outputDir).filter(f => f.endsWith('.ts'));

          if (segmentFiles.length >= 2) {
            clearInterval(waitForPlaylist);
            logger.info(`HLS playlist created for webcam ${cameraId} with ${segmentFiles.length} segments`);
            resolve(this.getStreamPath(cameraId));
          } else {
            checkCount++;
            if (checkCount % 4 === 0) { // Log every 2 seconds
              logger.debug(`Waiting for segments... (${segmentFiles.length}/2)`);
            }
          }
        }
      }, 500);

      setTimeout(() => {
        clearInterval(waitForPlaylist);
        if (!fs.existsSync(outputPath)) {
          const error = new Error('Playlist creation timeout');
          logger.error(error.message);
          logger.error(`FFmpeg stderr: ${stderrBuffer.slice(-500)}`);
          this.stopStream(cameraId);
          reject(error);
        } else {
          // Playlist exists but not enough segments - still resolve
          const segmentFiles = fs.readdirSync(outputDir).filter(f => f.endsWith('.ts'));
          logger.warn(`Timeout reached with only ${segmentFiles.length} segments, resolving anyway`);
          resolve(this.getStreamPath(cameraId));
        }
      }, 20000);
    });
  }

  /**
   * Start streaming from RTSP to HLS
   */
  async startStream(cameraId: string, rtspUrl: string): Promise<string> {
    // Check if already streaming
    if (this.activeSessions.has(cameraId)) {
      logger.info(`Stream already active for camera ${cameraId}`);
      return this.getStreamPath(cameraId);
    }

    const outputDir = path.join(this.streamDir, cameraId);

    // Create output directory
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const outputPath = path.join(outputDir, 'stream.m3u8');

    logger.info(`Starting stream for camera ${cameraId} from ${rtspUrl}`);

    return new Promise((resolve, reject) => {
      const stream = ffmpeg(rtspUrl)
        .inputOptions([
          '-rtsp_transport', 'tcp',
          '-analyzeduration', '5000000',
          '-probesize', '5000000',
          '-max_delay', '500000',
          '-timeout', '10000000',   // 10 second timeout in microseconds
          '-fflags', '+genpts'      // Generate presentation timestamps
        ])
        .outputOptions([
          '-c:v', 'libx264',            // Transcode HEVC to H.264 for iOS compatibility
          '-preset', 'ultrafast',       // Fast encoding
          '-tune', 'zerolatency',       // Low latency
          '-profile:v', 'baseline',     // iOS compatible H.264 profile
          '-level', '3.0',              // iOS compatible level
          '-pix_fmt', 'yuv420p',        // iOS compatible pixel format
          '-g', '30',                   // GOP size - balanced
          '-keyint_min', '30',          // Min keyframe interval
          '-sc_threshold', '0',         // Disable scene change detection
          '-b:v', '1500k',              // Lower bitrate for faster encoding
          '-maxrate', '1500k',          // Max bitrate
          '-bufsize', '3000k',          // Buffer size (2x bitrate)
          '-c:a', 'aac',                // Audio codec
          '-b:a', '128k',               // Audio bitrate
          '-ac', '2',                   // Audio channels
          '-ar', '44100',               // Audio sample rate
          '-f', 'hls',                  // HLS format
          '-hls_time', '2',             // 2 second segments - better stability
          '-hls_list_size', '5',        // Keep 5 segments - balance between latency and stability
          '-hls_flags', 'delete_segments+append_list', // Clean old segments
          '-hls_allow_cache', '0',      // Disable caching for live stream
          '-hls_segment_filename', path.join(outputDir, 'segment_%03d.ts'),
          '-start_number', '0'
        ])
        .output(outputPath)
        .on('start', (commandLine) => {
          logger.info(`FFmpeg process started for camera ${cameraId}`);
          logger.debug(`FFmpeg command: ${commandLine}`);

          // Store session
          this.activeSessions.set(cameraId, {
            cameraId,
            process: stream,
            outputDir,
            type: 'rtsp'
          });

          // Wait for the playlist file to be created AND have at least 2 segments
          let checkCount = 0;
          const waitForPlaylist = setInterval(() => {
            if (fs.existsSync(outputPath)) {
              // Check if we have at least 2 segment files
              const segmentFiles = fs.readdirSync(outputDir).filter(f => f.endsWith('.ts'));

              if (segmentFiles.length >= 2) {
                clearInterval(waitForPlaylist);
                logger.info(`HLS playlist created for camera ${cameraId} with ${segmentFiles.length} segments`);
                resolve(this.getStreamPath(cameraId));
              } else {
                checkCount++;
                if (checkCount % 4 === 0) { // Log every 2 seconds
                  logger.debug(`Waiting for segments... (${segmentFiles.length}/2)`);
                }
              }
            }
          }, 500);

          // Add a timeout for the playlist creation
          setTimeout(() => {
            clearInterval(waitForPlaylist);
            if (!fs.existsSync(outputPath)) {
              const error = new Error('Playlist creation timeout');
              logger.error(error.message);
              this.stopStream(cameraId);
              reject(error);
            } else {
              // Playlist exists but not enough segments - still resolve
              const segmentFiles = fs.readdirSync(outputDir).filter(f => f.endsWith('.ts'));
              logger.warn(`Timeout reached with only ${segmentFiles.length} segments, resolving anyway`);
              resolve(this.getStreamPath(cameraId));
            }
          }, 20000); // 20 seconds max wait for playlist
        })
        .on('error', (err, stdout, stderr) => {
          logger.error(`FFmpeg error for camera ${cameraId}:`, err.message);
          if (stderr) {
            // Log only the last 500 characters to avoid overwhelming logs
            const stderrStr = stderr.toString();
            logger.error(`FFmpeg stderr (last 500 chars): ${stderrStr.slice(-500)}`);
          }
          this.stopStream(cameraId);
          reject(new Error(`Failed to start stream: ${err.message}`));
        })
        .on('end', () => {
          logger.info(`Stream ended for camera ${cameraId}`);
          this.stopStream(cameraId);
        });

      // Start the stream
      stream.run();
    });
  }

  /**
   * Stop streaming for a camera
   */
  stopStream(cameraId: string): void {
    const session = this.activeSessions.get(cameraId);

    if (session) {
      logger.info(`Stopping stream for camera ${cameraId}`);

      try {
        // Handle both fluent-ffmpeg and native spawn processes
        if (session.type === 'webcam' && session.process.kill) {
          // Native child process
          session.process.kill('SIGTERM');
        } else if (session.process.kill) {
          // Fluent-ffmpeg process
          session.process.kill('SIGKILL');
        }
      } catch (error) {
        logger.error(`Error killing stream process: ${error}`);
      }

      // Clean up files
      try {
        if (fs.existsSync(session.outputDir)) {
          fs.rmSync(session.outputDir, { recursive: true, force: true });
        }
      } catch (error) {
        logger.error(`Error cleaning up stream directory: ${error}`);
      }

      this.activeSessions.delete(cameraId);
    }
  }

  /**
   * Stop all active streams
   */
  stopAllStreams(): void {
    logger.info('Stopping all active streams');
    this.activeSessions.forEach((_, cameraId) => {
      this.stopStream(cameraId);
    });
  }

  /**
   * Check if stream is active
   */
  isStreamActive(cameraId: string): boolean {
    return this.activeSessions.has(cameraId);
  }

  /**
   * Get stream path for a camera
   */
  getStreamPath(cameraId: string): string {
    return `/streams/${cameraId}/stream.m3u8`;
  }

  /**
   * Get absolute stream directory path
   */
  getStreamDir(): string {
    return this.streamDir;
  }

  /**
   * Get active sessions count
   */
  getActiveSessionsCount(): number {
    return this.activeSessions.size;
  }
}

// Singleton instance
export const streamingService = new StreamingService();

// Cleanup on process exit
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, stopping all streams');
  streamingService.stopAllStreams();
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, stopping all streams');
  streamingService.stopAllStreams();
});
