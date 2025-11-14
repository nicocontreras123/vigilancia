# Configuración de Firebase para Notificaciones Push

## Paso 1: Crear proyecto en Firebase

1. Ve a [Firebase Console](https://console.firebase.google.com/)
2. Click en "Agregar proyecto"
3. Nombre del proyecto: `vigilancia` (o el que prefieras)
4. Desactiva Google Analytics (opcional)
5. Click en "Crear proyecto"

## Paso 2: Configurar Firebase para iOS

### 2.1 Registrar app iOS

1. En la consola de Firebase, click en el ícono de iOS
2. Bundle ID: `com.vigilancia.app` (debe coincidir con `app.json`)
3. Nombre de la app: `Vigilancia`
4. App Store ID: (déjalo vacío por ahora)
5. Click "Registrar app"

### 2.2 Descargar GoogleService-Info.plist

1. Descarga el archivo `GoogleService-Info.plist`
2. Guárdalo en: `frontend/GoogleService-Info.plist`
3. Click "Siguiente" hasta completar

### 2.3 Habilitar Cloud Messaging

1. En Firebase Console → Configuración del proyecto
2. Ve a la pestaña "Cloud Messaging"
3. En la sección "Apple app configuration":
   - Sube tu APNs Authentication Key (lo configuraremos después)
   - O sube un certificado APNs

## Paso 3: Configurar APNs (Apple Push Notification service)

### Opción A: APNs Authentication Key (Recomendado)

1. Ve a [Apple Developer](https://developer.apple.com/account/resources/authkeys/list)
2. Click en el botón "+" para crear una nueva key
3. Nombre: `Vigilancia Push Notifications`
4. Marca "Apple Push Notifications service (APNs)"
5. Click "Continue" → "Register" → "Download"
6. **IMPORTANTE**: Guarda el archivo `.p8` en un lugar seguro (solo se puede descargar una vez)
7. Anota el Key ID (lo necesitarás después)

8. Sube la key a Firebase:
   - Ve a Firebase Console → Project Settings → Cloud Messaging
   - En "APNs authentication key", click "Upload"
   - Sube el archivo `.p8`
   - Ingresa tu Team ID (lo encuentras en [Apple Developer - Membership](https://developer.apple.com/account/#/membership))
   - Ingresa el Key ID

### Opción B: Certificado APNs (Alternativa)

1. Ve a [Apple Developer - Certificates](https://developer.apple.com/account/resources/certificates/list)
2. Click en "+" para crear un nuevo certificado
3. Selecciona "Apple Push Notification service SSL (Sandbox & Production)"
4. Selecciona tu App ID: `com.vigilancia.app`
5. Crea un Certificate Signing Request (CSR):
   - En Mac: Abre "Keychain Access"
   - Keychain Access → Certificate Assistant → Request a Certificate From a Certificate Authority
   - Email: tu email
   - Common Name: Vigilancia Push
   - Selecciona "Saved to disk"
6. Sube el CSR a Apple Developer
7. Descarga el certificado `.cer`
8. Doble click en el certificado para importarlo a Keychain
9. Exporta como `.p12`:
   - En Keychain Access, busca el certificado
   - Right-click → Export
   - Formato: Personal Information Exchange (.p12)
   - Establece una contraseña
10. Sube el `.p12` a Firebase

## Paso 4: Obtener credenciales de Firebase Admin SDK (para Backend)

1. En Firebase Console → Project Settings
2. Ve a la pestaña "Service accounts"
3. Click en "Generate new private key"
4. Se descargará un archivo JSON con las credenciales

### 4.1 Configurar variables de entorno en Backend

Abre el archivo JSON descargado y copia los valores al archivo `backend/.env`:

```env
# Firebase Admin SDK
FIREBASE_PROJECT_ID=tu-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nTU_LLAVE_PRIVADA_AQUI\n-----END PRIVATE KEY-----"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@tu-project.iam.gserviceaccount.com
BACKEND_URL=http://192.168.1.125:3000
```

**IMPORTANTE**:
- La `FIREBASE_PRIVATE_KEY` debe estar entre comillas dobles
- Los saltos de línea deben ser `\n` (no saltos de línea reales)
- NO compartas este archivo en Git

## Paso 5: Configurar Expo para notificaciones

### 5.1 Obtener Expo Project ID

```bash
cd frontend
npx expo whoami  # Asegúrate de estar logueado
```

Si no tienes cuenta de Expo:
```bash
npx expo register  # Crear cuenta
npx expo login     # Iniciar sesión
```

### 5.2 Vincular proyecto con Expo

```bash
npx eas init  # Inicializa EAS
```

Esto creará un proyecto en Expo y te dará un `projectId`.

### 5.3 Configurar GoogleService-Info.plist

Agrega el archivo al proyecto:

```json
// En app.json, dentro de "expo" → "ios":
{
  "ios": {
    "googleServicesFile": "./GoogleService-Info.plist",
    ...
  }
}
```

## Paso 6: Verificar configuración

### Backend

1. Reinicia el backend:
   ```bash
   cd backend
   npm run start:dev
   ```

2. Verifica en los logs:
   ```
   [info]: Firebase Admin SDK initialized successfully
   ```

### Frontend

1. En un dispositivo físico iOS, abre la app
2. Acepta los permisos de notificaciones cuando se soliciten
3. Verifica en la consola de Expo:
   ```
   ✅ Expo Push Token obtained: ExponentPushToken[xxxxxx]
   ```

## Troubleshooting

### Error: "Firebase credentials not configured"
- Verifica que las variables `FIREBASE_*` en `backend/.env` estén correctamente configuradas
- Asegúrate de que no haya espacios extras en las variables

### Error: "Invalid APNs credentials"
- Verifica que hayas subido el archivo `.p8` o certificado `.p12` correcto a Firebase
- Confirma que el Team ID y Key ID sean correctos

### No recibo notificaciones
1. Verifica que estés usando un dispositivo físico (no funciona en simulador)
2. Confirma que los permisos de notificaciones estén otorgados
3. Revisa los logs del backend para ver si se está enviando la notificación
4. Verifica que el dispositivo esté registrado en la base de datos:
   ```sql
   SELECT * FROM "Device" WHERE "isActive" = true;
   ```

### Error: "getExpoPushTokenAsync"
- Asegúrate de tener `expo-notifications` instalado
- Verifica que estés usando EAS Build (no Expo Go para notificaciones push)

## Testing de Notificaciones

### Test manual desde backend

Puedes probar las notificaciones directamente:

```typescript
// En backend, crea un endpoint temporal
app.get('/test-notification', async (req, res) => {
  await notificationService.sendUnknownPersonAlert('Sala de estar', undefined);
  res.json({ message: 'Notification sent' });
});
```

Luego visita: `http://tu-servidor:3000/test-notification`

## Recursos

- [Firebase Console](https://console.firebase.google.com/)
- [Apple Developer Account](https://developer.apple.com/account/)
- [Expo Notifications Docs](https://docs.expo.dev/push-notifications/overview/)
- [EAS Build Docs](https://docs.expo.dev/build/introduction/)
