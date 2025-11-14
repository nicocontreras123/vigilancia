# Desarrollo iOS SIN Cuenta de Apple Developer

## 🎯 Método: Development Build con Xcode (GRATIS)

Este método te permite instalar la app en tu iPhone sin pagar Apple Developer.

---

## Prerequisitos

1. **Mac con Xcode instalado**
2. **iPhone conectado por cable USB**
3. **Apple ID gratuito** (el que usas para iCloud/App Store)

---

## Paso 1: Instalar Xcode

```bash
# Instalar desde App Store o:
xcode-select --install

# Verificar instalación
xcode-select -p
```

---

## Paso 2: Configurar tu Apple ID en Xcode

1. Abre Xcode
2. Xcode → Settings (⌘,)
3. Pestaña "Accounts"
4. Click "+" → "Apple ID"
5. Ingresa tu Apple ID personal (gratuito)
6. Click "Add"

---

## Paso 3: Generar build local con Expo

```bash
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/frontend

# Generar build LOCAL (en tu Mac, no en servidores de Expo)
npx expo run:ios --device
```

Este comando:
- ✅ Compila la app localmente
- ✅ Usa tu Apple ID gratuito
- ✅ Instala directamente en tu iPhone
- ✅ NO requiere cuenta de pago

---

## Paso 4: Seleccionar tu iPhone

Cuando ejecutes el comando, te preguntará:
```
? Select a device ›
  ❯ iPhone de Nicolas (conectado)
    iPhone Simulator
```

Selecciona tu iPhone físico.

---

## Alternativa: Prebuild + Xcode Manual

Si `expo run:ios` da problemas:

```bash
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/frontend

# 1. Generar proyecto iOS nativo
npx expo prebuild --platform ios

# 2. Abrir en Xcode
open ios/vigilancia.xcworkspace

# 3. En Xcode:
# - Conecta tu iPhone
# - Selecciona tu iPhone en el selector de dispositivos (arriba)
# - En "Signing & Capabilities":
#   - Team: Selecciona tu Apple ID personal
#   - Bundle Identifier: com.vigilancia.app (o cambia si hay conflicto)
# - Click en Play ▶ (o Cmd+R)
```

---

## Configuración de Signing en Xcode

Si tienes errores de firma:

1. **Selecciona el target "vigilancia"** (barra lateral izquierda)
2. **Pestaña "Signing & Capabilities"**
3. **Marca "Automatically manage signing"**
4. **Team**: Selecciona tu Apple ID (aparecerá como "Personal Team")
5. **Bundle Identifier**:
   - Si hay conflicto: cambia a `com.tuapellido.vigilancia`
   - Actualiza en `app.json` también

---

## Limitaciones de Cuenta Gratuita

Al usar Apple ID gratuito:
- ✅ Puedes instalar en TU iPhone
- ✅ La app funciona 7 días, luego debes reinstalar
- ✅ Todas las funciones funcionan (incluyendo notificaciones)
- ⚠️ Solo puedes tener 3 apps instaladas simultáneamente
- ⚠️ Debes reinstalar cada 7 días
- ❌ No puedes distribuir a otros dispositivos

---

## Configuración para Notificaciones Push

Para que las notificaciones funcionen con cuenta gratuita:

### 1. Habilitar Push Notifications en Xcode

Después de hacer prebuild:
```bash
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/frontend
npx expo prebuild --platform ios
open ios/vigilancia.xcworkspace
```

En Xcode:
1. Selecciona el proyecto "vigilancia"
2. Target "vigilancia"
3. Pestaña "Signing & Capabilities"
4. Click "+" (arriba izquierda)
5. Busca y agrega "Push Notifications"
6. Agrega "Background Modes"
   - Marca "Remote notifications"

### 2. Crear APNs Key (Solo si usas Firebase)

Aunque tengas cuenta gratuita, puedes crear APNs keys:

1. Ve a https://developer.apple.com/account/resources/authkeys/list
2. Si te pide pagar, IGNORA y continúa
3. Click "+" → "Apple Push Notifications service (APNs)"
4. Download el .p8
5. Súbelo a Firebase (como en FIREBASE_SETUP.md)

---

## Workflow Diario de Desarrollo

```bash
# Conecta tu iPhone por cable

# Opción A: Directo con Expo
npx expo run:ios --device

# Opción B: Con Xcode
npx expo prebuild --platform ios
open ios/vigilancia.xcworkspace
# Click en Play ▶
```

Cada 7 días, simplemente vuelve a ejecutar el comando.

---

## Solución a Problemas Comunes

### "No se puede verificar la app"
Settings → General → VPN & Device Management → Confía en tu Apple ID

### "Failed to register bundle identifier"
Cambia el bundle ID en `app.json`:
```json
{
  "expo": {
    "ios": {
      "bundleIdentifier": "com.tuapellido.vigilancia"
    }
  }
}
```

### "Provisioning profile expired"
Vuelve a ejecutar:
```bash
npx expo run:ios --device
```

### "Team has no devices"
Conecta tu iPhone por USB antes de ejecutar el comando

---

## Comparación de Opciones

| Método | Costo | Instalación | Duración | Notificaciones |
|--------|-------|-------------|----------|----------------|
| **Expo Go** | Gratis | App Store | Ilimitada | ❌ No |
| **Development Build (Este)** | Gratis | USB/Xcode | 7 días | ✅ Sí |
| **EAS Build (cuenta gratis)** | Gratis | ❌ No funciona | - | - |
| **EAS Build (cuenta pago)** | $99/año | QR/Link | 90 días | ✅ Sí |

---

## Próximos Pasos

### Para empezar AHORA:

```bash
# 1. Verifica Xcode
xcode-select -p

# 2. Conecta tu iPhone por cable

# 3. Genera el build
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/frontend
npx expo run:ios --device

# 4. Espera a que compile e instale
```

### Cuando quieras distribuir a otros o evitar reinstalar cada 7 días:
Paga los $99/año de Apple Developer Program

---

## Comandos Rápidos

```bash
# Instalar en iPhone (conectado por USB)
npx expo run:ios --device

# Rebuild después de cambios
npx expo run:ios --device

# Limpiar y rebuild
npx expo run:ios --device --no-build-cache

# Ver logs
npx expo run:ios --device --no-build-cache
```

---

¿Tienes Xcode instalado y tu iPhone conectado por cable? Si es así, puedes ejecutar:

```bash
cd /Users/ncontreras/Desktop/proyeccts/vigilancia/frontend
npx expo run:ios --device
```

Y en ~5-10 minutos tendrás la app instalada en tu iPhone.
