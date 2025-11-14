import React, { useState, useRef, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';

interface HLSPlayerProps {
  hlsUrl: string | null;
  onError?: (error: string) => void;
  cameraId?: string;
  hasFlash?: boolean;
  onFlashToggle?: (enabled: boolean) => void;
}

export default function HLSPlayer({ hlsUrl, onError, cameraId, hasFlash, onFlashToggle }: HLSPlayerProps) {
  const videoRef = useRef<Video>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [bufferingCount, setBufferingCount] = useState(0);
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [flashLoading, setFlashLoading] = useState(false);
  const bufferingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (hlsUrl) {
      console.log('🎬 HLSPlayer loading stream from:', hlsUrl);
      setIsLoading(true);
      setError(null);
      setBufferingCount(0);
    }

    // Cleanup on unmount
    return () => {
      if (bufferingTimeoutRef.current) {
        clearTimeout(bufferingTimeoutRef.current);
      }
    };
  }, [hlsUrl]);

  const handlePlaybackStatusUpdate = (status: AVPlaybackStatus) => {
    console.log('📊 Playback Status:', JSON.stringify(status, null, 2));

    if (!status.isLoaded) {
      console.log('❌ Video not loaded');
      if (status.error) {
        console.error('❌ Playback error details:', status.error);
        const errorMessage = `Error de reproducción: ${status.error}`;
        setError(errorMessage);
        setIsLoading(false);
        onError?.(errorMessage);
      }
    } else {
      console.log('✅ Video is loaded');
      console.log('▶️ Is playing:', status.isPlaying);
      console.log('⏸️ Is buffering:', status.isBuffering);
      console.log('🎵 Duration:', status.durationMillis);
      console.log('⏱️ Position:', status.positionMillis);

      // Only hide loading once video is actually playing
      if (status.isPlaying && !status.isBuffering) {
        console.log('✅ Video started playing - hiding loader');
        setIsLoading(false);
        setBufferingCount(0);
        // Clear any buffering timeout
        if (bufferingTimeoutRef.current) {
          clearTimeout(bufferingTimeoutRef.current);
          bufferingTimeoutRef.current = null;
        }
      }
      setIsPlaying(status.isPlaying);

      // Auto-retry if stuck buffering for too long
      if (status.isBuffering && !status.isPlaying) {
        console.log('⏳ Buffering...');

        // If we're stuck buffering, try to reload after 5 seconds
        if (!bufferingTimeoutRef.current) {
          bufferingTimeoutRef.current = setTimeout(() => {
            console.log('⚠️ Stuck buffering, attempting reload...');
            setBufferingCount(prev => prev + 1);
            reload();
          }, 5000);
        }
      } else {
        // Clear timeout if we're not buffering
        if (bufferingTimeoutRef.current) {
          clearTimeout(bufferingTimeoutRef.current);
          bufferingTimeoutRef.current = null;
        }
      }
    }
  };

  const handleLoad = () => {
    console.log('✅ Video loaded successfully');
    setIsLoading(false);
    setError(null);
  };

  const handleError = (err: string) => {
    console.error('❌ Video error:', err);
    const errorMessage = `Error al cargar el video: ${err}`;
    setError(errorMessage);
    setIsLoading(false);
    onError?.(errorMessage);
  };

  const togglePlayPause = async () => {
    if (videoRef.current) {
      if (isPlaying) {
        await videoRef.current.pauseAsync();
      } else {
        await videoRef.current.playAsync();
      }
    }
  };

  const reload = async () => {
    if (videoRef.current && hlsUrl) {
      setError(null);
      setIsLoading(true);
      await videoRef.current.unloadAsync();
      await videoRef.current.loadAsync(
        { uri: hlsUrl },
        { shouldPlay: true }
      );
    }
  };

  const toggleFlash = async () => {
    if (!cameraId || !hasFlash || flashLoading) return;
    
    setFlashLoading(true);
    try {
      const newState = !flashEnabled;
      if (onFlashToggle) {
        await onFlashToggle(newState);
        setFlashEnabled(newState);
      }
    } catch (error) {
      console.error('Error toggling flash:', error);
    } finally {
      setFlashLoading(false);
    }
  };

  if (!hlsUrl) {
    console.log('⚠️ No HLS URL provided');
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>No hay URL de stream disponible</Text>
      </View>
    );
  }

  console.log('🎥 Rendering Video component with URL:', hlsUrl);

  return (
    <View style={styles.container}>
      <Video
        ref={videoRef}
        source={{
          uri: hlsUrl,
          overrideFileExtensionAndroid: 'm3u8',
        }}
        style={styles.video}
        useNativeControls={true}
        resizeMode={ResizeMode.COVER}
        shouldPlay={true}
        isLooping={false}
        isMuted={false}
        progressUpdateIntervalMillis={1000}
        onPlaybackStatusUpdate={handlePlaybackStatusUpdate}
        onLoad={handleLoad}
        onError={handleError}
        videoStyle={styles.video}
      />

      {isLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.loadingText}>Conectando al stream...</Text>
        </View>
      )}

      {error && (
        <View style={styles.errorOverlay}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={reload}>
            <Text style={styles.retryButtonText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Flash button - always visible if camera has flash */}
      {hasFlash && cameraId && (
        <View style={styles.flashButtonContainer}>
          <TouchableOpacity
            style={[styles.controlButton, flashEnabled && styles.flashButtonActive]}
            onPress={toggleFlash}
            disabled={flashLoading}
          >
            {flashLoading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons 
                name={flashEnabled ? 'flash' : 'flash-outline'} 
                size={24} 
                color="#fff" 
              />
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* Other controls - only visible when video is loaded */}
      {!isLoading && !error && (
        <View style={styles.controls}>
          <TouchableOpacity
            style={styles.controlButton}
            onPress={togglePlayPause}
          >
            <Text style={styles.controlButtonText}>
              {isPlaying ? '⏸' : '▶'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.controlButton}
            onPress={reload}
          >
            <Text style={styles.controlButtonText}>🔄</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    marginTop: 10,
    fontSize: 14,
  },
  errorOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  controls: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    flexDirection: 'row',
    gap: 10,
  },
  flashButtonContainer: {
    position: 'absolute',
    top: 20,
    right: 20,
    zIndex: 10,
  },
  controlButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  controlButtonText: {
    fontSize: 24,
  },
  flashButtonActive: {
    backgroundColor: 'rgba(255, 215, 0, 0.8)',
    borderColor: '#FFD700',
  },
});
