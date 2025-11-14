import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { cameraService } from '../services/api';

interface Camera {
  id: string;
  name: string;
  location: string;
  type: 'RTSP' | 'WEBCAM';
  ip?: string;
  port?: number;
  webcamId?: string;
  isActive: boolean;
}

export default function CamerasScreen({ navigation }: any) {
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadCameras();
  }, []);

  const loadCameras = async () => {
    try {
      const response = await cameraService.getAll();
      setCameras(response.data);
    } catch (error) {
      console.error('Error loading cameras:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadCameras();
  };

  const renderCamera = ({ item }: { item: Camera }) => (
    <TouchableOpacity
      style={styles.cameraCard}
      onPress={() => navigation.navigate('CameraDetail', { cameraId: item.id })}
    >
      <View style={styles.cameraHeader}>
        <Text style={styles.cameraName}>{item.name}</Text>
        <View style={[styles.statusDot, item.isActive ? styles.active : styles.inactive]} />
      </View>
      <Text style={styles.cameraLocation}>{item.location}</Text>
      <Text style={styles.cameraType}>
        {item.type === 'WEBCAM' ? '📹 Webcam' : '📡 RTSP'}
      </Text>
      {item.type === 'RTSP' && item.ip && (
        <Text style={styles.cameraIp}>
          {item.ip}:{item.port}
        </Text>
      )}
      {item.type === 'WEBCAM' && (
        <Text style={styles.cameraIp}>
          Device ID: {item.webcamId || '0'}
        </Text>
      )}
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={cameras}
        renderItem={renderCamera}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No hay cámaras configuradas</Text>
            <Text style={styles.emptySubtext}>
              Agrega una cámara para comenzar el monitoreo
            </Text>
          </View>
        }
      />

      {/* Floating Add Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddCamera')}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  list: {
    padding: 16,
    paddingTop: 60,
  },
  cameraCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cameraHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cameraName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  active: {
    backgroundColor: '#4CAF50',
  },
  inactive: {
    backgroundColor: '#999',
  },
  cameraLocation: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  cameraType: {
    fontSize: 13,
    color: '#007AFF',
    marginBottom: 4,
    fontWeight: '500',
  },
  cameraIp: {
    fontSize: 12,
    color: '#999',
    fontFamily: 'monospace',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  fabText: {
    fontSize: 32,
    color: '#fff',
    fontWeight: 'bold',
  },
});
