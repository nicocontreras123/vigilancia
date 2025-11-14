# Comandos Exactos - Copy & Paste

## 🎯 Build iOS - Comandos en Orden

Ejecuta estos comandos exactamente en el orden mostrado:

```bash
# 1. Instalar herramientas globales
npm install -g eas-cli expo-cli

# 2. Navegar al directorio frontend
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/frontend

# 3. Login en Expo (te pedirá usuario y password)
npx expo login

# 4. Inicializar EAS
npx eas init

# 5. Configurar credenciales de Apple
npx eas credentials

# Selecciona en el menú interactivo:
# → iOS
# → production
# → Set up new credentials
# → Sigue las instrucciones

# 6. Registrar tu iPhone
npx eas device:create

# Sigue las instrucciones para obtener UDID:
# - Conecta iPhone a Mac
# - Abre Finder
# - Click en tu iPhone
# - Click donde dice nombre del modelo hasta que aparezca UDID
# - Copia y pega en la terminal

# 7. Generar build de preview (para instalar en tu iPhone)
npx eas build --profile preview --platform ios

# Durante el build te preguntará:
# - Push notifications? → Yes
# - Use existing credentials? → Yes

# El build tomará 15-20 minutos
# Verás un QR code y un link cuando termine
```

---

## 🔥 Configurar Firebase - Pasos Exactos

### En Firebase Console:

1. **Crear proyecto**:
   - Ve a: https://console.firebase.google.com/
   - Click "Add project"
   - Nombre: `vigilancia`
   - Disable Google Analytics
   - Click "Create project"

2. **Agregar app iOS**:
   - Click en ícono de iOS
   - Bundle ID: `com.vigilancia.app`
   - App nickname: `Vigilancia`
   - Click "Register app"
   - Descarga `GoogleService-Info.plist`
   - Guárdalo en: `/Users/ncontreras/Desktop/proyeccts/vigilancia/frontend/GoogleService-Info.plist`

3. **Configurar APNs**:
   - Ve a: https://developer.apple.com/account/resources/authkeys/list
   - Click "+" → Create new key
   - Name: `Vigilancia Push`
   - Check "Apple Push Notifications service (APNs)"
   - Click "Continue" → "Register" → "Download"
   - **GUARDA EL ARCHIVO .p8 EN LUGAR SEGURO**
   - Anota el Key ID

4. **Subir APNs key a Firebase**:
   - Firebase Console → Project Settings → Cloud Messaging
   - En "APNs authentication key", click "Upload"
   - Sube el archivo `.p8`
   - Key ID: (el que anotaste)
   - Team ID: (búscalo en https://developer.apple.com/account/#/membership)

5. **Obtener Service Account Key (para backend)**:
   - Firebase Console → Project Settings → Service Accounts
   - Click "Generate new private key"
   - Click "Generate key"
   - Se descarga un JSON

6. **Configurar backend .env**:
   ```bash
   cd /Users/ncontreras/Desktop/proyeccts/vigilancia/backend
   nano .env
   ```

   Copia del JSON descargado:
   ```env
   FIREBASE_PROJECT_ID=el-project-id-del-json
   FIREBASE_PRIVATE_KEY="el-private-key-del-json-con-\n"
   FIREBASE_CLIENT_EMAIL=el-client-email-del-json
   BACKEND_URL=http://192.168.1.125:3000
   ```

---

## 🖥️ Despliegue Local - Comandos Exactos

### Iniciar Backend:

```bash
# Terminal 1 - Backend
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/backend

# Instalar dependencias (si no lo has hecho)
npm install

# Generar Prisma client
npm run prisma:generate

# Ejecutar migraciones
npm run prisma:migrate

# Compilar
npm run build

# Iniciar en desarrollo
npm run start:dev

# O con PM2 (producción)
pm2 start ecosystem.config.js --only vigilancia-backend
```

### Iniciar ML Service:

```bash
# Terminal 2 - ML Service
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/ml-service

# Activar entorno virtual
source venv/bin/activate

# Instalar dependencias (si no lo has hecho)
pip install -r requirements.txt

# Iniciar servidor
uvicorn src.app:app --reload --host 0.0.0.0 --port 8000

# O con PM2 (producción)
pm2 start ecosystem.config.js --only vigilancia-ml
```

### Verificar servicios:

```bash
# Terminal 3 - Testing
# Backend
curl http://localhost:3000/health

# ML Service
curl http://localhost:8000/health

# Ver logs PM2
pm2 logs
```

---

## 📲 Instalar App en iPhone

### Después de que el build termine:

**Método 1 - QR Code (Más Fácil)**:
```
1. Escanea el QR que aparece en la terminal con tu iPhone
2. Se abrirá una página en Safari
3. Tap "Install"
4. Espera a que se instale
5. Ve a Settings → General → Device Management
6. Tap en el certificado de desarrollador
7. Tap "Trust"
```

**Método 2 - Link Directo**:
```
1. Copia el link que aparece en la terminal
2. Envíalo a tu iPhone (AirDrop, iMessage, email)
3. Ábrelo en Safari
4. Sigue pasos 3-7 del Método 1
```

---

## 🔧 Comandos de Mantenimiento

### Ver builds:
```bash
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/frontend
npx eas build:list
```

### Ver dispositivos registrados:
```bash
npx eas device:list
```

### Rebuild (si algo salió mal):
```bash
npx eas build --profile preview --platform ios --clear-cache
```

### Actualizar app sin rebuild (OTA):
```bash
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/frontend
npx eas update --branch production
```

### PM2 - Gestión de servicios:
```bash
# Ver estado
pm2 status

# Ver logs
pm2 logs

# Reiniciar todo
pm2 restart all

# Detener todo
pm2 stop all

# Guardar configuración
pm2 save

# Auto-inicio en boot
pm2 startup
```

### Base de datos - PostgreSQL:
```bash
# Conectar
psql -U vigilancia_user vigilancia

# Queries útiles
SELECT * FROM "Device" WHERE "isActive" = true;
SELECT * FROM "Detection" ORDER BY "timestamp" DESC LIMIT 10;
SELECT * FROM "KnownPerson";
SELECT * FROM "Camera";
```

---

## 🚨 Comandos de Emergencia

### Si el backend crashea:
```bash
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/backend
pm2 restart vigilancia-backend
pm2 logs vigilancia-backend --err
```

### Si el ML service crashea:
```bash
pm2 restart vigilancia-ml
pm2 logs vigilancia-ml --err
```

### Si PostgreSQL no responde:
```bash
# macOS
brew services restart postgresql@14

# Linux
sudo systemctl restart postgresql
```

### Limpiar todo y empezar de nuevo:
```bash
# Backend
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/backend
rm -rf node_modules dist
npm install
npm run build

# ML Service
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/ml-service
rm -rf venv
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Frontend
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/frontend
rm -rf node_modules
npm install
```

---

## 📝 Checklist Rápido

### Antes de generar build iOS:
```bash
# 1. Verificar que estás en el directorio correcto
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/frontend
pwd

# 2. Verificar que eas.json existe
cat eas.json

# 3. Verificar que estás logueado en Expo
npx expo whoami

# 4. Verificar que GoogleService-Info.plist existe
ls -la GoogleService-Info.plist

# 5. Listo para build
npx eas build --profile preview --platform ios
```

### Antes de iniciar servicios:
```bash
# 1. Verificar que PostgreSQL está corriendo
psql -U vigilancia_user vigilancia -c "SELECT 1"

# 2. Verificar variables de entorno
cat backend/.env | grep FIREBASE_PROJECT_ID
cat ml-service/.env | grep PORT

# 3. Verificar que Prisma está configurado
cd backend
npx prisma generate

# 4. Listo para iniciar
cd /Users/ncontreras/Desktop/proyeccts/vigilancia
pm2 start ecosystem.config.js
```

---

## 🎬 Secuencia Completa (Todo en Orden)

```bash
# === DÍA 1: Configuración ===

# 1. Instalar herramientas
npm install -g eas-cli expo-cli pm2

# 2. Configurar Expo
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/frontend
npx expo login
npx eas init

# 3. Configurar Firebase (sigue FIREBASE_SETUP.md)
# - Crear proyecto
# - Descargar GoogleService-Info.plist
# - Configurar APNs
# - Obtener Service Account Key

# 4. Configurar backend .env
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/backend
nano .env  # Pega las credenciales de Firebase

# === DÍA 2: Build iOS ===

# 5. Configurar credenciales Apple
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/frontend
npx eas credentials

# 6. Registrar iPhone
npx eas device:create

# 7. Generar build
npx eas build --profile preview --platform ios

# 8. Esperar 15-20 minutos...
# 9. Instalar en iPhone (escanear QR)

# === DÍA 3: Despliegue ===

# 10. Iniciar servicios
cd /Users/ncontreras/Desktop/proyeccts/vigilancia
pm2 start ecosystem.config.js

# 11. Verificar
curl http://localhost:3000/health
curl http://localhost:8000/health

# 12. Abrir app en iPhone
# 13. ¡Probar!
```

---

**¡Listo!** Con estos comandos deberías tener todo funcionando.

Si algo falla, revisa:
- `README_DEPLOY.md` - Resumen general
- `QUICKSTART_IOS.md` - Guía rápida iOS
- `IOS_BUILD_GUIDE.md` - Guía completa iOS
- `FIREBASE_SETUP.md` - Configuración Firebase
