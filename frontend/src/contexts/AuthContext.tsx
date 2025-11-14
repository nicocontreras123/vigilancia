import React, { createContext, useState, useContext, useEffect, useRef } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authService, setUnauthorizedCallback } from '../services/api';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface AuthContextData {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const hasShownSessionExpiredAlert = useRef(false);

  useEffect(() => {
    loadStoredData();

    // Set up the unauthorized callback to automatically logout on 401 errors
    setUnauthorizedCallback(() => {
      // Only show the alert once to avoid multiple alerts
      if (!hasShownSessionExpiredAlert.current) {
        hasShownSessionExpiredAlert.current = true;
        Alert.alert(
          'Sesión Expirada',
          'Tu sesión ha expirado. Por favor, inicia sesión nuevamente.',
          [
            {
              text: 'OK',
              onPress: () => {
                signOut();
                // Reset flag after a delay
                setTimeout(() => {
                  hasShownSessionExpiredAlert.current = false;
                }, 2000);
              },
            },
          ]
        );
      } else {
        // If alert was already shown, just sign out silently
        signOut();
      }
    });
  }, []);

  async function loadStoredData() {
    try {
      const storedUser = await AsyncStorage.getItem('@vigilancia:user');
      const storedToken = await AsyncStorage.getItem('@vigilancia:token');

      if (storedUser && storedToken) {
        setUser(JSON.parse(storedUser));
        // Set token in API service
        authService.setToken(storedToken);
      }
    } catch (error) {
      console.error('Error loading stored data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function signIn(email: string, password: string) {
    try {
      const response = await authService.login(email, password);
      const { user, token } = response.data;

      setUser(user);
      authService.setToken(token);

      await AsyncStorage.setItem('@vigilancia:user', JSON.stringify(user));
      await AsyncStorage.setItem('@vigilancia:token', token);
    } catch (error) {
      console.error('Sign in error:', error);
      throw error;
    }
  }

  async function signOut() {
    try {
      setUser(null);
      authService.setToken(null);

      await AsyncStorage.removeItem('@vigilancia:user');
      await AsyncStorage.removeItem('@vigilancia:token');
    } catch (error) {
      console.error('Sign out error:', error);
    }
  }

  async function signUp(email: string, password: string, name: string) {
    try {
      const response = await authService.register(email, password, name);
      const { user, token } = response.data;

      setUser(user);
      authService.setToken(token);

      await AsyncStorage.setItem('@vigilancia:user', JSON.stringify(user));
      await AsyncStorage.setItem('@vigilancia:token', token);
    } catch (error) {
      console.error('Sign up error:', error);
      throw error;
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut, signUp }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
