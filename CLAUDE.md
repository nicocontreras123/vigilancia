# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Important Guidelines

- **Do NOT create documentation files (*.md), README files, or guide files automatically** unless explicitly requested by the user
- Focus on implementing code changes and functionality
- Only create documentation when the user specifically asks for it
- Avoid being overly proactive with documentation - let the user request what they need

## Project Overview

A fullstack home surveillance system with AI-powered person and pet recognition. Monitors CloudCam (RTSP/ONVIF), detects known/unknown entities, and sends push notifications for strangers. Built with Node.js/Express backend, Python/FastAPI ML service, and React Native/Expo mobile app.

## Architecture

Three-tier microservice architecture:

1. **Backend** (Node.js/Express): REST API, authentication, RTSP camera management, real-time WebSocket communication (Socket.IO), push notifications (Firebase FCM), orchestrates ML service
2. **ML Service** (Python/FastAPI): Face recognition (face_recognition/DeepFace), pet detection (YOLO), model training, processes video frames
3. **Frontend** (React Native/Expo): Cross-platform mobile app, live video streaming, user management, notifications

### Key Data Flow

CloudCam (RTSP) → Backend (FFmpeg frame extraction) → ML Service (detection/recognition) → Backend (save to DB + push notification if unknown) → Frontend (real-time updates via Socket.IO)

### Database Schema (Prisma/PostgreSQL)

- **User**: Authentication, role-based access (USER/ADMIN)
- **KnownPerson**: Known individuals with photos and relationship
- **KnownPet**: Known pets with species/breed and photos
- **Photo**: Training images linked to persons or pets
- **Detection**: Event log with type (PERSON/PET), confidence, known/unknown status, timestamp
- **Camera**: Cameras with type (RTSP/WEBCAM), credentials for RTSP, webcamId for webcam
  - Fields are optional based on type: RTSP needs ip/port/username/password, WEBCAM needs webcamId
- **Device**: FCM tokens for push notifications

## Development Commands

### Full Stack (from root)

```bash
# Setup - creates .env files from templates
make setup

# Install all dependencies
make install  # or: npm run setup

# Start all services in development
npm run dev  # uses concurrently
# or individual: npm run dev:backend, npm run dev:ml, npm run dev:frontend

# Docker
npm run docker:up    # or: make docker-up
npm run docker:down  # or: make docker-down
npm run docker:logs  # or: make logs
```

### Backend

```bash
cd backend

# Development
npm run start:dev  # ts-node-dev with hot reload

# Production
npm run build
npm start

# Database (Prisma)
npm run prisma:generate  # generate client
npm run prisma:migrate   # run migrations
npm run prisma:studio    # open GUI at localhost:5555
npm run test-db          # test connection
npm run seed             # seed initial data

# Testing
npm test
npm run test:watch

# Linting
npm run lint
npm run format
```

### ML Service

```bash
cd ml-service

# Setup virtual environment
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Development
uvicorn src.app:app --reload  # auto-reload on changes

# Production
uvicorn src.app:app --host 0.0.0.0 --port 8000
```

### Frontend

```bash
cd frontend

# Development
npm start          # Expo development server
expo start         # same as above

# Platform-specific
npm run android    # run on Android
npm run ios        # run on iOS
npm run web        # run in web browser

# Testing
npm test
npm run lint
```

## Important Implementation Details

### Backend Architecture

- **Entry point**: `src/index.ts` - Express server with middleware setup
- **Routes**: `src/routes/*.routes.ts` - RESTful endpoints for auth, cameras, persons, pets, detections
- **Controllers**: `src/controllers/` - Request handling and validation
- **Services**: `src/services/` - Business logic including:
  - `streaming.service.ts`: RTSP/FFmpeg integration for camera feeds
  - Communication with ML service via HTTP
- **Middleware**: `src/middleware/` - Auth, error handling, validation
- **Config**: `src/config/` - Database, logger (Winston)
- **Prisma schema**: `prisma/schema.prisma` - Single source of truth for database

### ML Service Architecture

- **Entry point**: `src/app.py` - FastAPI application
- **Recognition**: `src/recognition.py` - Face/pet detection logic
- **Config**: `src/config.py` - Environment variables
- **Models**: Stored in `/app/models` (Docker volume `ml_models`)
- **Temp files**: `/app/temp` for frame processing

### Frontend Architecture

- **Navigation**: `src/navigation/` - React Navigation stack/tabs
- **Screens**: `src/screens/` - Main UI components (Login, Dashboard, Cameras, Persons, Pets, Detections, Settings)
- **Components**: `src/components/` - Reusable UI elements
- **Services**: `src/services/` - API client (Axios), Socket.IO client
- **Contexts**: `src/contexts/` - React Context for global state (auth, notifications)
- **Utils**: `src/utils/` - Helpers, constants

### Camera Integration (RTSP & Webcam)

- **Camera Types**: System supports both RTSP cameras and local webcams
  - `RTSP`: Network cameras via RTSP protocol (CloudCam, Hikvision, Dahua, etc.)
  - `WEBCAM`: Local USB/integrated webcams (for development/testing)
- Backend uses `fluent-ffmpeg` to extract frames from both RTSP streams and webcams
- Platform-specific webcam support:
  - macOS: AVFoundation (`avfoundation` input format)
  - Linux: Video4Linux2 (`v4l2` input format)
  - Windows: DirectShow (`dshow` input format)
- ONVIF integration via `onvif` package for RTSP camera discovery/control
- Common RTSP URL formats are documented in `QUICKSTART.md`
- Webcam setup guide in `WEBCAM_SETUP.md`
- Test camera connectivity with VLC or FFmpeg before integration

### Authentication & Security

- JWT tokens for API authentication (header: `Authorization: Bearer <token>`)
- Passwords hashed with bcryptjs
- Role-based access control (USER/ADMIN)
- Express-validator for input validation
- HTTPS/WSS required in production

### Push Notifications

- Firebase Cloud Messaging for cross-platform notifications
- Backend: Firebase Admin SDK (`firebase-admin`)
- Frontend: Expo Notifications API
- Device tokens stored in `Device` model
- Notifications sent when unknown person/pet detected

### Real-time Communication

- Socket.IO for bidirectional communication
- Backend emits events: `detection`, `camera-status`
- Frontend listens and updates UI in real-time

## Environment Variables

### Backend (.env)

```env
DATABASE_URL="postgresql://..."
JWT_SECRET="..."
PORT=3000
CAMERA_RTSP_URL="rtsp://..."
ML_SERVICE_URL="http://localhost:8000"
FIREBASE_PROJECT_ID="..."
FIREBASE_PRIVATE_KEY="..."
FIREBASE_CLIENT_EMAIL="..."
```

### ML Service (.env)

```env
HOST=0.0.0.0
PORT=8000
BACKEND_URL="http://localhost:3000"
```

### Frontend (.env)

```env
API_URL=http://localhost:3000
FIREBASE_API_KEY="..."
FIREBASE_PROJECT_ID="..."
FIREBASE_APP_ID="..."
```

## Testing & Debugging

### Backend

- Health check: `curl http://localhost:3000/health`
- View logs: `backend/logs/` (Winston)
- Prisma Studio for database inspection: `npm run prisma:studio`

### ML Service

- Health check: `curl http://localhost:8000/health`
- Interactive API docs: `http://localhost:8000/docs` (Swagger)

### Frontend

- Expo DevTools in browser
- React Native Debugger
- Check console for API errors

### Docker

- Logs: `docker-compose logs -f [service]`
- Enter container: `docker exec -it vigilancia-backend sh`

## Common Workflows

### Adding a New API Endpoint

1. Define route in `backend/src/routes/*.routes.ts`
2. Add controller in `backend/src/controllers/`
3. Implement business logic in `backend/src/services/`
4. Update Prisma schema if database changes needed
5. Run migration: `npx prisma migrate dev --name <name>`
6. Update frontend service to call new endpoint

### Training Recognition Model

1. User uploads photos via frontend (Expo ImagePicker)
2. Frontend sends to `/api/persons` or `/api/pets` endpoint
3. Backend saves to database and forwards to ML service
4. ML service trains/updates model with new images
5. Model stored in `ml_models` volume

### Adding a New Screen

1. Create component in `frontend/src/screens/`
2. Register in `frontend/src/navigation/`
3. Add navigation types for type safety
4. Create corresponding API service if needed

## Dependencies Notes

### Backend Critical Packages

- `@prisma/client`: Database ORM
- `fluent-ffmpeg`: Video processing (requires system FFmpeg installed)
- `onvif`: Camera discovery/control
- `socket.io`: Real-time communication
- `firebase-admin`: Push notifications
- `jsonwebtoken`: Authentication

### ML Service Critical Packages

- `fastapi`: Web framework
- `face_recognition`: Face detection/recognition (requires dlib, cmake)
- `deepface`: Deep learning face recognition
- `opencv-python`: Image processing

### Frontend Critical Packages

- `expo`: React Native framework
- `@react-navigation/*`: Navigation
- `socket.io-client`: Real-time updates
- `expo-notifications`: Push notifications
- `expo-camera`: Camera access
- `react-native-webrtc`: Video streaming (if WebRTC implemented)

## Known Constraints

- ML Service requires significant CPU/RAM (GPU recommended for production)
- Face recognition quality depends on training photo quantity/quality (3-5 photos minimum per person)
- RTSP streams can have high latency; consider HLS/WebRTC for live viewing
- Firebase FCM requires proper certificate setup for iOS
- Expo Go has limitations; use development builds for native modules

## Deployment Architecture

Development uses Docker Compose. Production typically:
- Backend/ML: Cloud VMs (AWS EC2/ECS, Google Compute/Cloud Run)
- Database: Managed PostgreSQL (AWS RDS, Google Cloud SQL)
- Frontend: Expo EAS Build → App Stores
- Storage: S3/Cloud Storage for photos/clips
- Monitoring: Sentry for errors, logs to CloudWatch/Stackdriver
