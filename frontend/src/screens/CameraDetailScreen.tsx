import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Alert, TouchableOpacity, ScrollView } from 'react-native';
import { cameraService, detectionsService } from '../services/api';
import HLSPlayer from '../components/HLSPlayer';
import BoundingBoxOverlay from '../components/BoundingBoxOverlay';
import { useSocket } from '../hooks/useSocket';
import { API_URL } from '@env';
import { Ionicons } from '@expo/vector-icons';

interface Camera {
  id: string;
  name: string;
  location: string;
  type?: string;
  ip?: string | null;
  port?: number | null;
  webcamId?: string | null;
  isActive: boolean;
  rtspUrl?: string | null;
  hasFlash?: boolean;
}

export default function CameraDetailScreen({ route, navigation }: any) {
  const { cameraId } = route.params;
  const [camera, setCamera] = useState<Camera | null>(null);
  const [loading, setLoading] = useState(true);
  const [streamUrl, setStreamUrl] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamLoading, setStreamLoading] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectionLoading, setDetectionLoading] = useState(false);
  const [liveDetections, setLiveDetections] = useState<any[]>([]);
  const [detectionTimestamps, setDetectionTimestamps] = useState<Map<string, number>>(new Map());

  const { subscribeToCamera, unsubscribeFromCamera, onLiveDetections, offLiveDetections } = useSocket();

  const updateHeader = (cameraData: Camera) => {
    navigation.setOptions({
      headerTitle: () => (
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {cameraData.name}
          </Text>
          <View style={[styles.headerStatusBadge, cameraData.isActive ? styles.headerActive : styles.headerInactive]} />
        </View>
      ),
      headerTitleAlign: 'center' as const,
    });
  };

  useEffect(() => {
    loadCamera();
    checkStreamStatus();
    checkDetectionStatus();

    // Wait a bit for socket to connect before subscribing
    const subscribeTimeout = setTimeout(() => {
      console.log('🔌 Attempting to subscribe to camera:', cameraId);
      const result = subscribeToCamera(cameraId);
      console.log('Subscription result:', result);
    }, 2000); // Increase to 2 seconds

    // Listen for live detections
    onLiveDetections((data: any) => {
      console.log('📡 Socket event received:', data);
      if (data.cameraId === cameraId) {
        console.log('✅ Received live detections for this camera:', data.detections);

        const now = Date.now();
        const newTimestamps = new Map(detectionTimestamps);

        // Update detections with current timestamp
        data.detections.forEach((detection: any) => {
          const key = detection.isKnown && detection.identity
            ? `known-${detection.identity}`
            : `unknown-${detection.boundingBox?.top}-${detection.boundingBox?.left}`;
          newTimestamps.set(key, now);
        });

        setDetectionTimestamps(newTimestamps);
        setLiveDetections(data.detections);
      }
    });

    // Cleanup old detections every second
    const cleanupInterval = setInterval(() => {
      const now = Date.now();
      const timeout = 5000; // 5 seconds timeout

      setDetectionTimestamps(prev => {
        const newMap = new Map(prev);
        let hasChanges = false;

        newMap.forEach((timestamp, key) => {
          if (now - timestamp > timeout) {
            newMap.delete(key);
            hasChanges = true;
          }
        });

        if (hasChanges) {
          // Clear detections if no active timestamps
          if (newMap.size === 0) {
            setLiveDetections([]);
          }
        }

        return newMap;
      });
    }, 1000);

    return () => {
      // Cleanup
      clearTimeout(subscribeTimeout);
      clearInterval(cleanupInterval);
      unsubscribeFromCamera(cameraId);
      offLiveDetections();
    };
  }, [cameraId]);

  const loadCamera = async () => {
    try {
      const response = await cameraService.getById(cameraId);
      const cameraData = response.data;
      setCamera(cameraData);
      updateHeader(cameraData);
    } catch (error) {
      console.error('Error loading camera:', error);
      Alert.alert('Error', 'No se pudo cargar la cámara');
    } finally {
      setLoading(false);
    }
  };

  const checkStreamStatus = async () => {
    try {
      const response = await cameraService.getStreamStatus(cameraId);
      setIsStreaming(response.data.isStreaming);
      if (response.data.hlsUrl) {
        setStreamUrl(response.data.hlsUrl);
      }
    } catch (error) {
      console.error('Error checking stream status:', error);
    }
  };

  const activateAndStartStream = async () => {
    setStreamLoading(true);
    try {
      // If camera is inactive, activate it first
      if (!camera?.isActive) {
        await cameraService.update(camera.id, { isActive: true });
        const updatedCamera = { ...camera, isActive: true };
        setCamera(updatedCamera);
        updateHeader(updatedCamera);
      }

      // Then start the stream
      const response = await cameraService.startStream(cameraId);
      let hlsUrl = response.data.hlsUrl;

      // Replace localhost with the actual API URL from env
      if (hlsUrl.includes('localhost')) {
        const apiUrl = API_URL || 'http://192.168.1.125:3000';
        hlsUrl = hlsUrl.replace('http://localhost:3000', apiUrl);
        console.log('🔄 Replaced localhost with:', apiUrl);
      }

      console.log('✅ Final HLS URL:', hlsUrl);
      setStreamUrl(hlsUrl);
      setIsStreaming(true);
      Alert.alert('Éxito', 'Stream iniciado correctamente');
    } catch (error: any) {
      console.error('Error starting stream:', error);
      Alert.alert('Error', error.response?.data?.error || 'No se pudo iniciar el stream');
    } finally {
      setStreamLoading(false);
    }
  };

  const stopStream = async () => {
    setStreamLoading(true);
    try {
      await cameraService.stopStream(cameraId);
      setStreamUrl(null);
      setIsStreaming(false);
      Alert.alert('Éxito', 'Stream detenido');
    } catch (error: any) {
      console.error('Error stopping stream:', error);
      Alert.alert('Error', error.response?.data?.error || 'No se pudo detener el stream');
    } finally {
      setStreamLoading(false);
    }
  };

  const toggleDetection = async () => {
    if (!camera?.isActive) {
      Alert.alert('Error', 'La cámara debe estar activa para usar detección');
      return;
    }

    setDetectionLoading(true);
    try {
      if (isDetecting) {
        await detectionsService.stopDetection(cameraId);
        setIsDetecting(false);
        Alert.alert('Éxito', 'Detección detenida');
      } else {
        await detectionsService.startDetection(cameraId, 3); // 3 seconds for faster testing
        setIsDetecting(true);
        Alert.alert('Éxito', 'Detección iniciada correctamente');
      }
    } catch (error: any) {
      console.error('Error toggling detection:', error);
      Alert.alert('Error', error.response?.data?.error || 'No se pudo cambiar el estado de detección');
    } finally {
      setDetectionLoading(false);
    }
  };

  const checkDetectionStatus = async () => {
    try {
      const response = await detectionsService.getDetectionStatus(cameraId);
      setIsDetecting(response.data.isActive);
    } catch (error) {
      console.error('Error checking detection status:', error);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  if (!camera) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Cámara no encontrada</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.locationContainer}>
            <Ionicons name="location-outline" size={18} color="#666" />
            <Text style={styles.location}>{camera.location}</Text>
          </View>
        </View>

        <View style={styles.streamContainer}>
          {isStreaming && streamUrl ? (
            <>
              <HLSPlayer
                hlsUrl={streamUrl}
                cameraId={camera.id}
                hasFlash={camera.hasFlash}
                onFlashToggle={async (enabled: boolean) => {
                  try {
                    await cameraService.controlFlash(camera.id, enabled);
                  } catch (error: any) {
                    console.error('Error controlling flash:', error);
                    Alert.alert('Error', error.response?.data?.error || 'No se pudo controlar el flash');
                    throw error;
                  }
                }}
                onError={(error) => {
                  console.error('Player error:', error);
                }}
              />
              {liveDetections.length > 0 && (
                <BoundingBoxOverlay
                  detections={liveDetections}
                  videoWidth={1280}
                  videoHeight={720}
                />
              )}
            </>
          ) : (
            <View style={styles.placeholder}>
              <Text style={styles.placeholderIcon}>📹</Text>
              <Text style={styles.placeholderText}>
                {!camera.isActive
                  ? 'Cámara desactivada'
                  : !isStreaming
                  ? 'Presiona "Iniciar Stream" para ver la cámara en vivo'
                  : 'Iniciando stream...'}
              </Text>
              {!camera.isActive && (
                <Text style={styles.placeholderSubtext}>
                  Activa la cámara primero para poder verla
                </Text>
              )}
            </View>
          )}
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.button, isStreaming ? styles.buttonDanger : styles.buttonPrimary]}
            onPress={isStreaming ? stopStream : activateAndStartStream}
            disabled={streamLoading}
          >
            {streamLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Text style={styles.buttonIcon}>
                  {isStreaming ? '⏹' : '▶'}
                </Text>
                <Text style={styles.buttonText}>
                  {isStreaming
                    ? 'Detener transmisión'
                    : camera.isActive
                      ? 'Iniciar transmisión'
                      : 'Activar e iniciar'}
                </Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, isDetecting ? styles.buttonWarning : styles.buttonSuccess]}
            onPress={toggleDetection}
            disabled={detectionLoading || !camera.isActive}
          >
            {detectionLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Text style={styles.buttonIcon}>
                  {isDetecting ? '⏸' : '🔍'}
                </Text>
                <Text style={styles.buttonText}>
                  {isDetecting ? 'Detener detección' : 'Iniciar detección'}
                </Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.buttonSecondary]}
            onPress={() => navigation.navigate('AddCamera', { cameraId: camera.id })}
          >
            <Text style={styles.buttonIcon}>✏️</Text>
            <Text style={styles.buttonText}>Editar cámara</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  header: {
    padding: 20,
    paddingTop: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  headerStatusBadge: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  headerActive: {
    backgroundColor: '#4CAF50',
  },
  headerInactive: {
    backgroundColor: '#757575',
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  location: {
    fontSize: 15,
    color: '#666',
  },
  streamContainer: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#000',
    overflow: 'hidden',
  },
  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  placeholderIcon: {
    fontSize: 64,
    marginBottom: 20,
  },
  placeholderText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 12,
  },
  placeholderSubtext: {
    color: '#aaa',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  actions: {
    padding: 20,
    gap: 14,
    backgroundColor: '#fff',
  },
  button: {
    height: 56,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3.84,
    elevation: 5,
  },
  buttonIcon: {
    fontSize: 20,
  },
  buttonPrimary: {
    backgroundColor: '#34C759',
  },
  buttonSuccess: {
    backgroundColor: '#34C759',
  },
  buttonWarning: {
    backgroundColor: '#FF9500',
  },
  buttonDanger: {
    backgroundColor: '#FF3B30',
  },
  buttonSecondary: {
    backgroundColor: '#007AFF',
  },
  buttonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  errorText: {
    fontSize: 18,
    color: '#666',
    textAlign: 'center',
  },
});
