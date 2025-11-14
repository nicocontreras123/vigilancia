# Guía de Configuración Inicial

Esta guía te ayudará a configurar el proyecto desde cero.

## 1. Prerrequisitos

Asegúrate de tener instalado:
- Node.js 18 o superior
- Python 3.10 o superior
- PostgreSQL 15 o superior
- Docker y Docker Compose (opcional)
- Git

## 2. Configuración del Backend

```bash
cd backend
npm install
cp .env.example .env
```

Edita el archivo `.env` y configura:
- `DATABASE_URL`: URL de conexión a PostgreSQL
- `JWT_SECRET`: Clave secreta para JWT (genera una segura)
- `CAMERA_RTSP_URL`: URL RTSP de tu cámara CloudCam
- Variables de Firebase para notificaciones push

Inicializa la base de datos:
```bash
npx prisma migrate dev --name init
npx prisma generate
```

Inicia el servidor:
```bash
npm run start:dev
```

## 3. Configuración del Servicio ML

```bash
cd ml-service
python3 -m venv venv
source venv/bin/activate  # En Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
```

Edita el archivo `.env` según sea necesario.

Inicia el servicio:
```bash
uvicorn src.app:app --reload
```

## 4. Configuración del Frontend

```bash
cd frontend
npm install
cp .env.example .env
```

Edita el archivo `.env` y configura:
- `API_URL`: URL del backend (ej: http://localhost:3000)
- Variables de Firebase

Inicia la app:
```bash
npm start
```

## 5. Configuración con Docker (Alternativa)

Si prefieres usar Docker:

```bash
# En el directorio raíz del proyecto
docker-compose up -d
```

Esto iniciará todos los servicios (PostgreSQL, Backend, ML Service).

## 6. Configuración de la Cámara CloudCam

1. Conecta tu cámara a la red local
2. Obtén su dirección IP (revisa tu router o usa una herramienta de escaneo de red)
3. Verifica las credenciales de acceso
4. Prueba la URL RTSP con VLC:
   ```
   rtsp://usuario:password@IP_CAMARA:554/stream1
   ```
5. Actualiza la configuración en el archivo `.env` del backend

## 7. Configuración de Firebase

1. Crea un proyecto en [Firebase Console](https://console.firebase.google.com/)
2. Habilita Cloud Messaging
3. Descarga el archivo de credenciales de servicio (JSON)
4. Copia las credenciales al archivo `.env` correspondiente
5. Para el frontend, obtén la configuración web de Firebase

## 8. Verificación

Verifica que todos los servicios estén funcionando:

- Backend: http://localhost:3000/health
- ML Service: http://localhost:8000/health
- Frontend: Abre Expo en tu dispositivo o navegador

## 9. Próximos Pasos

1. Crea un usuario administrador
2. Configura tu primera cámara
3. Añade personas y mascotas conocidas
4. Prueba las notificaciones push

## 10. Solución de Problemas

### El backend no conecta a la base de datos
- Verifica que PostgreSQL esté corriendo
- Revisa las credenciales en `DATABASE_URL`
- Asegúrate de que el puerto 5432 no esté en uso

### El servicio ML no inicia
- Asegúrate de tener instaladas las dependencias del sistema (cmake, opencv)
- En macOS: `brew install cmake`
- Revisa los logs para errores específicos

### La cámara no se conecta
- Verifica que esté en la misma red
- Prueba la URL RTSP con VLC o ffmpeg
- Revisa las credenciales de acceso

### Las notificaciones push no funcionan
- Verifica la configuración de Firebase
- Asegúrate de que los permisos estén habilitados en el dispositivo
- Revisa los logs del backend para errores de FCM
