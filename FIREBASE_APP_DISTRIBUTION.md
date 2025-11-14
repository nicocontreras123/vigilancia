# Firebase App Distribution - Distribución sin App Store

Esta guía te permite distribuir tu app iOS directamente a dispositivos de prueba sin necesidad de publicar en App Store ni pagar Apple Developer Program.

---

## ✅ Ventajas

- ✅ **No necesitas cuenta de Apple Developer de pago** ($99/año)
- ✅ Distribuye a cualquier iPhone con solo un email
- ✅ Actualizaciones automáticas
- ✅ Testing con usuarios reales
- ✅ Integración con Firebase (ya lo tienes configurado)

## ⚠️ Limitaciones

- ⚠️ Solo para testing/desarrollo (no producción)
- ⚠️ Los testers deben instalar perfiles manualmente
- ⚠️ Builds expiran después de 90 días

---

## 📱 Opción 1: Usar Dispositivos Registrados (Recomendado para ti)

### Paso 1: Continuar con el registro de dispositivo

Vuelve a ejecutar:
```bash
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/frontend
npx eas device:create
```

Cuando te pregunte "How would you like to register your devices?":
- Selecciona: **Website** - generates a registration URL

Esto te dará un link que puedes abrir en tu iPhone para registrarlo automáticamente.

### Paso 2: Abrir el link en tu iPhone

1. Copia el link que aparece en la terminal
2. Ábrelo en Safari en tu iPhone
3. Sigue las instrucciones para instalar el perfil
4. Ve a Settings → General → VPN & Device Management
5. Instala el perfil de registro

### Paso 3: Generar el build

```bash
npx eas build --profile preview --platform ios
```

Durante el build:
- ✅ Apple ID: usa `n.contrerasorellana@gmail.com` (el del trabajo está bien para testing)
- ✅ Team: Banco Internacional (está bien, es solo para firmar el build de testing)

### Paso 4: Instalar en tu iPhone

Una vez completado el build:
1. Escanea el QR code con tu iPhone
2. Tap "Install"
3. La app se instalará directamente

---

## 📱 Opción 2: Firebase App Distribution (Sin registrar dispositivos)

### Configuración de Firebase App Distribution

#### 1. Habilitar App Distribution en Firebase

1. Ve a [Firebase Console](https://console.firebase.google.com/)
2. Selecciona tu proyecto "vigilancia"
3. En el menú lateral → **App Distribution**
4. Click "Get started"

#### 2. Instalar Firebase CLI

```bash
npm install -g firebase-tools

# Login en Firebase
firebase login

# Inicializar en tu proyecto
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/frontend
firebase init
```

Selecciona:
- ✅ App Distribution
- ✅ Selecciona el proyecto "vigilancia"

#### 3. Generar build para Firebase

```bash
# Build iOS
npx eas build --profile firebase-preview --platform ios --local
```

El flag `--local` genera el build en tu máquina en lugar de en los servidores de Expo.

#### 4. Subir a Firebase App Distribution

Una vez completado el build:

```bash
# El archivo .ipa estará en el directorio actual
firebase appdistribution:distribute \
  ./vigilancia-*.ipa \
  --app TU_FIREBASE_IOS_APP_ID \
  --groups "testers" \
  --release-notes "Primera versión de testing"
```

Para obtener `TU_FIREBASE_IOS_APP_ID`:
- Firebase Console → Project Settings → General
- En "Your apps" → iOS app
- Copia el "App ID" (formato: `1:123456789:ios:abc123def456`)

#### 5. Invitar testers

1. Firebase Console → App Distribution → Testers & Groups
2. Click "Add testers"
3. Ingresa emails (puedes usar el tuyo)
4. Los testers recibirán un email con link de descarga

---

## 🚀 Opción 3: Testflight SIN cuenta de desarrollador (Gratis)

Apple permite usar TestFlight con una **cuenta gratuita de Apple Developer**:

### Paso 1: Crear cuenta gratuita de Apple Developer

1. Ve a https://developer.apple.com/
2. Click "Account"
3. Sign in con tu Apple ID personal (no el del trabajo)
4. Acepta términos y condiciones
5. **NO necesitas pagar $99/año**

### Paso 2: Usar la cuenta gratuita para testing

```bash
npx eas device:create
```

Cuando pida Apple ID, usa tu Apple ID personal.

**Limitaciones de cuenta gratuita:**
- Solo puedes registrar **hasta 100 dispositivos**
- Builds expiran después de **7 días**
- No puedes publicar en App Store (pero no quieres eso todavía)

---

## 🎯 Mi Recomendación para tu caso

Dado que:
- ✅ Solo quieres probar en tu dispositivo
- ✅ No quieres publicar en App Store todavía
- ✅ Ya tienes acceso al team de Banco Internacional

**Te recomiendo:**

### Opción A (Más Rápida):
```bash
# 1. Registra tu iPhone
npx eas device:create

# Selecciona "Website" y abre el link en tu iPhone

# 2. Genera el build
npx eas build --profile preview --platform ios

# Usa el team de Banco Internacional (solo para firmar)
# El bundle ID es diferente (com.vigilancia.app) así que no hay conflicto

# 3. Instala escaneando el QR
```

### Opción B (Más Profesional para el futuro):
Usa Firebase App Distribution (ver arriba)

---

## 🔧 Troubleshooting

### "No se puede verificar la app"
Settings → General → VPN & Device Management → Confía en el certificado

### "El dispositivo no está registrado"
Repite `npx eas device:create` y asegúrate de instalar el perfil

### "Build expiró"
Los builds de desarrollo expiran. Genera uno nuevo:
```bash
npx eas build --profile preview --platform ios
```

### "No puedo usar el team de trabajo"
Crea una cuenta gratuita de Apple Developer con tu Apple ID personal

---

## 📝 Comandos Rápidos

```bash
# Registrar iPhone (primera vez)
npx eas device:create

# Ver dispositivos registrados
npx eas device:list

# Generar build de testing
npx eas build --profile preview --platform ios

# Ver builds
npx eas build:list

# Generar nuevo build (si expiró)
npx eas build --profile preview --platform ios

# Build local (si tienes Mac)
npx eas build --profile preview --platform ios --local
```

---

## ✅ Siguiente Paso

Para continuar con el registro de tu dispositivo:

```bash
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/frontend
npx eas device:create
```

Selecciona **"Website"** y abre el link en tu iPhone.

Luego ejecuta:
```bash
npx eas build --profile preview --platform ios
```

Usa el team "Banco Internacional" cuando te lo pida (es solo para firmar el build de testing, no afecta nada corporativo).

¿Cuál opción prefieres usar?
