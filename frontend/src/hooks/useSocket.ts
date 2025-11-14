import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { API_URL } from '@env';

let socket: Socket | null = null;

export const useSocket = () => {
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Initialize socket connection if not exists
    if (!socket) {
      const socketUrl = API_URL || 'http://localhost:3000';
      console.log('🔌 Initializing Socket.IO connection to:', socketUrl);

      socket = io(socketUrl, {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 5
      });

      socket.on('connect', () => {
        console.log('✅ Socket connected:', socket?.id);
        setIsConnected(true);
      });

      socket.on('disconnect', () => {
        console.log('❌ Socket disconnected');
        setIsConnected(false);
      });

      socket.on('connect_error', (error) => {
        console.error('⚠️ Socket connection error:', error.message);
      });

      // Debug: listen to all events
      socket.onAny((eventName, ...args) => {
        console.log(`📨 Socket event: ${eventName}`, args);
      });
    }

    return () => {
      // Don't disconnect on unmount, keep connection alive
    };
  }, []);

  const subscribeToCamera = (cameraId: string) => {
    if (socket && socket.connected) {
      socket.emit('subscribe-stream', cameraId);
      console.log(`✅ Subscribed to camera ${cameraId}`);
    } else {
      console.warn(`⚠️ Cannot subscribe: socket not connected`);
    }
  };

  const unsubscribeFromCamera = (cameraId: string) => {
    if (socket && socket.connected) {
      socket.emit('unsubscribe-stream', cameraId);
      console.log(`Unsubscribed from camera ${cameraId}`);
    }
  };

  const onLiveDetections = (callback: (data: any) => void) => {
    if (socket) {
      socket.on('live-detections', callback);
    }
  };

  const offLiveDetections = () => {
    if (socket) {
      socket.off('live-detections');
    }
  };

  return {
    socket,
    isConnected,
    subscribeToCamera,
    unsubscribeFromCamera,
    onLiveDetections,
    offLiveDetections
  };
};
