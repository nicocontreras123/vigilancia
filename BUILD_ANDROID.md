# Build Android - Paso a Paso

## ✅ Ventajas de Android
- ✅ **NO necesitas cuenta de desarrollador** (Google Play cuesta $25 una sola vez, pero no es necesario para testing)
- ✅ **Build en 10-15 minutos**
- ✅ **APK instalable directamente**
- ✅ **Sin límites de tiempo** (no expira como iOS)
- ✅ **Gratis completamente**

---

## 📱 Opción 1: Build con EAS (Recomendado - Más Rápido)

### Paso 1: Generar build APK

```bash
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/frontend

# Generar APK (archivo instalable)
npx eas build --profile preview --platform android
```

Tiempo estimado: **10-15 minutos**

### Paso 2: Descargar e Instalar

Una vez completado el build:

1. **En tu computadora:**
   - Te dará un link al archivo APK
   - Descárgalo

2. **Transferir a Android:**
   - **Opción A**: Envía el APK por email/WhatsApp a ti mismo
   - **Opción B**: Conecta tu Android por USB y copia el archivo
   - **Opción C**: Usa Google Drive/Dropbox

3. **Instalar en Android:**
   - Abre el archivo APK en tu Android
   - Acepta "Instalar apps de fuentes desconocidas" si te lo pide
   - Tap "Instalar"
   - ¡Listo!

---

## 📱 Opción 2: Build Local (si tienes Android Studio)

### Paso 1: Instalar Android Studio

Si no lo tienes:
```bash
# En Mac con Homebrew
brew install --cask android-studio

# O descarga desde:
# https://developer.android.com/studio
```

### Paso 2: Configurar Android SDK

```bash
# Agregar a ~/.zshrc o ~/.bash_profile
export ANDROID_HOME=$HOME/Library/Android/sdk
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/platform-tools
export PATH=$PATH:$ANDROID_HOME/tools
export PATH=$PATH:$ANDROID_HOME/tools/bin

# Recargar
source ~/.zshrc
```

### Paso 3: Generar APK localmente

```bash
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/frontend

# Conecta tu Android por USB y habilita "Depuración USB"
# Genera e instala directamente
npx expo run:android --device
```

O genera solo el APK:
```bash
npx expo build:android --type apk --release-channel production
```

---

## 📱 Opción 3: Desarrollo con Expo Go (Más Rápido para Testing)

Para probar rápidamente sin generar build:

```bash
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/frontend

# Inicia el servidor
npx expo start
```

Luego en tu Android:
1. Descarga "Expo Go" desde Google Play Store
2. Escanea el QR que aparece en la terminal
3. La app se abre en Expo Go

**Nota**: Las notificaciones push NO funcionan en Expo Go.

---

## 🔔 Configurar Firebase para Android

Para que las notificaciones push funcionen:

### Paso 1: Agregar app Android en Firebase

1. Ve a [Firebase Console](https://console.firebase.google.com/)
2. Selecciona tu proyecto "vigilancia"
3. Click en Android icon
4. Package name: `com.vigilancia.app`
5. App nickname: `Vigilancia Android`
6. Click "Register app"

### Paso 2: Descargar google-services.json

1. Descarga el archivo `google-services.json`
2. Guárdalo en:
   ```
   /Users/ncontreras/Desktop/proyeccts/vigilancia/frontend/google-services.json
   ```

### Paso 3: Actualizar app.json

Verifica que `app.json` tenga:

```json
{
  "expo": {
    "android": {
      "googleServicesFile": "./google-services.json",
      "package": "com.vigilancia.app"
    }
  }
}
```

### Paso 4: Regenerar build

```bash
npx eas build --profile preview --platform android
```

---

## 🚀 Comandos Rápidos - Android

```bash
# Build APK con EAS (Recomendado)
npx eas build --profile preview --platform android

# Ver builds anteriores
npx eas build:list

# Build local (si tienes Android Studio)
npx expo run:android --device

# Testing rápido con Expo Go
npx expo start
```

---

## 📦 Distribución

### Para ti mismo:
- Instala el APK directamente

### Para otros testers:
- **Firebase App Distribution**:
  ```bash
  firebase appdistribution:distribute \
    ./build.apk \
    --app TU_FIREBASE_ANDROID_APP_ID \
    --groups "testers"
  ```

- **Google Drive / Dropbox**:
  - Sube el APK
  - Comparte el link
  - Los testers descargan e instalan

### Para Play Store (opcional, más adelante):
- Cuesta $25 (una sola vez, no anual)
- Build AAB en lugar de APK:
  ```bash
  npx eas build --profile production --platform android
  ```

---

## ⚙️ Configuración de app.json para Android

Tu `app.json` debe tener:

```json
{
  "expo": {
    "name": "Vigilancia",
    "slug": "vigilancia-app",
    "version": "1.0.0",
    "android": {
      "package": "com.vigilancia.app",
      "versionCode": 1,
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#ffffff"
      },
      "permissions": [
        "CAMERA",
        "READ_EXTERNAL_STORAGE",
        "WRITE_EXTERNAL_STORAGE",
        "RECORD_AUDIO",
        "NOTIFICATIONS",
        "INTERNET",
        "ACCESS_NETWORK_STATE"
      ],
      "googleServicesFile": "./google-services.json"
    },
    "plugins": [
      [
        "expo-notifications",
        {
          "icon": "./assets/notification-icon.png",
          "color": "#ffffff"
        }
      ]
    ]
  }
}
```

---

## 🔧 Habilitar "Depuración USB" en Android

Para instalar APKs o usar `expo run:android`:

1. Ve a **Settings** en tu Android
2. **About phone**
3. Tap **Build number** 7 veces (se activará Developer Options)
4. Regresa a Settings → **Developer options**
5. Activa **USB debugging**
6. Conecta por USB a tu Mac
7. Acepta el diálogo de autorización en el Android

---

## ✅ Paso a Paso Completo (AHORA MISMO)

### 1. Generar Build

```bash
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/frontend
npx eas build --profile preview --platform android
```

Espera 10-15 minutos.

### 2. Descargar APK

Cuando termine, copia el link del APK que aparece en la terminal.

### 3. Instalar en Android

**Método A - Email/WhatsApp:**
```
1. Envíate el link del APK
2. Ábrelo en tu Android
3. Descarga el APK
4. Tap en el archivo descargado
5. Acepta "Instalar desde fuentes desconocidas"
6. Tap "Instalar"
```

**Método B - USB:**
```bash
# Descarga el APK en tu Mac
curl -o vigilancia.apk "LINK_DEL_BUILD"

# Conecta tu Android por USB

# Instalar con adb
adb install vigilancia.apk
```

### 4. Configurar Backend URL

La primera vez que abras la app:
1. Ve a Settings
2. Configura el API_URL: `http://192.168.1.125:3000`
3. O la IP de tu servidor

---

## 📊 Comparación de Métodos

| Método | Tiempo | Requisitos | Notificaciones | Mejor para |
|--------|--------|------------|----------------|------------|
| **EAS Build** | 15 min | Internet | ✅ Sí | **Testing real** |
| **Expo Go** | 1 min | Internet | ❌ No | **UI testing rápido** |
| **Local Build** | 10 min | Android Studio | ✅ Sí | Desarrollo offline |

---

## 🎯 Mi Recomendación

**Ejecuta esto AHORA:**

```bash
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/frontend
npx eas build --profile preview --platform android
```

En 15 minutos tendrás un APK que puedes instalar en cualquier Android.

---

## 🐛 Troubleshooting

### "No se puede instalar la app"
- Settings → Security → Habilita "Unknown sources"
- O Settings → Apps → Special access → Install unknown apps → Chrome/Files → Allow

### Build falla
```bash
# Limpia caché y reintenta
npx eas build --profile preview --platform android --clear-cache
```

### APK muy grande (>100MB)
```bash
# Usa AAB en lugar de APK (más optimizado)
npx eas build --profile production --platform android
```

### Notificaciones no funcionan
1. Verifica `google-services.json` en el proyecto
2. Rebuild: `npx eas build --profile preview --platform android`
3. Verifica permisos de notificaciones en Android

---

## 🔥 Siguiente Nivel: Firebase App Distribution

Para distribuir a múltiples testers:

```bash
# 1. Instalar Firebase CLI
npm install -g firebase-tools

# 2. Login
firebase login

# 3. Distribuir APK
firebase appdistribution:distribute \
  vigilancia.apk \
  --app YOUR_ANDROID_APP_ID \
  --groups "testers" \
  --release-notes "Primera versión"
```

Los testers reciben un email y pueden descargar la app desde Firebase.

---

¿Listo? Ejecuta:

```bash
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/frontend
npx eas build --profile preview --platform android
```

Y en 15 minutos tendrás tu app Android lista para instalar! 📱
