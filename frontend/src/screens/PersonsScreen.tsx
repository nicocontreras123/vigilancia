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
  TextInput,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { personsService } from '../services/api';
import * as ImagePicker from 'expo-image-picker';

interface Person {
  id: string;
  name: string;
  relationship?: string;
  photos: Array<{ id: string; url: string }>;
  _count?: { detections: number };
  createdAt: string;
}

export default function PersonsScreen({ navigation }: any) {
  const [persons, setPersons] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPersonName, setNewPersonName] = useState('');
  const [newPersonRelationship, setNewPersonRelationship] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    loadPersons();
  }, []);

  const loadPersons = async () => {
    try {
      setLoading(true);
      const response = await personsService.getAll();
      setPersons(response.data);
    } catch (error: any) {
      console.error('Error loading persons:', error);
      Alert.alert('Error', 'No se pudieron cargar las personas');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadPersons();
    setRefreshing(false);
  }, []);

  const handleAddPerson = async () => {
    if (!newPersonName.trim()) {
      Alert.alert('Error', 'El nombre es requerido');
      return;
    }

    setAdding(true);
    try {
      const response = await personsService.create({
        name: newPersonName.trim(),
        relationship: newPersonRelationship.trim() || null,
      });

      // After creating, prompt to add photos
      Alert.alert(
        'Persona creada',
        '¿Deseas agregar fotos ahora para entrenar el reconocimiento?',
        [
          {
            text: 'Más tarde',
            style: 'cancel',
            onPress: () => {
              setShowAddModal(false);
              setNewPersonName('');
              setNewPersonRelationship('');
              loadPersons();
            },
          },
          {
            text: 'Sí, agregar fotos',
            onPress: () => {
              setShowAddModal(false);
              setNewPersonName('');
              setNewPersonRelationship('');
              loadPersons();
              setTimeout(() => handleUploadPhotos(response.data.id), 500);
            },
          },
        ]
      );
    } catch (error: any) {
      console.error('Error creating person:', error);
      Alert.alert('Error', 'No se pudo crear la persona');
    } finally {
      setAdding(false);
    }
  };

  const handleUploadPhotos = async (personId: string) => {
    // Request permission
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Error', 'Se necesita permiso para acceder a la galería');
      return;
    }

    // Pick multiple images
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets.length > 0) {
      Alert.alert(
        'Subiendo fotos',
        `Subiendo ${result.assets.length} foto(s) y entrenando modelo...`,
        [{ text: 'OK' }]
      );

      try {
        const formData = new FormData();

        result.assets.forEach((asset, index) => {
          const uri = asset.uri;
          const filename = uri.split('/').pop() || `photo_${index}.jpg`;
          const match = /\.(\w+)$/.exec(filename);
          const type = match ? `image/${match[1]}` : 'image/jpeg';

          formData.append('photos', {
            uri,
            name: filename,
            type,
          } as any);
        });

        await personsService.uploadPhotos(personId, formData);

        Alert.alert(
          'Éxito',
          `${result.assets.length} foto(s) subidas y modelo entrenado correctamente`
        );
        loadPersons();
      } catch (error: any) {
        console.error('Error uploading photos:', error);
        Alert.alert(
          'Error',
          error.response?.data?.error || 'No se pudieron subir las fotos'
        );
      }
    }
  };

  const handleDeletePerson = (person: Person) => {
    Alert.alert(
      'Eliminar persona',
      `¿Estás seguro de eliminar a ${person.name}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await personsService.delete(person.id);
              Alert.alert('Éxito', 'Persona eliminada');
              loadPersons();
            } catch (error) {
              console.error('Error deleting person:', error);
              Alert.alert('Error', 'No se pudo eliminar la persona');
            }
          },
        },
      ]
    );
  };

  const renderPerson = ({ item }: { item: Person }) => (
    <TouchableOpacity
      style={styles.personCard}
      onPress={() => handleUploadPhotos(item.id)}
      activeOpacity={0.7}
    >
      <View style={styles.personIcon}>
        <Ionicons name="person" size={32} color="#007AFF" />
      </View>

      <View style={styles.personContent}>
        <Text style={styles.personName}>{item.name}</Text>
        {item.relationship && (
          <Text style={styles.personRelationship}>{item.relationship}</Text>
        )}
        <View style={styles.personStats}>
          <View style={styles.stat}>
            <Ionicons name="images-outline" size={14} color="#666" />
            <Text style={styles.statText}>{item.photos?.length || 0} fotos</Text>
          </View>
          <View style={styles.stat}>
            <Ionicons name="eye-outline" size={14} color="#666" />
            <Text style={styles.statText}>
              {item._count?.detections || 0} detecciones
            </Text>
          </View>
        </View>
      </View>

      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => handleDeletePerson(item)}
      >
        <Ionicons name="trash-outline" size={20} color="#f44336" />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="people-outline" size={64} color="#ccc" />
      <Text style={styles.emptyText}>No hay personas registradas</Text>
      <Text style={styles.emptySubtext}>
        Agrega personas conocidas para entrenar el sistema de reconocimiento
      </Text>
    </View>
  );

  const renderHeader = () => (
    <View style={styles.header}>
      <Text style={styles.subtitle}>
        {persons.length} {persons.length === 1 ? 'persona' : 'personas'}
      </Text>
    </View>
  );

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Cargando personas...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={persons}
        keyExtractor={(item) => item.id}
        renderItem={renderPerson}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#007AFF"
          />
        }
        contentContainerStyle={persons.length === 0 ? styles.emptyList : undefined}
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => setShowAddModal(true)}
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      {/* Add Person Modal */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Agregar Persona</Text>

            <TextInput
              style={styles.input}
              placeholder="Nombre *"
              value={newPersonName}
              onChangeText={setNewPersonName}
              autoFocus
            />

            <TextInput
              style={styles.input}
              placeholder="Relación (ej: Familiar, Amigo)"
              value={newPersonRelationship}
              onChangeText={setNewPersonRelationship}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonCancel]}
                onPress={() => {
                  setShowAddModal(false);
                  setNewPersonName('');
                  setNewPersonRelationship('');
                }}
                disabled={adding}
              >
                <Text style={styles.modalButtonTextCancel}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonConfirm]}
                onPress={handleAddPerson}
                disabled={adding}
              >
                {adding ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.modalButtonText}>Crear</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    fontWeight: '500',
  },
  personCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    marginHorizontal: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 6,
  },
  personIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  personContent: {
    flex: 1,
  },
  personName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  personRelationship: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  personStats: {
    flexDirection: 'row',
    gap: 16,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 12,
    color: '#666',
  },
  deleteButton: {
    padding: 8,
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
  fab: {
    position: 'absolute',
    bottom: 28,
    right: 28,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 28,
    width: '85%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 24,
  },
  input: {
    height: 54,
    borderWidth: 2,
    borderColor: '#e9ecef',
    borderRadius: 12,
    paddingHorizontal: 18,
    fontSize: 16,
    marginBottom: 16,
    backgroundColor: '#f8f9fa',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  modalButton: {
    flex: 1,
    height: 50,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalButtonCancel: {
    backgroundColor: '#f5f5f5',
  },
  modalButtonConfirm: {
    backgroundColor: '#007AFF',
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  modalButtonTextCancel: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
});
