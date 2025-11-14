# Quick Start: Build iOS en 10 Pasos

## Prerequisitos Rápidos
- Cuenta de Apple Developer ($99/año)
- Cuenta de Expo (gratis)
- Mac con Xcode instalado (opcional pero recomendado)

---

## 🚀 Paso a Paso

### 1. Instalar herramientas
```bash
npm install -g eas-cli expo-cli
```

### 2. Login en Expo
```bash
cd frontend
npx expo login
# Ingresa tus credenciales de Expo
```

### 3. Inicializar EAS
```bash
npx eas init
# Esto creará un proyecto en Expo
```

### 4. Configurar credenciales de Apple
```bash
npx eas credentials
```
Selecciona: `iOS` → `production` → `Set up new credentials`

Necesitarás:
- Apple ID
- Password (crea uno específico en appleid.apple.com)
- Team ID (desde developer.apple.com/account)

### 5. Registrar tu iPhone
```bash
npx eas device:create
```
Sigue las instrucciones para obtener el UDID de tu iPhone.

O manualmente:
- Conecta iPhone a Mac
- Abre Finder → Selecciona iPhone → Click en nombre hasta ver UDID
- Copia y pega en el comando

### 6. Configurar Firebase (IMPORTANTE)

Sigue la guía completa en `FIREBASE_SETUP.md`, pero los pasos esenciales son:

1. Crear proyecto en [Firebase Console](https://console.firebase.google.com/)
2. Agregar app iOS con bundle ID: `com.vigilancia.app`
3. Descargar `GoogleService-Info.plist` → guárdalo en `frontend/`
4. Configurar APNs (push notifications):
   - Crear APNs Key en [Apple Developer](https://developer.apple.com/account/resources/authkeys/list)
   - Subir `.p8` key a Firebase Console
5. Generar Service Account Key para backend:
   - Firebase Console → Settings → Service Accounts → Generate new private key
   - Configurar en `backend/.env`:
     ```env
     FIREBASE_PROJECT_ID=tu-project-id
     FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----"
     FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@tu-project.iam.gserviceaccount.com
     ```

### 7. Actualizar app.json

Asegúrate de que `frontend/app.json` tenga:
```json
{
  "expo": {
    "ios": {
      "googleServicesFile": "./GoogleService-Info.plist"
    }
  }
}
```

### 8. Generar Build
```bash
npx eas build --profile preview --platform ios
```

Opciones durante el build:
- Push notifications? → **Yes**
- Usar credenciales existentes? → **Yes**

El build tomará ~15-20 minutos.

### 9. Instalar en iPhone

Una vez completado:

**Opción A - QR Code:**
- Escanea el QR en la terminal con la cámara de tu iPhone
- Tap "Install"

**Opción B - Link:**
- Abre el link del build en Safari (iPhone)
- Tap "Install"
- Settings → General → Device Management → Confía en certificado

### 10. Testing

1. Abre la app en tu iPhone
2. Acepta permisos de:
   - Notificaciones
   - Cámara
   - Galería de fotos
3. Login o crea cuenta
4. Configura backend URL en settings (si es necesario)
5. ¡Listo para probar!

---

## Verificación Rápida

### ✅ Checklist antes del build:
- [ ] Expo account creado y logueado
- [ ] Apple Developer account activo
- [ ] Firebase project creado
- [ ] APNs key configurado
- [ ] GoogleService-Info.plist descargado
- [ ] iPhone registrado (UDID)
- [ ] `app.json` configurado
- [ ] `eas.json` existe

### ✅ Después del build:
- [ ] App instalada en iPhone
- [ ] Permisos otorgados
- [ ] Backend URL configurado
- [ ] Notificaciones funcionan
- [ ] Conexión a backend OK

---

## Comandos Útiles

```bash
# Ver builds anteriores
npx eas build:list

# Ver dispositivos registrados
npx eas device:list

# Agregar más dispositivos
npx eas device:create

# Regenerar build
npx eas build --profile preview --platform ios --clear-cache

# Ver logs del build
# (usa el link que aparece en la terminal)
```

---

## Troubleshooting Express

### "No se puede instalar la app"
→ Verifica que el UDID esté correctamente registrado
→ Settings → General → Device Management → Confía en certificado

### "Build falla en credentials"
→ Ejecuta: `npx eas credentials`
→ Borra y reconfigura credenciales de Apple

### "Push notifications no funcionan"
→ Verifica configuración de Firebase (ver FIREBASE_SETUP.md)
→ Asegúrate de usar build de EAS (no Expo Go)
→ Confirma que APNs key esté subido a Firebase

### "No puedo conectar al backend"
→ Verifica `API_URL` en `frontend/.env`
→ Backend debe estar accesible desde tu red
→ Usa IP local: `http://192.168.1.X:3000`

---

## Próximos Pasos

### Para producción (App Store):
1. Sigue la guía completa en `IOS_BUILD_GUIDE.md`
2. Build de producción: `npx eas build --profile production --platform ios`
3. Submit a App Store: `npx eas submit --platform ios`

### Para despliegue del backend:
1. Sigue la guía en `IOS_BUILD_GUIDE.md` Parte 5
2. O usa el script: `./deploy.sh`

---

## Recursos

- [Documentación completa](./IOS_BUILD_GUIDE.md)
- [Configuración Firebase](./FIREBASE_SETUP.md)
- [EAS Build Docs](https://docs.expo.dev/build/introduction/)
- [Expo Dashboard](https://expo.dev/)

---

¿Problemas? Revisa los logs:
- Build logs: Link en terminal o Expo Dashboard
- App logs: En Xcode → Window → Devices and Simulators → Ver logs del dispositivo
