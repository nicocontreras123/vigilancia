# Proyecto: Sistema de Monitoreo con Reconocimiento de Personas y Mascotas

## Descripción

Aplicación fullstack para monitoreo de cámara exterior en el hogar, reconocimiento automático de personas y mascotas, envío de alertas por detección de desconocidos vía push notification en móvil y escritorio, y visualización en vivo del stream. Compatible con cámaras CloudCam vía RTSP/ONVIF.

---

## 1. Requerimientos Previos

- Cuenta de GitHub (para repositorios y CI/CD)
- Node.js 18+
- Python 3.10+ (para microservicio OCR/ML)
- PostgreSQL
- Cuenta Firebase (para notificaciones push)
- Camara CloudCam compatible con RTSP/ONVIF, IP y acceso a red local
- MacOS o Linux para desarrollo (aunque multiplataforma, orientado a Mac)
- Expo CLI global (`npm install -g expo-cli`)
- Acceso a Claude AI o configuración para prompts (opcional)

---

## 2. Estructura Inicial del Proyecto

```
/backend
  /src
    /controllers
    /services
    /routes
    /models
  /scripts
  Dockerfile
  .env

/ml-service (Python)
  /notebooks
  /src
    app.py (FastAPI)
    recognition.py
    retrain.py

/frontend (Expo/React Native)
  /src
    /components
    /screens
    /services
  App.js
  app.json
  .env
```

---

## 3. Instrucciones Para Comenzar

### Backend

1. **Clona el repo y navega a `/backend`.**
2. Instala dependencias:
   ```
   npm install
   ```
3. Copia `.env.example` a `.env` y configura URLs (DB, tokens, RTSP, FCM).
4. Levanta la base de datos y ejecuta migraciones (usando Prisma).
5. Arranca el servidor en modo dev:
   ```
   npm run start:dev
   ```
6. Prueba conexión con la CloudCam usando tu URL RTSP con ffmpeg o VLC.

### Servicio de ML (Python)

1. Navega a `/ml-service`.
2. Crea un venv y activa: `python3 -m venv venv && source venv/bin/activate`.
3. Instala requerimientos: `pip install -r requirements.txt`.
4. Inicia el servicio con FastAPI:
   ```
   uvicorn app:app --reload
   ```
5. Prueba la API localmente desde el backend.

### Frontend (Expo/React Native)

1. Navega a `/frontend`.
2. Instala dependencias:
   ```
   npm install
   ```
3. Copia `.env.example` a `.env` y configura variables (API_URL, claves FCM, etc).
4. Levanta el proyecto:
   ```
   expo start
   ```
5. Prueba acceso desde web y móvil (Android/iOS).

---

## 4. Integraciones Clave

- Verifica la URL RTSP de tu CloudCam manualmente o con libonvif.
- Integra un microservicio en Python para reconocimiento facial y de mascotas (ML).
- Enlaza push notifications (FCM, APNs) en backend y frontend.
- Integra conversión RTSP a WebRTC/HLS si necesitas live streaming multiplataforma.
- Habilita autenticación JWT y políticas de roles para seguridad.

---

## 5. Primeros Objetivos/MVP

- Streaming en vivo desde CloudCam visible en app.
- Alta/baja y edición de personas y mascotas reconocidas desde app.
- Detectar e identificar caras y mascotas conocidas vs desconocidas en tiempo real.
- Envío de notificación push ante detección de intruso.
- Prueba de notificaciones web y push.

---

## 6. Documentación Técnica y Prompts Claude

- Si usas Claude, estructura prompts para aclarar módulos (ej: "Diseña un endpoint RESTful para recibir frames de webcam y procesar detección facial con FastAPI").
- Incluye ejemplos de payloads y rutas.
- Anota dependencias críticas o paths de librerías nativas (ffmpeg, onvif).

---

## 7. Siguientes Pasos Útiles

- Agrega integración con almacenamiento Cloud para clips ('AWS S3', 'Cloudinary', etc).
- Implementa logging centralizado y monitoreo (Sentry, Datadog).
- Añade analytics y dashboard de eventos.
- Otorga control PTZ si la cámara lo soporta.
- Automatiza CI/CD y builds para Expo y backend.

---

## 8. Recursos Útiles

- [libonvif (multiplataforma)](https://github.com/sr99622/libonvif)
- [DeepFace](https://github.com/serengil/deepface)
- [Firebase Cloud Messaging Docs](https://firebase.google.com/docs/cloud-messaging)
- [Expo SDK](https://docs.expo.dev)
- [Prisma ORM](https://www.prisma.io/docs/)

---

Este archivo está diseñado para permitir colaboración fluida y rápida iteración, documentar decisiones técnicas y estructurar bien el trabajo tanto con Claude como en el equipo.
