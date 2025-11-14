# Guía Completa: Build iOS y Despliegue

## Prerequisitos

1. **Cuenta de Apple Developer** ($99/año)
   - Necesaria para distribuir apps en dispositivos físicos
   - [Inscríbete aquí](https://developer.apple.com/programs/)

2. **Cuenta de Expo** (Gratis)
   - [Regístrate aquí](https://expo.dev/)

3. **Instalaciones necesarias**:
   ```bash
   npm install -g eas-cli
   npm install -g expo-cli
   ```

---

## Parte 1: Configuración Inicial

### 1.1 Login en Expo

```bash
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/frontend
npx expo login
```

### 1.2 Inicializar EAS Build

```bash
npx eas init
```

Esto creará:
- Un proyecto en Expo
- Un `projectId` en `app.json`
- Configuración en `eas.json`

### 1.3 Configurar credenciales de Apple

```bash
npx eas credentials
```

Selecciona:
1. `iOS` → `production`
2. `Set up new credentials`
3. Sigue las instrucciones en pantalla

**Necesitarás**:
- Apple ID
- App-specific password (genera uno en [appleid.apple.com](https://appleid.apple.com))
- Team ID (lo encuentras en [Apple Developer - Membership](https://developer.apple.com/account/#/membership))

---

## Parte 2: Generar Build para iOS

### 2.1 Build para Testing (Development)

Este build te permitirá instalar la app en tu iPhone para testing:

```bash
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/frontend

# Build de desarrollo (interno)
npx eas build --profile preview --platform ios
```

**Opciones durante el build**:
- ¿Configurar push notifications? → **Yes**
- ¿Usar credenciales existentes? → **Yes** (si ya las configuraste)
- ¿Registrar nuevo dispositivo? → **Yes** (ingresa el UDID de tu iPhone)

### 2.2 Obtener UDID de tu iPhone

**Opción A: Usando Finder (macOS Catalina+)**
1. Conecta tu iPhone a tu Mac
2. Abre Finder
3. Selecciona tu iPhone en la barra lateral
4. Click en el círculo debajo del nombre hasta ver "UDID"
5. Copia el UDID

**Opción B: Comando**
```bash
npx eas device:create
```

Sigue las instrucciones para registrar tu dispositivo.

### 2.3 Esperar el Build

El build tardará ~10-20 minutos. Puedes monitorear el progreso en:
- Terminal (verás un link)
- [Expo Dashboard](https://expo.dev/accounts/tu-usuario/projects/vigilancia-app/builds)

### 2.4 Instalar en tu iPhone

Una vez completado el build:

1. **Opción A: Escanear QR**
   - Abre la cámara de tu iPhone
   - Escanea el QR que aparece en la terminal
   - Sigue las instrucciones para instalar

2. **Opción B: Link directo**
   - Abre el link del build en Safari (en tu iPhone)
   - Tap "Install"
   - Ve a Settings → General → Device Management
   - Confía en el certificado de desarrollador

---

## Parte 3: Build para Producción (App Store)

### 3.1 Preparar para producción

```bash
# Incrementa la versión en app.json
# version: "1.0.1"
# ios.buildNumber: "2"

# Build de producción
npx eas build --profile production --platform ios
```

### 3.2 Subir a App Store Connect

1. Una vez completado el build, descarga el archivo `.ipa`
2. Ve a [App Store Connect](https://appstoreconnect.apple.com/)
3. Crea una nueva app (si no existe)
4. Sube el build:
   ```bash
   npx eas submit --platform ios
   ```

O manualmente con Transporter:
1. Descarga [Transporter](https://apps.apple.com/app/transporter/id1450874784)
2. Arrastra el archivo `.ipa` a Transporter
3. Click "Deliver"

---

## Parte 4: Configurar App Store Connect

### 4.1 Crear App en App Store Connect

1. Ve a [App Store Connect](https://appstoreconnect.apple.com/)
2. Click "My Apps" → "+" → "New App"
3. Completa:
   - Platform: iOS
   - Name: Vigilancia
   - Primary Language: Spanish
   - Bundle ID: com.vigilancia.app
   - SKU: vigilancia-001
   - User Access: Full Access

### 4.2 Configurar información de la app

1. **App Information**
   - Category: Utilities
   - Subcategory: (opcional)

2. **Pricing and Availability**
   - Price: Free
   - Availability: Todas las regiones

3. **App Privacy**
   - Camera: Yes (para capturar fotos)
   - Photo Library: Yes (para seleccionar fotos)
   - User Content: Yes (fotos de personas)

4. **Prepare for Submission**
   - Screenshots (necesitas capturas de pantalla)
   - App Preview (video opcional)
   - Description
   - Keywords
   - Support URL
   - Marketing URL (opcional)
   - Version: 1.0.0

### 4.3 TestFlight (Beta Testing)

Antes de lanzar al App Store, prueba con TestFlight:

1. En App Store Connect → TestFlight
2. Selecciona el build subido
3. Add Internal Testers (hasta 100)
4. O Add External Testers (hasta 10,000)

Invita a testers con su email, recibirán un link para descargar TestFlight.

---

## Parte 5: Despliegue de Servicios Backend

### 5.1 Preparar servidor (Ubuntu/Debian)

```bash
# Conectar al servidor
ssh usuario@tu-servidor.com

# Instalar Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Instalar PostgreSQL
sudo apt-get install -y postgresql postgresql-contrib

# Instalar FFmpeg (para video)
sudo apt-get install -y ffmpeg

# Instalar Python para ML service
sudo apt-get install -y python3 python3-pip python3-venv

# Instalar PM2 (process manager)
sudo npm install -g pm2
```

### 5.2 Configurar PostgreSQL

```bash
sudo -u postgres psql

-- Crear base de datos y usuario
CREATE DATABASE vigilancia;
CREATE USER vigilancia_user WITH PASSWORD 'tu-password-seguro';
GRANT ALL PRIVILEGES ON DATABASE vigilancia TO vigilancia_user;
\q
```

### 5.3 Clonar proyecto

```bash
cd /home/usuario
git clone https://github.com/tu-usuario/vigilancia.git
cd vigilancia
```

### 5.4 Configurar Backend

```bash
cd backend

# Instalar dependencias
npm install

# Copiar y configurar .env
cp .env.example .env
nano .env  # Edita las variables

# Generar Prisma client
npm run prisma:generate

# Ejecutar migraciones
npm run prisma:migrate

# Build
npm run build
```

Configuración de `backend/.env`:
```env
NODE_ENV=production
PORT=3000
DATABASE_URL="postgresql://vigilancia_user:tu-password@localhost:5432/vigilancia"
JWT_SECRET=genera-un-secret-aleatorio-largo-y-seguro
ML_SERVICE_URL=http://localhost:8000
BACKEND_URL=https://tu-dominio.com

# Firebase (obtén de FIREBASE_SETUP.md)
FIREBASE_PROJECT_ID=tu-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@tu-project.iam.gserviceaccount.com
```

### 5.5 Configurar ML Service

```bash
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/ml-service

# Crear entorno virtual
python3 -m venv venv
source venv/bin/activate

# Instalar dependencias
pip install -r requirements.txt

# Configurar .env
cp .env.example .env
nano .env
```

Configuración de `ml-service/.env`:
```env
HOST=0.0.0.0
PORT=8000
BACKEND_URL=http://localhost:3000
```

### 5.6 Configurar PM2

Crea `ecosystem.config.js` en la raíz del proyecto:

```javascript
module.exports = {
  apps: [
    {
      name: 'vigilancia-backend',
      cwd: './backend',
      script: 'dist/index.js',
      env: {
        NODE_ENV: 'production',
      },
      instances: 2,
      exec_mode: 'cluster',
    },
    {
      name: 'vigilancia-ml',
      cwd: './ml-service',
      script: './venv/bin/uvicorn',
      args: 'src.app:app --host 0.0.0.0 --port 8000',
      instances: 1,
    },
  ],
};
```

### 5.7 Iniciar servicios

```bash
# Desde la raíz del proyecto
pm2 start ecosystem.config.js

# Configurar PM2 para auto-inicio
pm2 startup
pm2 save

# Ver logs
pm2 logs

# Monitorear
pm2 monit
```

### 5.8 Configurar Nginx (Reverse Proxy)

```bash
sudo apt-get install -y nginx

# Crear configuración
sudo nano /etc/nginx/sites-available/vigilancia
```

Contenido del archivo:
```nginx
server {
    listen 80;
    server_name tu-dominio.com;

    # Backend API
    location /api {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # Socket.IO
    location /socket.io {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }

    # HLS Streams
    location /streams {
        proxy_pass http://localhost:3000;
        add_header Cache-Control no-cache;
        add_header Access-Control-Allow-Origin *;
    }

    # Uploads
    location /uploads {
        proxy_pass http://localhost:3000;
    }

    # Health check
    location /health {
        proxy_pass http://localhost:3000;
    }
}
```

Activar configuración:
```bash
sudo ln -s /etc/nginx/sites-available/vigilancia /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 5.9 Configurar SSL con Let's Encrypt

```bash
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d tu-dominio.com
```

---

## Parte 6: Actualizar Frontend con URL de Producción

```bash
# frontend/.env
API_URL=https://tu-dominio.com
```

Rebuild la app:
```bash
npx eas build --profile production --platform ios
```

---

## Comandos Útiles

### Build iOS
```bash
# Development build
npx eas build --profile preview --platform ios --local

# Production build
npx eas build --profile production --platform ios

# Ver builds
npx eas build:list

# Cancelar build
npx eas build:cancel
```

### Gestión de dispositivos
```bash
# Listar dispositivos
npx eas device:list

# Agregar dispositivo
npx eas device:create

# Eliminar dispositivo
npx eas device:delete
```

### Actualizar app (OTA - Over The Air)
```bash
# Publicar actualización (no requiere rebuild)
npx eas update --branch production
```

### PM2
```bash
# Restart
pm2 restart all

# Stop
pm2 stop all

# Logs
pm2 logs vigilancia-backend
pm2 logs vigilancia-ml

# Status
pm2 status

# Monitoreo
pm2 monit
```

---

## Checklist Final

### Antes del build iOS:
- [ ] Configurar Firebase (ver FIREBASE_SETUP.md)
- [ ] Configurar credenciales de Apple
- [ ] Registrar dispositivos de prueba
- [ ] Verificar `app.json` (bundle ID, version, permisos)
- [ ] Verificar `eas.json`

### Antes del despliegue:
- [ ] PostgreSQL configurado y corriendo
- [ ] Variables de entorno configuradas
- [ ] Firebase Admin SDK configurado
- [ ] SSL/HTTPS configurado
- [ ] Firewall configurado (puertos 80, 443)
- [ ] PM2 configurado para auto-restart

### Testing:
- [ ] Backend responde en `/health`
- [ ] ML service responde en `/health`
- [ ] Notificaciones push funcionan
- [ ] Socket.IO conecta correctamente
- [ ] Streaming de video funciona
- [ ] Detección de rostros funciona

---

## Troubleshooting

### Build falla
- Verifica credenciales de Apple
- Revisa logs en Expo Dashboard
- Asegúrate de tener espacio suficiente

### No puedo instalar en iPhone
- Verifica que el UDID esté registrado
- Confía en el certificado de desarrollador en Settings

### Backend no inicia
- Revisa logs: `pm2 logs vigilancia-backend`
- Verifica conexión a PostgreSQL
- Confirma variables de entorno

### Notificaciones no funcionan
- Verifica configuración de Firebase
- Confirma que estás usando build de EAS (no Expo Go)
- Revisa permisos en iPhone

---

## Recursos

- [EAS Build Documentation](https://docs.expo.dev/build/introduction/)
- [App Store Connect](https://appstoreconnect.apple.com/)
- [TestFlight](https://testflight.apple.com/)
- [PM2 Documentation](https://pm2.keymetrics.io/)
- [Nginx Documentation](https://nginx.org/en/docs/)
