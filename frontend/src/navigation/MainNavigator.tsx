import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';

// Screens
import LoginScreen from '../screens/LoginScreen';
import HomeScreen from '../screens/HomeScreen';
import CamerasScreen from '../screens/CamerasScreen';
import CameraDetailScreen from '../screens/CameraDetailScreen';
import AddCameraScreen from '../screens/AddCameraScreen';
import PersonsScreen from '../screens/PersonsScreen';
import PetsScreen from '../screens/PetsScreen';
import DetectionsScreen from '../screens/DetectionsScreen';
import DetectionDetailScreen from '../screens/DetectionDetailScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap;

          if (route.name === 'Home') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Cameras') {
            iconName = focused ? 'videocam' : 'videocam-outline';
          } else if (route.name === 'Persons') {
            iconName = focused ? 'people' : 'people-outline';
          } else if (route.name === 'Detections') {
            iconName = focused ? 'notifications' : 'notifications-outline';
          } else {
            iconName = 'ellipse';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: '#8E8E93',
        tabBarStyle: {
          height: 88,
          paddingBottom: 28,
          paddingTop: 8,
          backgroundColor: '#fff',
          borderTopWidth: 0,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 10,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        headerStyle: {
          backgroundColor: '#fff',
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTitleStyle: {
          fontSize: 20,
          fontWeight: 'bold',
        },
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: 'Inicio', headerShown: false }}
      />
      <Tab.Screen
        name="Cameras"
        component={CamerasScreen}
        options={{ title: 'Cámaras', headerShown: false }}
      />
      <Tab.Screen
        name="Persons"
        component={PersonsScreen}
        options={{ title: 'Personas', headerShown: false }}
      />
      <Tab.Screen
        name="Detections"
        component={DetectionsScreen}
        options={{ title: 'Detecciones', headerShown: false }}
      />
    </Tab.Navigator>
  );
}

export default function MainNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return null; // Or a loading screen
  }

  return (
    <Stack.Navigator>
      {user ? (
        <>
          <Stack.Screen
            name="Main"
            component={TabNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="CameraDetail"
            component={CameraDetailScreen}
            options={{ 
              title: '',
              headerTitleAlign: 'center',
            }}
          />
          <Stack.Screen
            name="AddCamera"
            component={AddCameraScreen}
            options={{ title: 'Agregar Cámara' }}
          />
          <Stack.Screen
            name="DetectionDetail"
            component={DetectionDetailScreen}
            options={{ title: 'Detalle de Detección' }}
          />
        </>
      ) : (
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown: false }}
        />
      )}
    </Stack.Navigator>
  );
}
