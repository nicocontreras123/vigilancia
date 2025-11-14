import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface DetectionCardProps {
  detection: {
    id: string;
    type: string;
    confidence: number;
    isKnown: boolean;
    timestamp: string;
    camera?: {
      name: string;
      location: string;
    };
    person?: {
      name: string;
      relationship: string;
    };
    pet?: {
      name: string;
      species: string;
    };
  };
  onPress?: () => void;
}

export default function DetectionCard({ detection, onPress }: DetectionCardProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Ahora mismo';
    if (diffMins < 60) return `Hace ${diffMins}m`;
    if (diffHours < 24) return `Hace ${diffHours}h`;
    if (diffDays < 7) return `Hace ${diffDays}d`;

    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getIdentity = () => {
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

  return (
    <TouchableOpacity
      style={[
        styles.card,
        !detection.isKnown && styles.cardUnknown
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >

      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.identity}>{getIdentity()}</Text>
          {!detection.isKnown && (
            <View style={styles.unknownBadge}>
              <Text style={styles.unknownText}>!</Text>
            </View>
          )}
        </View>

        <View style={styles.details}>
          <View style={styles.detailRow}>
            <Ionicons name="location-outline" size={14} color="#666" />
            <Text style={styles.detailText}>
              {detection.camera?.name || 'Cámara'} - {detection.camera?.location || 'Sin ubicación'}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Ionicons name="time-outline" size={14} color="#666" />
            <Text style={styles.detailText}>{formatDate(detection.timestamp)}</Text>
          </View>
        </View>
      </View>

      <Ionicons name="chevron-forward" size={20} color="#ccc" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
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
  cardUnknown: {
    borderLeftWidth: 5,
    borderLeftColor: '#FF9500',
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  identity: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1a1a1a',
    flex: 1,
  },
  unknownBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FF9500',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
    shadowColor: '#FF9500',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  unknownText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: 'bold',
  },
  details: {
    gap: 6,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailText: {
    fontSize: 14,
    color: '#6c757d',
    fontWeight: '500',
  },
});
