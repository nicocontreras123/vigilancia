# Arquitectura del Sistema

## Visión General

El sistema consta de tres componentes principales:

1. **Backend (Node.js + Express + Prisma)**
2. **Servicio ML (Python + FastAPI)**
3. **Frontend (React Native + Expo)**

## Diagrama de Arquitectura

```
┌─────────────────┐
│  CloudCam RTSP  │
└────────┬────────┘
         │
         ▼
┌─────────────────────────────────────────┐
│            Backend (Node.js)            │
│  ┌────────────┐      ┌──────────────┐  │
│  │  Express   │◄────►│  Socket.IO   │  │
│  └─────┬──────┘      └──────────────┘  │
│        │                                │
│        ▼                                │
│  ┌────────────┐      ┌──────────────┐  │
│  │   Prisma   │◄────►│  PostgreSQL  │  │
│  └────────────┘      └──────────────┘  │
│        │                                │
│        ▼                                │
│  ┌────────────┐                        │
│  │  Firebase  │                        │
│  │    FCM     │                        │
│  └────────────┘                        │
└──────────┬──────────────────────────────┘
           │
           ▼
┌─────────────────────────────────────────┐
│       ML Service (Python/FastAPI)       │
│  ┌────────────┐      ┌──────────────┐  │
│  │face_recog  │      │     YOLO     │  │
│  │  DeepFace  │      │ Pet Detection│  │
│  └────────────┘      └──────────────┘  │
└─────────────────────────────────────────┘
           │
           ▼
┌─────────────────────────────────────────┐
│    Frontend (React Native + Expo)      │
│  ┌────────────┐      ┌──────────────┐  │
│  │   React    │      │  Navigation  │  │
│  │ Components │      └──────────────┘  │
│  └────────────┘                        │
│  ┌────────────┐      ┌──────────────┐  │
│  │   Axios    │      │  Socket.IO   │  │
│  │    API     │      │   Client     │  │
│  └────────────┘      └──────────────┘  │
│  ┌────────────┐                        │
│  │    Expo    │                        │
│  │Notifications│                       │
│  └────────────┘                        │
└─────────────────────────────────────────┘
```

## Flujo de Datos

### 1. Detección y Reconocimiento

```
CloudCam → Backend → ML Service → Backend → Frontend
                  ↓
              Database
                  ↓
           Push Notification
```

1. El backend captura frames del stream RTSP de la cámara
2. Los frames se envían al servicio ML para análisis
3. El servicio ML detecta personas/mascotas y las compara con las conocidas
4. Los resultados se guardan en la base de datos
5. Si se detecta un desconocido, se envía una notificación push
6. El frontend se actualiza en tiempo real vía Socket.IO

### 2. Streaming en Vivo

```
CloudCam → Backend → WebRTC/HLS → Frontend
```

1. El backend consume el stream RTSP
2. Convierte a WebRTC o HLS para compatibilidad web/móvil
3. El frontend reproduce el stream en tiempo real

### 3. Entrenamiento del Modelo

```
Frontend → Backend → ML Service → Modelo Actualizado
```

1. El usuario sube fotos desde el frontend
2. El backend las almacena y envía al servicio ML
3. El servicio ML entrena/actualiza el modelo de reconocimiento
4. El modelo actualizado se guarda para futuras detecciones

## Componentes Detallados

### Backend (Node.js)

**Responsabilidades:**
- API REST para operaciones CRUD
- Autenticación y autorización (JWT)
- Gestión de conexiones RTSP a cámaras
- Procesamiento de video con FFmpeg
- Comunicación en tiempo real (Socket.IO)
- Envío de notificaciones push (Firebase FCM)
- Orquestación de ML Service

**Tecnologías:**
- Express.js
- Prisma ORM
- PostgreSQL
- Socket.IO
- FFmpeg
- node-onvif-ts
- Firebase Admin SDK

**Endpoints Principales:**
- `/api/auth/*` - Autenticación
- `/api/cameras/*` - Gestión de cámaras
- `/api/persons/*` - Personas conocidas
- `/api/pets/*` - Mascotas conocidas
- `/api/detections/*` - Historial de detecciones
- `/api/stream/*` - Streaming de video

### Servicio ML (Python)

**Responsabilidades:**
- Detección de rostros
- Reconocimiento facial
- Detección de mascotas
- Entrenamiento de modelos
- Gestión de embeddings faciales

**Tecnologías:**
- FastAPI
- face_recognition
- DeepFace
- OpenCV
- TensorFlow/PyTorch
- YOLO (para detección de mascotas)

**Endpoints Principales:**
- `/api/detect/face` - Detectar rostros
- `/api/detect/pet` - Detectar mascotas
- `/api/detect/all` - Detectar ambos
- `/api/train/face` - Entrenar modelo facial
- `/api/train/pet` - Entrenar modelo de mascotas

### Frontend (React Native + Expo)

**Responsabilidades:**
- Interfaz de usuario
- Visualización de stream en vivo
- Gestión de personas y mascotas conocidas
- Recepción de notificaciones push
- Captura y subida de fotos

**Tecnologías:**
- React Native
- Expo
- React Navigation
- Axios
- Socket.IO Client
- Expo Notifications
- Expo Camera

**Pantallas Principales:**
- Login/Registro
- Dashboard con stream en vivo
- Lista de cámaras
- Lista de personas conocidas
- Lista de mascotas conocidas
- Historial de detecciones
- Configuración

## Base de Datos

**Modelo de Datos (Prisma):**

```prisma
- User (usuarios del sistema)
- KnownPerson (personas conocidas)
- KnownPet (mascotas conocidas)
- Photo (fotos de entrenamiento)
- Detection (detecciones registradas)
- Camera (cámaras configuradas)
- Device (dispositivos para notificaciones)
```

## Seguridad

1. **Autenticación:** JWT tokens
2. **Autorización:** Roles (USER, ADMIN)
3. **Comunicación:** HTTPS/WSS en producción
4. **Almacenamiento:** Variables de entorno para secretos
5. **Validación:** express-validator en backend
6. **Rate Limiting:** Protección contra ataques

## Escalabilidad

**Horizontal:**
- Backend puede escalar con múltiples instancias
- ML Service puede tener múltiples workers
- Base de datos con réplicas de lectura

**Vertical:**
- GPU para ML Service (CUDA)
- Más RAM para procesamiento de video
- Almacenamiento optimizado para videos

## Monitoreo

**Logs:**
- Winston en backend
- Logging estándar en ML Service
- Sentry para errores en producción

**Métricas:**
- Tiempo de respuesta de API
- Precisión de detección
- Uso de recursos
- Latencia de stream

## Despliegue

**Desarrollo:**
- Docker Compose para todos los servicios
- Variables de entorno locales

**Producción:**
- Backend: AWS ECS / Google Cloud Run
- ML Service: AWS EC2 con GPU / Google Compute Engine
- Frontend: Expo EAS Build
- Base de datos: AWS RDS / Google Cloud SQL
- Storage: AWS S3 / Google Cloud Storage
