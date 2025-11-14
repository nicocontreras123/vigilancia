import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';

interface BoundingBox {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

interface Detection {
  type: string;
  confidence: number;
  isKnown: boolean;
  identity?: string;
  name?: string;
  boundingBox?: BoundingBox;
}

interface BoundingBoxOverlayProps {
  detections: Detection[];
  videoWidth: number;
  videoHeight: number;
}

export default function BoundingBoxOverlay({
  detections,
  videoWidth,
  videoHeight
}: BoundingBoxOverlayProps) {
  const screenWidth = Dimensions.get('window').width;
  const aspectRatio = 16 / 9;
  const displayHeight = screenWidth / aspectRatio;

  // Calculate scaling factors
  const scaleX = screenWidth / videoWidth;
  const scaleY = displayHeight / videoHeight;

  console.log('🎯 BoundingBoxOverlay render:', {
    detectionsCount: detections.length,
    detections,
    screenWidth,
    displayHeight,
    scaleX,
    scaleY
  });

  const renderBox = (detection: Detection, index: number) => {
    if (!detection.boundingBox) return null;

    const { top, right, bottom, left } = detection.boundingBox;

    // Convert coordinates to screen coordinates
    const boxLeft = left * scaleX;
    const boxTop = top * scaleY;
    const boxWidth = (right - left) * scaleX;
    const boxHeight = (bottom - top) * scaleY;

    // Determine color based on known/unknown
    const boxColor = detection.isKnown ? '#4CAF50' : '#FF3B30';

    // Create label with name if available
    let label: string;
    if (detection.isKnown && detection.name) {
      label = `${detection.name} (${Math.round(detection.confidence * 100)}%)`;
    } else if (detection.isKnown) {
      label = `Conocido (${Math.round(detection.confidence * 100)}%)`;
    } else {
      label = `Desconocido (${Math.round(detection.confidence * 100)}%)`;
    }

    return (
      <View
        key={index}
        style={[
          styles.boundingBox,
          {
            left: boxLeft,
            top: boxTop,
            width: boxWidth,
            height: boxHeight,
            borderColor: boxColor,
          }
        ]}
      >
        <View style={[styles.label, { backgroundColor: boxColor }]}>
          <Text style={styles.labelText}>{label}</Text>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { width: screenWidth, height: displayHeight }]}>
      {detections.map((detection, index) => renderBox(detection, index))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 10,
  },
  boundingBox: {
    position: 'absolute',
    borderWidth: 3,
    borderRadius: 4,
  },
  label: {
    position: 'absolute',
    top: -24,
    left: 0,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  labelText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
});
