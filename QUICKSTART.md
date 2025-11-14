# Inicio Rápido - Sistema de Vigilancia

## Configuración Rápida (5 minutos)

### 1. Clonar y Preparar

```bash
cd vigilancia
make setup  # Crea archivos .env desde templates
```

### 2. Configurar Variables de Entorno

**Backend** (`backend/.env`):
```env
DATABASE_URL="postgresql://vigilancia:password@localhost:5432/vigilancia_db"
JWT_SECRET="genera-una-clave-segura-aqui"
CAMERA_RTSP_URL="rtsp://admin:password@192.168.1.100:554/stream1"
```

**ML Service** (`ml-service/.env`):
```env
# Usar configuración por defecto
```

**Frontend** (`frontend/.env`):
```env
API_URL=http://localhost:3000
```

### 3. Opción A: Con Docker (Recomendado)

```bash
make docker-up
```

Esto inicia:
- PostgreSQL en puerto 5432
- Backend en puerto 3000
- ML Service en puerto 8000

### 4. Opción B: Sin Docker

**Terminal 1 - PostgreSQL:**
```bash
# Asegúrate de tener PostgreSQL corriendo
psql -c "CREATE DATABASE vigilancia_db;"
```

**Terminal 2 - Backend:**
```bash
cd backend
npm install
npx prisma migrate dev
npx prisma generate
npm run start:dev
```

**Terminal 3 - ML Service:**
```bash
cd ml-service
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn src.app:app --reload
```

**Terminal 4 - Frontend:**
```bash
cd frontend
npm install
npm start
```

## Verificar Instalación

### Backend
```bash
curl http://localhost:3000/health
# Respuesta esperada: {"status":"ok",...}
```

### ML Service
```bash
curl http://localhost:8000/health
# Respuesta esperada: {"status":"ok",...}
```

### Frontend
- Abre Expo Go en tu móvil
- Escanea el QR que aparece en la terminal
- O presiona `w` para abrir en navegador

## Configuración de CloudCam

### Encontrar la IP de tu cámara:

**Opción 1 - Router:**
Accede a tu router en http://192.168.1.1 y busca dispositivos conectados.

**Opción 2 - Escaneo de red:**
```bash
# macOS
brew install nmap
nmap -sn 192.168.1.0/24

# Linux
sudo apt install nmap
nmap -sn 192.168.1.0/24
```

### Probar conexión RTSP:

**Con VLC:**
1. Abrir VLC
2. Archivo > Abrir Red
3. Ingresar: `rtsp://usuario:password@IP:554/stream1`

**Con FFmpeg:**
```bash
ffmpeg -i "rtsp://usuario:password@IP:554/stream1" -frames:v 1 test.jpg
```

### Formatos RTSP comunes:

```
# Formato general
rtsp://usuario:password@IP:puerto/ruta

# Ejemplos específicos de marcas:
# Hikvision
rtsp://admin:12345@192.168.1.100:554/Streaming/Channels/101

# Dahua
rtsp://admin:admin@192.168.1.100:554/cam/realmonitor?channel=1&subtype=0

# Axis
rtsp://root:pass@192.168.1.100/axis-media/media.amp

# Generic (prueba estos)
rtsp://admin:admin@192.168.1.100:554/stream1
rtsp://admin:admin@192.168.1.100:554/live
rtsp://admin:admin@192.168.1.100:554/h264
```

## Configuración de Firebase

### 1. Crear Proyecto

1. Ve a https://console.firebase.google.com/
2. Crea un nuevo proyecto
3. Habilita "Cloud Messaging"

### 2. Configuración Backend

1. Ve a Configuración del proyecto > Cuentas de servicio
2. Genera nueva clave privada (descarga JSON)
3. Copia los valores al `backend/.env`:
   ```env
   FIREBASE_PROJECT_ID=tu-proyecto-id
   FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----"
   FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@tu-proyecto.iam.gserviceaccount.com
   ```

### 3. Configuración Frontend

1. Ve a Configuración del proyecto > General
2. Agrega una app web
3. Copia la configuración al `frontend/.env`:
   ```env
   FIREBASE_API_KEY=AIza...
   FIREBASE_PROJECT_ID=tu-proyecto-id
   FIREBASE_APP_ID=1:123...
   ```

## Primer Uso

### 1. Crear Usuario Administrador

**Usando Prisma Studio:**
```bash
cd backend
npx prisma studio
# Se abre en http://localhost:5555
# Crea un usuario manualmente en la tabla 'users'
```

**O con API:**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "tu-password-seguro",
    "name": "Administrador"
  }'
```

### 2. Añadir Primera Cámara

1. Inicia sesión en la app
2. Ve a "Cámaras"
3. Toca "+" para añadir
4. Ingresa:
   - Nombre: "Cámara Principal"
   - IP: 192.168.1.100
   - Puerto: 554
   - Usuario: admin
   - Password: tu-password
   - URL RTSP: rtsp://admin:password@192.168.1.100:554/stream1

### 3. Añadir Persona Conocida

1. Ve a "Personas"
2. Toca "+"
3. Ingresa nombre y relación
4. Sube 3-5 fotos de la persona (diferentes ángulos)
5. El sistema entrenará el modelo automáticamente

### 4. Añadir Mascota Conocida

1. Ve a "Mascotas"
2. Toca "+"
3. Ingresa nombre, especie y raza
4. Sube 3-5 fotos de la mascota

### 5. Probar Detección

1. Ve a "Inicio"
2. Verás el stream en vivo de tu cámara
3. Cuando alguien aparezca, el sistema detectará y reconocerá
4. Si es un desconocido, recibirás una notificación push

## Comandos Útiles

```bash
# Ver todos los comandos disponibles
make help

# Ver logs de Docker
make logs

# Detener todos los servicios
make docker-down

# Limpiar instalación
make clean

# Abrir Prisma Studio
make prisma:studio

# Ver migraciones de base de datos
cd backend && npx prisma migrate status
```

## Solución Rápida de Problemas

### "Cannot connect to database"
```bash
# Verifica que PostgreSQL esté corriendo
psql -U postgres -c "SELECT 1"

# O con Docker
docker ps | grep postgres
```

### "ML Service not responding"
```bash
# Verifica que el venv esté activado
cd ml-service
source venv/bin/activate
python --version  # Debe ser 3.10+
```

### "Camera not connecting"
```bash
# Prueba con VLC primero
# Si VLC funciona, el problema está en el código
# Si VLC no funciona, revisa IP/credenciales/firewall
```

### "Push notifications not working"
1. Verifica configuración de Firebase
2. Asegúrate de que los permisos estén habilitados en el dispositivo
3. Revisa logs del backend: `docker logs vigilancia-backend`

## Recursos Adicionales

- [Documentación Completa](./README.md)
- [Guía de Setup Detallada](./SETUP.md)
- [Arquitectura del Sistema](./ARCHITECTURE.md)
- [Prisma Docs](https://www.prisma.io/docs/)
- [Expo Docs](https://docs.expo.dev/)
- [FastAPI Docs](https://fastapi.tiangolo.com/)

## Soporte

Si encuentras problemas:
1. Revisa los logs de cada servicio
2. Consulta la documentación en los archivos MD
3. Verifica las variables de entorno
4. Asegúrate de que todos los servicios estén corriendo

---

**¡Listo para empezar!** 🚀

Tu sistema de vigilancia con IA está configurado y listo para usar.
