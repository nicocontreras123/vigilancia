import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Image,
  TouchableOpacity,
  Modal,
  Dimensions,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Video, ResizeMode } from 'expo-av';
import { detectionsService } from '../services/api';
import { API_URL } from '@env';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface Detection {
  id: string;
  type: string;
  confidence: number;
  isKnown: boolean;
  timestamp: string;
  imageUrl?: string;
  videoClipUrl?: string;
  camera?: {
    id: string;
    name: string;
    location: string;
  };
  person?: {
    id: string;
    name: string;
    relationship: string;
  };
  pet?: {
    id: string;
    name: string;
    species: string;
  };
}

export default function DetectionDetailScreen({ route, navigation }: any) {
  const { detectionId } = route.params;
  const [detection, setDetection] = useState<Detection | null>(null);
  const [loading, setLoading] = useState(true);
  const [imageLoading, setImageLoading] = useState(true);
  const [imageError, setImageError] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [videoModalVisible, setVideoModalVisible] = useState(false);
  const [videoLoading, setVideoLoading] = useState(false);
  const videoRef = useRef<Video>(null);

  useEffect(() => {
    loadDetection();
  }, [detectionId]);

  const loadDetection = async () => {
    try {
      setLoading(true);
      const response = await detectionsService.getById(detectionId);
      setDetection(response.data);
    } catch (error: any) {
      console.error('Error loading detection:', error);
      Alert.alert('Error', 'No se pudo cargar la detección');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const getImageUri = () => {
    if (!detection?.imageUrl) return null;
    const baseUrl = API_URL || 'http://localhost:3000';
    const cleanBaseUrl = baseUrl.replace(/\/$/, '');
    return `${cleanBaseUrl}${detection.imageUrl}`;
  };

  const getVideoUri = () => {
    if (!detection?.videoClipUrl) return null;
    const baseUrl = API_URL || 'http://localhost:3000';
    const cleanBaseUrl = baseUrl.replace(/\/$/, '');
    return `${cleanBaseUrl}${detection.videoClipUrl}`;
  };

  const handlePlayVideo = () => {
    setVideoModalVisible(true);
    setVideoLoading(true);
  };

  const handleVideoLoad = () => {
    setVideoLoading(false);
  };

  const handleVideoError = (error: string) => {
    setVideoLoading(false);
    Alert.alert('Error', 'No se pudo cargar el video');
    console.error('Video error:', error);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getIdentity = () => {
    if (!detection) return '';
    if (detection.isKnown) {
      if (detection.type === 'PERSON' && detection.person) {
        return `${detection.person.name}${detection.person.relationship ? ` (${detection.person.relationship})` : ''}`;
      }
      if (detection.type === 'PET' && detection.pet) {
        return `${detection.pet.name} (${detection.pet.species})`;
      }
    }
    return detection.type === 'PERSON' ? 'Persona desconocida' : 'Mascota desconocida';
  };

  const imageUri = getImageUri();

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Cargando detección...</Text>
      </View>
    );
  }

  if (!detection) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={64} color="#ccc" />
        <Text style={styles.errorText}>Detección no encontrada</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Image Section */}
      {imageUri ? (
        <View style={styles.imageContainer}>
          <View style={styles.imageWrapper}>
            {imageLoading && (
              <View style={styles.imageLoadingOverlay}>
                <ActivityIndicator size="large" color="#007AFF" />
              </View>
            )}
            {imageError && (
              <View style={styles.imageErrorOverlay}>
                <Ionicons name="image-outline" size={48} color="#ccc" />
                <Text style={styles.imageErrorText}>No se pudo cargar la imagen</Text>
              </View>
            )}
            <Image
              source={{ uri: imageUri }}
              style={styles.detectionImage}
              resizeMode="cover"
              onLoadStart={() => {
                setImageLoading(true);
                setImageError(false);
              }}
              onLoadEnd={() => setImageLoading(false)}
              onError={() => {
                setImageError(true);
                setImageLoading(false);
              }}
            />
          </View>
          <TouchableOpacity
            style={styles.expandButton}
            onPress={() => setModalVisible(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="expand-outline" size={24} color="#fff" />
            <Text style={styles.expandButtonText}>Ampliar imagen</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.noImageContainer}>
          <Ionicons name="image-outline" size={64} color="#ccc" />
          <Text style={styles.noImageText}>No hay imagen disponible</Text>
        </View>
      )}

      {/* Details Section */}
      <View style={styles.detailsSection}>
        <View style={styles.detailCard}>
          <View style={styles.detailHeader}>
            <Ionicons name="person-outline" size={20} color="#007AFF" />
            <Text style={styles.detailTitle}>Identidad</Text>
          </View>
          <Text style={styles.detailValue}>{getIdentity()}</Text>
          {!detection.isKnown && (
            <View style={styles.unknownBadge}>
              <Text style={styles.unknownText}>Desconocido</Text>
            </View>
          )}
        </View>

        <View style={styles.detailCard}>
          <View style={styles.detailHeader}>
            <Ionicons name="analytics-outline" size={20} color="#007AFF" />
            <Text style={styles.detailTitle}>Confianza</Text>
          </View>
          <Text style={styles.detailValue}>
            {(detection.confidence * 100).toFixed(1)}%
          </Text>
        </View>

        <View style={styles.detailCard}>
          <View style={styles.detailHeader}>
            <Ionicons name="location-outline" size={20} color="#007AFF" />
            <Text style={styles.detailTitle}>Cámara</Text>
          </View>
          <Text style={styles.detailValue}>
            {detection.camera?.name || 'Cámara desconocida'}
          </Text>
          {detection.camera?.location && (
            <Text style={styles.detailSubtext}>{detection.camera.location}</Text>
          )}
        </View>

        <View style={styles.detailCard}>
          <View style={styles.detailHeader}>
            <Ionicons name="time-outline" size={20} color="#007AFF" />
            <Text style={styles.detailTitle}>Fecha y hora</Text>
          </View>
          <Text style={styles.detailValue}>{formatDate(detection.timestamp)}</Text>
        </View>

        <View style={styles.detailCard}>
          <View style={styles.detailHeader}>
            <Ionicons name="pricetag-outline" size={20} color="#007AFF" />
            <Text style={styles.detailTitle}>Tipo</Text>
          </View>
          <Text style={styles.detailValue}>
            {detection.type === 'PERSON' ? 'Persona' : 'Mascota'}
          </Text>
        </View>
      </View>

      {/* Video Section */}
      {getVideoUri() && (
        <View style={styles.videoSection}>
          <View style={styles.videoCard}>
            <View style={styles.videoHeader}>
              <Ionicons name="videocam-outline" size={24} color="#007AFF" />
              <Text style={styles.videoTitle}>Video de la detección</Text>
            </View>
            <Text style={styles.videoDescription}>
              Reproduce el video grabado durante la detección
            </Text>
            <TouchableOpacity
              style={styles.playVideoButton}
              onPress={handlePlayVideo}
              activeOpacity={0.8}
            >
              <Ionicons name="play" size={28} color="#fff" />
              <Text style={styles.playVideoButtonText}>Reproducir video</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Full Screen Image Modal */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <TouchableOpacity
            style={styles.modalCloseButton}
            onPress={() => setModalVisible(false)}
            activeOpacity={0.8}
          >
            <Ionicons name="close" size={32} color="#fff" />
          </TouchableOpacity>
          {imageUri && (
            <Image
              source={{ uri: imageUri }}
              style={styles.modalImage}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>

      {/* Video Player Modal */}
      <Modal
        visible={videoModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => {
          setVideoModalVisible(false);
          videoRef.current?.pauseAsync();
        }}
      >
        <View style={styles.videoModalContainer}>
          <TouchableOpacity
            style={styles.modalCloseButton}
            onPress={() => {
              setVideoModalVisible(false);
              videoRef.current?.pauseAsync();
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="close" size={32} color="#fff" />
          </TouchableOpacity>
          {getVideoUri() && (
            <>
              {videoLoading && (
                <View style={styles.videoLoadingOverlay}>
                  <ActivityIndicator size="large" color="#fff" />
                  <Text style={styles.videoLoadingText}>Cargando video...</Text>
                </View>
              )}
              <Video
                ref={videoRef}
                source={{ uri: getVideoUri()! }}
                style={styles.videoPlayer}
                useNativeControls
                resizeMode={ResizeMode.CONTAIN}
                onLoad={handleVideoLoad}
                onError={(error) => handleVideoError(error.toString())}
                shouldPlay={true}
              />
            </>
          )}
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  contentContainer: {
    paddingBottom: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  errorText: {
    marginTop: 16,
    fontSize: 18,
    color: '#999',
  },
  imageContainer: {
    backgroundColor: '#fff',
    padding: 20,
    marginBottom: 16,
    alignItems: 'center',
  },
  imageWrapper: {
    width: '100%',
    height: 300,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#f0f0f0',
    marginBottom: 16,
  },
  detectionImage: {
    width: '100%',
    height: '100%',
  },
  imageLoadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
  },
  imageErrorOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
  },
  imageErrorText: {
    marginTop: 8,
    fontSize: 14,
    color: '#999',
  },
  expandButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
  },
  expandButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  noImageContainer: {
    backgroundColor: '#fff',
    padding: 40,
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 200,
  },
  noImageText: {
    marginTop: 16,
    fontSize: 16,
    color: '#999',
  },
  detailsSection: {
    paddingHorizontal: 16,
    gap: 12,
  },
  detailCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  detailTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  detailValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  detailSubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 4,
  },
  unknownBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FF9500',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  unknownText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCloseButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  },
  videoSection: {
    paddingHorizontal: 16,
    marginTop: 16,
  },
  videoCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  videoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  videoTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  videoDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    lineHeight: 20,
  },
  playVideoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 12,
  },
  playVideoButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  videoModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoPlayer: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.7,
  },
  videoLoadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
  },
  videoLoadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#fff',
  },
});

