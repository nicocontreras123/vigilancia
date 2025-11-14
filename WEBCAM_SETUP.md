# Guía de Configuración de Webcam

Esta guía te ayudará a configurar y usar tu webcam de PC/Mac para desarrollo, evitando la necesidad de una cámara RTSP real.

## Características Nuevas

- ✅ Soporte para webcam integrada de PC/Mac
- ✅ Interfaz fácil para seleccionar entre RTSP y Webcam
- ✅ Compatible con macOS, Linux y Windows
- ✅ Streaming HLS igual que cámaras RTSP
- ✅ Funciona con el servicio ML para detección

## Requisitos Previos

### FFmpeg con soporte de webcam

El sistema ya requiere FFmpeg, pero asegúrate de que tenga soporte para tu dispositivo:

**macOS:**
```bash
# FFmpeg instalado con Homebrew ya incluye AVFoundation
brew install ffmpeg

# Listar dispositivos de video disponibles
ffmpeg -f avfoundation -list_devices true -i ""
```

**Linux:**
```bash
# Instalar FFmpeg con soporte V4L2
sudo apt-get install ffmpeg v4l-utils

# Listar dispositivos de video
v4l2-ctl --list-devices
ls /dev/video*
```

**Windows:**
```bash
# FFmpeg con DirectShow
# Listar dispositivos
ffmpeg -list_devices true -f dshow -i dummy
```

## Cómo Agregar una Webcam

### Desde el Frontend (Aplicación Móvil)

1. **Abrir la aplicación** y navegar a la pestaña "Cámaras"

2. **Presionar el botón "+"** (botón flotante azul en la esquina inferior derecha)

3. **Seleccionar tipo "Webcam"**
   - En la pantalla "Agregar Cámara", verás dos opciones: **Webcam** y **RTSP**
   - Selecciona **Webcam**

4. **Completar los campos:**
   - **Nombre**: Dale un nombre descriptivo (ej: "Webcam de Desarrollo")
   - **Ubicación**: Ubicación descriptiva (ej: "Laptop Principal")
   - **ID de Webcam** (opcional):
     - Deja en `0` para usar la cámara principal
     - Usa `1`, `2`, etc. si tienes múltiples cámaras

5. **Presionar "Agregar Cámara"**

### Desde la API (Backend)

```bash
curl -X POST http://localhost:3000/api/cameras \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <tu-token>" \
  -d '{
    "name": "Webcam de Desarrollo",
    "location": "Laptop Principal",
    "type": "WEBCAM",
    "webcamId": "0"
  }'
```

## Iniciar el Streaming de Webcam

### Desde el Frontend

1. Ir a la lista de cámaras
2. Seleccionar tu webcam
3. En la pantalla de detalles, presionar "Iniciar Stream"
4. El stream HLS comenzará y podrás verlo en vivo

### Desde la API

```bash
# Iniciar stream
curl -X POST http://localhost:3000/api/cameras/<camera-id>/stream/start \
  -H "Authorization: Bearer <tu-token>"

# La respuesta incluirá la URL del HLS:
# {
#   "message": "Stream started successfully",
#   "streamPath": "/streams/<camera-id>/stream.m3u8",
#   "hlsUrl": "http://localhost:3000/streams/<camera-id>/stream.m3u8"
# }
```

## Identificar el ID de tu Webcam

### macOS

```bash
# Listar dispositivos AVFoundation
ffmpeg -f avfoundation -list_devices true -i ""

# Salida ejemplo:
# [AVFoundation indev @ 0x...] AVFoundation video devices:
# [AVFoundation indev @ 0x...] [0] FaceTime HD Camera
# [AVFoundation indev @ 0x...] [1] OBS Virtual Camera
```

- Usa `0` para FaceTime HD Camera
- Usa `1` para OBS Virtual Camera

### Linux

```bash
# Listar dispositivos V4L2
ls -la /dev/video*

# Salida ejemplo:
# /dev/video0
# /dev/video1

# Ver detalles
v4l2-ctl --list-devices
```

- Usa `0` para `/dev/video0`
- Usa `1` para `/dev/video1`

### Windows

```bash
# Listar dispositivos DirectShow
ffmpeg -list_devices true -f dshow -i dummy

# Salida ejemplo:
# [dshow @ 0x...] "Integrated Camera" (video)
# [dshow @ 0x...] "OBS Virtual Camera" (video)
```

Para Windows, el backend está configurado con `"Integrated Camera"` por defecto, pero puedes modificar el código en `backend/src/services/streaming.service.ts` línea 59 si tu cámara tiene otro nombre.

## Configuración Avanzada

### Cambiar Resolución

Por defecto, el streaming usa 1280x720 a 30fps. Para cambiar esto, edita:

`backend/src/services/streaming.service.ts` líneas 71-72:

```typescript
'-framerate', '30',
'-video_size', '1280x720',  // Cambia esto
```

Opciones comunes:
- `640x480` - Resolución baja (mejor rendimiento)
- `1280x720` - HD (predeterminado)
- `1920x1080` - Full HD (mayor calidad, más CPU)

### Múltiples Webcams

Si tienes múltiples webcams, puedes agregar cada una con un `webcamId` diferente:

```json
{
  "name": "Webcam Frontal",
  "location": "Monitor Principal",
  "type": "WEBCAM",
  "webcamId": "0"
}
```

```json
{
  "name": "Webcam Lateral",
  "location": "Monitor Secundario",
  "type": "WEBCAM",
  "webcamId": "1"
}
```

## Integración con ML Service

El ML service recibe frames exactamente igual que con cámaras RTSP:

1. Backend extrae frames de la webcam usando FFmpeg
2. Envía frames al ML service para detección
3. ML service procesa y retorna resultados
4. Backend guarda detecciones en la base de datos
5. Si se detecta un desconocido, se envía notificación push

No hay diferencia desde la perspectiva del ML service - funciona transparentemente.

## Troubleshooting

### Error: "No se puede acceder a la cámara"

**macOS:**
- Verifica permisos de cámara en System Preferences > Security & Privacy > Camera
- Asegúrate de que ninguna otra aplicación esté usando la cámara

**Linux:**
- Verifica que tu usuario tenga permisos: `sudo usermod -a -G video $USER`
- Reinicia sesión después de agregar al grupo

**Windows:**
- Verifica permisos de cámara en Settings > Privacy > Camera
- Cierra otras aplicaciones que puedan estar usando la cámara

### Error: "FFmpeg no puede iniciar el stream"

Revisa los logs del backend:

```bash
# Si usas Docker
docker logs vigilancia-backend

# Si ejecutas localmente
# Los logs están en backend/logs/
```

Verifica que FFmpeg esté instalado:

```bash
ffmpeg -version
```

### La webcam funciona pero no hay detecciones

1. Verifica que el ML service esté corriendo:
   ```bash
   curl http://localhost:8000/health
   ```

2. Revisa los logs del ML service:
   ```bash
   # Docker
   docker logs vigilancia-ml-service

   # Local
   cd ml-service
   tail -f logs/app.log
   ```

3. Asegúrate de haber entrenado el modelo con fotos de personas conocidas

## Ejemplo Completo de Flujo de Trabajo

```bash
# 1. Asegúrate de que todo esté corriendo
cd /Users/ncontreras/Desktop/proyeccts/vigilancia
npm run dev  # Inicia backend, ML service, y frontend

# 2. En otra terminal, verifica servicios
curl http://localhost:3000/health  # Backend
curl http://localhost:8000/health  # ML Service

# 3. Abre la app frontend (Expo)
# - Escanea el QR con Expo Go
# - O presiona 'w' para web

# 4. En la app:
# - Navega a "Cámaras"
# - Presiona el botón "+"
# - Selecciona "Webcam"
# - Completa nombre y ubicación
# - Deja webcamId en "0"
# - Presiona "Agregar Cámara"

# 5. Inicia el stream:
# - Selecciona tu nueva cámara
# - Presiona "Iniciar Stream"
# - ¡Deberías ver el stream en vivo!

# 6. El ML service comenzará a detectar automáticamente
# - Agrega personas conocidas primero en la pestaña "Personas"
# - Sube fotos de cada persona
# - Ahora el sistema detectará si es conocida o desconocida
```

## Ventajas de Usar Webcam para Desarrollo

1. **No necesitas hardware adicional** - Usa la cámara de tu laptop
2. **Desarrollo más rápido** - Sin configurar cámaras RTSP reales
3. **Fácil debugging** - Controlas completamente el entorno
4. **Pruebas de detección** - Puedes ponerte frente a la cámara para probar
5. **Portátil** - Lleva tu entorno de desarrollo a cualquier lado

## Producción

Para producción, se recomienda usar cámaras RTSP reales con las siguientes ventajas:

- Mejor calidad de imagen
- Visión nocturna (IR)
- Resistentes al clima (exteriores)
- PTZ (Pan/Tilt/Zoom) en modelos avanzados
- Alimentación PoE
- Grabación continua en NVR

Pero para desarrollo y pruebas, ¡la webcam es perfecta! 🎥
