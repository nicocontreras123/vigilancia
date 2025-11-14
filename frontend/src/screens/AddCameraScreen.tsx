import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Switch,
} from 'react-native';
import { cameraService } from '../services/api';

type CameraType = 'RTSP' | 'WEBCAM';

export default function AddCameraScreen({ navigation, route }: any) {
  const cameraId = route?.params?.cameraId;
  const isEditing = !!cameraId;
  const [loading, setLoading] = useState(false);
  const [loadingCamera, setLoadingCamera] = useState(isEditing);

  // Common fields
  const [cameraType, setCameraType] = useState<CameraType>('WEBCAM');
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [hasFlash, setHasFlash] = useState(false);
  const [isActive, setIsActive] = useState(true);

  // RTSP fields
  const [ip, setIp] = useState('');
  const [port, setPort] = useState('554');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // Webcam fields
  const [webcamId, setWebcamId] = useState('0');

  useEffect(() => {
    if (isEditing) {
      loadCamera();
      navigation.setOptions({ title: 'Editar cámara' });
    } else {
      navigation.setOptions({ title: 'Agregar cámara' });
    }
  }, [cameraId, navigation]);

  const loadCamera = async () => {
    try {
      setLoadingCamera(true);
      const response = await cameraService.getById(cameraId);
      const camera = response.data;

      setName(camera.name || '');
      setLocation(camera.location || '');
      setCameraType(camera.type || 'WEBCAM');
      setHasFlash(camera.hasFlash || false);
      setIsActive(camera.isActive !== undefined ? camera.isActive : true);

      if (camera.type === 'RTSP') {
        setIp(camera.ip || '');
        setPort(camera.port?.toString() || '554');
        setUsername(camera.username || '');
        // Password no se carga por seguridad
      } else {
        setWebcamId(camera.webcamId || '0');
      }
    } catch (error: any) {
      console.error('Error loading camera:', error);
      Alert.alert('Error', 'No se pudo cargar la cámara');
      navigation.goBack();
    } finally {
      setLoadingCamera(false);
    }
  };

  const handleSubmit = async () => {
    // Validar campos comunes
    if (!name.trim() || !location.trim()) {
      Alert.alert('Error', 'Por favor completa todos los campos requeridos');
      return;
    }

    // Validar según tipo
    if (cameraType === 'RTSP') {
      if (!ip.trim() || !port.trim() || !username.trim()) {
        Alert.alert('Error', 'Por favor completa todos los campos de la cámara RTSP');
        return;
      }
      // Password solo es requerido al crear, no al editar
      if (!isEditing && !password.trim()) {
        Alert.alert('Error', 'La contraseña es requerida');
        return;
      }
    }

    setLoading(true);

    try {
      const cameraData: any = {
        name: name.trim(),
        location: location.trim(),
        type: cameraType,
        hasFlash,
        isActive,
      };

      if (cameraType === 'RTSP') {
        cameraData.ip = ip.trim();
        cameraData.port = parseInt(port);
        cameraData.username = username.trim();
        // Solo incluir password si se proporcionó (al editar puede estar vacío)
        if (password.trim()) {
          cameraData.password = password.trim();
        }
      } else {
        cameraData.webcamId = webcamId.trim() || '0';
      }

      if (isEditing) {
        await cameraService.update(cameraId, cameraData);
        Alert.alert('Éxito', 'Cámara actualizada correctamente', [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]);
      } else {
        await cameraService.create(cameraData);
        Alert.alert('Éxito', 'Cámara agregada correctamente', [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]);
      }
    } catch (error: any) {
      console.error(`Error ${isEditing ? 'updating' : 'creating'} camera:`, error);
      Alert.alert(
        'Error',
        error.response?.data?.error || `No se pudo ${isEditing ? 'actualizar' : 'agregar'} la cámara`
      );
    } finally {
      setLoading(false);
    }
  };

  if (loadingCamera) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Cargando cámara...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        {/* Tipo de Cámara */}
        <Text style={styles.sectionTitle}>Tipo de Cámara</Text>
        <View style={styles.typeSelector}>
          <TouchableOpacity
            style={[
              styles.typeButton,
              cameraType === 'WEBCAM' && styles.typeButtonActive,
            ]}
            onPress={() => setCameraType('WEBCAM')}
          >
            <Text
              style={[
                styles.typeButtonText,
                cameraType === 'WEBCAM' && styles.typeButtonTextActive,
              ]}
            >
              Webcam
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.typeButton,
              cameraType === 'RTSP' && styles.typeButtonActive,
            ]}
            onPress={() => setCameraType('RTSP')}
          >
            <Text
              style={[
                styles.typeButtonText,
                cameraType === 'RTSP' && styles.typeButtonTextActive,
              ]}
            >
              RTSP
            </Text>
          </TouchableOpacity>
        </View>

        {/* Campos Comunes */}
        <Text style={styles.label}>Nombre *</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Ej: Cámara Principal"
          placeholderTextColor="#999"
        />

        <Text style={styles.label}>Ubicación *</Text>
        <TextInput
          style={styles.input}
          value={location}
          onChangeText={setLocation}
          placeholder="Ej: Entrada Principal"
          placeholderTextColor="#999"
        />

        {/* Flash Support */}
        <View style={styles.switchContainer}>
          <View style={styles.switchLabelContainer}>
            <Text style={styles.label}>Tiene flash</Text>
            <Text style={styles.helpText}>
              Activa si la cámara tiene flash integrado
            </Text>
          </View>
          <Switch
            value={hasFlash}
            onValueChange={setHasFlash}
            trackColor={{ false: '#ddd', true: '#007AFF' }}
            thumbColor="#fff"
          />
        </View>

        {/* Active Status */}
        <View style={styles.switchContainer}>
          <View style={styles.switchLabelContainer}>
            <Text style={styles.label}>Activa</Text>
            <Text style={styles.helpText}>
              La cámara estará disponible para uso
            </Text>
          </View>
          <Switch
            value={isActive}
            onValueChange={setIsActive}
            trackColor={{ false: '#ddd', true: '#4CAF50' }}
            thumbColor="#fff"
          />
        </View>

        {/* Campos específicos de Webcam */}
        {cameraType === 'WEBCAM' && (
          <>
            <Text style={styles.label}>ID de Webcam (opcional)</Text>
            <TextInput
              style={styles.input}
              value={webcamId}
              onChangeText={setWebcamId}
              placeholder="0 (por defecto)"
              placeholderTextColor="#999"
              keyboardType="number-pad"
            />
            <Text style={styles.helpText}>
              Normalmente 0 para la cámara principal. Si tienes múltiples cámaras, prueba con 1, 2, etc.
            </Text>
          </>
        )}

        {/* Campos específicos de RTSP */}
        {cameraType === 'RTSP' && (
          <>
            <Text style={styles.label}>Dirección IP *</Text>
            <TextInput
              style={styles.input}
              value={ip}
              onChangeText={setIp}
              placeholder="192.168.1.100"
              placeholderTextColor="#999"
              keyboardType="numeric"
            />

            <Text style={styles.label}>Puerto *</Text>
            <TextInput
              style={styles.input}
              value={port}
              onChangeText={setPort}
              placeholder="554"
              placeholderTextColor="#999"
              keyboardType="number-pad"
            />

            <Text style={styles.label}>Usuario *</Text>
            <TextInput
              style={styles.input}
              value={username}
              onChangeText={setUsername}
              placeholder="admin"
              placeholderTextColor="#999"
              autoCapitalize="none"
            />

            <Text style={styles.label}>Contraseña {isEditing ? '(dejar vacío para no cambiar)' : '*'}</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder={isEditing ? "Dejar vacío para mantener la actual" : "••••••••"}
              placeholderTextColor="#999"
              secureTextEntry
            />
          </>
        )}

        {/* Botón de Guardar */}
        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading || loadingCamera}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>
              {isEditing ? 'Guardar Cambios' : 'Agregar Cámara'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
    marginTop: 8,
  },
  typeSelector: {
    flexDirection: 'row',
    marginBottom: 24,
    gap: 12,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#ddd',
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  typeButtonActive: {
    borderColor: '#007AFF',
    backgroundColor: '#007AFF',
  },
  typeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  typeButtonTextActive: {
    color: '#fff',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
  },
  helpText: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
    fontStyle: 'italic',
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
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    marginTop: 16,
  },
  switchLabelContainer: {
    flex: 1,
    marginRight: 12,
  },
  submitButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 32,
    marginBottom: 24,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
