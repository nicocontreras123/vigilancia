import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { detectionsService } from '../services/api';
import DetectionCard from '../components/DetectionCard';

export default function DetectionsScreen({ navigation }: any) {
  const [detections, setDetections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'all' | 'known' | 'unknown'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'PERSON' | 'PET'>('all');

  useEffect(() => {
    loadDetections();
  }, [filter, typeFilter]);

  const loadDetections = async () => {
    try {
      setLoading(true);

      const params: any = {
        limit: 50,
        offset: 0,
      };

      if (filter === 'known') {
        params.isKnown = 'true';
      } else if (filter === 'unknown') {
        params.isKnown = 'false';
      }

      if (typeFilter !== 'all') {
        params.type = typeFilter;
      }

      const response = await detectionsService.getAll(params);
      setDetections(response.data);
    } catch (error: any) {
      console.error('Error loading detections:', error);
      Alert.alert('Error', 'No se pudieron cargar las detecciones');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadDetections();
    setRefreshing(false);
  }, [filter, typeFilter]);

  const handleDetectionPress = (detection: any) => {
    navigation.navigate('DetectionDetail', { detectionId: detection.id });
  };

  const renderFilterButton = (
    label: string,
    value: 'all' | 'known' | 'unknown',
    icon: string
  ) => (
    <TouchableOpacity
      style={[
        styles.filterButton,
        filter === value && styles.filterButtonActive
      ]}
      onPress={() => setFilter(value)}
    >
      <Ionicons
        name={icon as any}
        size={20}
        color={filter === value ? '#fff' : '#666'}
      />
      <Text style={[
        styles.filterButtonText,
        filter === value && styles.filterButtonTextActive
      ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderTypeFilterButton = (
    label: string,
    value: 'all' | 'PERSON' | 'PET',
    icon: string
  ) => (
    <TouchableOpacity
      style={[
        styles.typeFilterButton,
        typeFilter === value && styles.typeFilterButtonActive
      ]}
      onPress={() => setTypeFilter(value)}
    >
      <Ionicons
        name={icon as any}
        size={18}
        color={typeFilter === value ? '#007AFF' : '#999'}
      />
      <Text style={[
        styles.typeFilterButtonText,
        typeFilter === value && styles.typeFilterButtonTextActive
      ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="eye-off-outline" size={64} color="#ccc" />
      <Text style={styles.emptyText}>No hay detecciones</Text>
      <Text style={styles.emptySubtext}>
        Las detecciones aparecerán aquí cuando el sistema identifique personas o mascotas
      </Text>
    </View>
  );

  const renderHeader = () => (
    <View style={styles.header}>
      <Text style={styles.subtitle}>
        {detections.length} {detections.length === 1 ? 'detección' : 'detecciones'}
      </Text>

      {/* Status Filters */}
      <View style={styles.filterContainer}>
        {renderFilterButton('Todas', 'all', 'albums-outline')}
        {renderFilterButton('Conocidas', 'known', 'checkmark-circle-outline')}
        {renderFilterButton('Desconocidas', 'unknown', 'alert-circle-outline')}
      </View>

      {/* Type Filters */}
      <View style={styles.typeFilterContainer}>
        {renderTypeFilterButton('Todas', 'all', 'filter-outline')}
        {renderTypeFilterButton('Personas', 'PERSON', 'person-outline')}
        {renderTypeFilterButton('Mascotas', 'PET', 'paw-outline')}
      </View>
    </View>
  );

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Cargando detecciones...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={detections}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <DetectionCard
            detection={item}
            onPress={() => handleDetectionPress(item)}
          />
        )}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#007AFF"
          />
        }
        contentContainerStyle={detections.length === 0 ? styles.emptyList : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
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
  header: {
    backgroundColor: '#fff',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  subtitle: {
    fontSize: 15,
    color: '#8E8E93',
    marginBottom: 16,
    fontWeight: '500',
  },
  filterContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  filterButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#f8f9fa',
    borderWidth: 2,
    borderColor: '#e9ecef',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  filterButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  filterButtonTextActive: {
    color: '#fff',
  },
  typeFilterContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  typeFilterButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  typeFilterButtonActive: {
    backgroundColor: '#E3F2FD',
    borderColor: '#007AFF',
  },
  typeFilterButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#999',
  },
  typeFilterButtonTextActive: {
    color: '#007AFF',
  },
  emptyList: {
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingTop: 60,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#999',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    lineHeight: 20,
  },
});
