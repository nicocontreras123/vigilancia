# 🚀 Guía de Despliegue Completa - Vigilancia

## 📋 Resumen

Este documento contiene todos los pasos necesarios para:
1. ✅ Generar build de iOS para testing en dispositivo físico
2. ✅ Desplegar backend y ML service en servidor
3. ✅ Configurar notificaciones push con Firebase

---

## 📁 Archivos Creados

He creado los siguientes archivos para facilitar el despliegue:

| Archivo | Descripción |
|---------|-------------|
| `QUICKSTART_IOS.md` | **Guía rápida** de 10 pasos para build iOS |
| `IOS_BUILD_GUIDE.md` | Guía completa de build iOS y App Store |
| `FIREBASE_SETUP.md` | Configuración detallada de Firebase y push notifications |
| `ecosystem.config.js` | Configuración de PM2 para servicios |
| `deploy.sh` | Script automatizado de despliegue |
| `eas.json` | Configuración de EAS Build |

---

## 🎯 Inicio Rápido

### Para Build iOS (Testing en tu iPhone):

```bash
# 1. Instalar herramientas
npm install -g eas-cli expo-cli

# 2. Ir al directorio frontend
cd frontend

# 3. Login en Expo
npx expo login

# 4. Inicializar EAS
npx eas init

# 5. Configurar credenciales
npx eas credentials

# 6. Registrar tu iPhone
npx eas device:create

# 7. Generar build
npx eas build --profile preview --platform ios
```

**Tiempo estimado**: ~25 minutos (incluyendo build)

📖 **Guía completa**: Lee `QUICKSTART_IOS.md`

---

### Para Despliegue de Servicios:

```bash
# En tu servidor (Ubuntu/Debian)

# 1. Clonar repositorio
git clone https://github.com/tu-usuario/vigilancia.git
cd vigilancia

# 2. Configurar variables de entorno
cp backend/.env.example backend/.env
cp ml-service/.env.example ml-service/.env
# Edita los archivos .env con tus valores

# 3. Ejecutar script de despliegue
chmod +x deploy.sh
./deploy.sh
```

**Tiempo estimado**: ~15 minutos

📖 **Guía completa**: Lee `IOS_BUILD_GUIDE.md` Parte 5

---

## 🔥 Prerequisitos

### Para Build iOS:
- ✅ Cuenta de Apple Developer ($99/año)
- ✅ Cuenta de Expo (gratis)
- ✅ Mac con Xcode (opcional)
- ✅ iPhone físico para testing

### Para Despliegue Backend:
- ✅ Servidor Ubuntu/Debian (VPS, EC2, etc.)
- ✅ Dominio (opcional pero recomendado)
- ✅ Cuenta de Firebase (gratis)
- ✅ Node.js 18+
- ✅ Python 3.8+
- ✅ PostgreSQL

---

## 📱 Configuración de Firebase (CRÍTICO)

Las notificaciones push **requieren** Firebase configurado correctamente:

### Backend:
```env
# backend/.env
FIREBASE_PROJECT_ID=tu-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@tu-project.iam.gserviceaccount.com
```

### Frontend:
- Descargar `GoogleService-Info.plist` desde Firebase Console
- Guardar en `frontend/GoogleService-Info.plist`
- Configurar APNs key en Firebase

📖 **Guía completa**: Lee `FIREBASE_SETUP.md`

---

## 🛠️ Arquitectura de Despliegue

```
┌─────────────┐
│   iPhone    │
│   (iOS App) │
└──────┬──────┘
       │ HTTPS
       ↓
┌─────────────┐
│   Nginx     │ (Reverse Proxy)
│   :80/:443  │
└──────┬──────┘
       │
       ├─────→ ┌──────────────┐
       │       │   Backend    │ (Node.js/Express)
       │       │   :3000      │ ← Socket.IO, REST API
       │       └──────┬───────┘
       │              │
       │              ↓
       │       ┌──────────────┐
       │       │  PostgreSQL  │ (Database)
       │       │   :5432      │
       │       └──────────────┘
       │
       └─────→ ┌──────────────┐
               │  ML Service  │ (Python/FastAPI)
               │   :8000      │ ← Face Recognition
               └──────────────┘
```

---

## 🔑 Variables de Entorno Importantes

### Backend (`backend/.env`):
```env
NODE_ENV=production
PORT=3000
DATABASE_URL="postgresql://usuario:password@localhost:5432/vigilancia"
JWT_SECRET=tu-secret-muy-seguro-y-largo
ML_SERVICE_URL=http://localhost:8000
BACKEND_URL=https://tu-dominio.com

# Firebase
FIREBASE_PROJECT_ID=tu-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@tu-project.iam.gserviceaccount.com
```

### Frontend (`frontend/.env`):
```env
API_URL=https://tu-dominio.com
# O para desarrollo local:
# API_URL=http://192.168.1.125:3000

# Firebase (configurar en Firebase Console)
FIREBASE_API_KEY=tu-api-key
FIREBASE_PROJECT_ID=tu-project-id
FIREBASE_APP_ID=tu-app-id
```

### ML Service (`ml-service/.env`):
```env
HOST=0.0.0.0
PORT=8000
BACKEND_URL=http://localhost:3000
```

---

## 🚦 Testing y Verificación

### Verificar Backend:
```bash
curl http://localhost:3000/health
# Respuesta esperada: {"status":"ok","timestamp":"...","service":"vigilancia-backend"}
```

### Verificar ML Service:
```bash
curl http://localhost:8000/health
# Respuesta esperada: {"status":"ok","models_loaded":true}
```

### Verificar Notificaciones:
1. Abre la app en iPhone
2. Acepta permisos de notificaciones
3. Verifica en logs del backend:
   ```bash
   pm2 logs vigilancia-backend | grep "Device registered"
   ```
4. Activa detección en una cámara
5. Pon tu cara frente a la cámara
6. Deberías recibir notificación push

---

## 📊 Monitoreo y Logs

### PM2 (Gestión de procesos):
```bash
# Ver estado de servicios
pm2 status

# Ver logs en tiempo real
pm2 logs

# Logs específicos
pm2 logs vigilancia-backend
pm2 logs vigilancia-ml

# Monitoreo interactivo
pm2 monit

# Reiniciar servicios
pm2 restart all
```

### Logs de Nginx:
```bash
# Access logs
sudo tail -f /var/log/nginx/access.log

# Error logs
sudo tail -f /var/log/nginx/error.log
```

### Base de datos:
```bash
# Conectar a PostgreSQL
sudo -u postgres psql vigilancia

# Ver dispositivos registrados
SELECT * FROM "Device" WHERE "isActive" = true;

# Ver detecciones recientes
SELECT * FROM "Detection" ORDER BY "timestamp" DESC LIMIT 10;
```

---

## 🔄 Actualización y Mantenimiento

### Actualizar código:
```bash
cd /ruta/a/vigilancia
git pull origin main
./deploy.sh
```

### Actualizar app iOS (sin rebuild):
```bash
cd frontend
npx eas update --branch production
# Los usuarios recibirán la actualización al abrir la app
```

### Rebuild completo iOS:
```bash
cd frontend
# Incrementa version en app.json
npx eas build --profile production --platform ios
```

### Backup de base de datos:
```bash
# Crear backup
pg_dump -U vigilancia_user vigilancia > backup_$(date +%Y%m%d).sql

# Restaurar backup
psql -U vigilancia_user vigilancia < backup_20250114.sql
```

---

## ⚠️ Troubleshooting Común

### Build iOS falla:
- Verifica credenciales de Apple: `npx eas credentials`
- Limpia caché: `npx eas build --clear-cache`
- Revisa logs en Expo Dashboard

### No recibo notificaciones:
1. Verifica Firebase configurado (FIREBASE_SETUP.md)
2. Confirma que usas build de EAS (no Expo Go)
3. Revisa permisos en iPhone
4. Verifica logs: `pm2 logs vigilancia-backend | grep notification`

### Backend no inicia:
1. Verifica conexión a PostgreSQL: `psql -U vigilancia_user vigilancia`
2. Revisa variables de entorno en `.env`
3. Ver logs: `pm2 logs vigilancia-backend --err`

### ML Service falla:
1. Verifica entorno virtual: `source ml-service/venv/bin/activate`
2. Reinstala dependencias: `pip install -r requirements.txt`
3. Ver logs: `pm2 logs vigilancia-ml --err`

---

## 📚 Documentación Adicional

- **Quick Start iOS**: `QUICKSTART_IOS.md` - Guía rápida de 10 pasos
- **Guía Completa iOS**: `IOS_BUILD_GUIDE.md` - Build, TestFlight, App Store
- **Firebase Setup**: `FIREBASE_SETUP.md` - Configuración detallada de push notifications
- **Arquitectura**: `CLAUDE.md` - Documentación técnica del proyecto

---

## 🎓 Recursos Externos

- [Expo EAS Build](https://docs.expo.dev/build/introduction/)
- [Firebase Console](https://console.firebase.google.com/)
- [Apple Developer](https://developer.apple.com/)
- [PM2 Documentation](https://pm2.keymetrics.io/)
- [Prisma Docs](https://www.prisma.io/docs)

---

## ✅ Checklist Final

### Antes de producción:
- [ ] Firebase completamente configurado
- [ ] APNs key subido a Firebase
- [ ] Variables de entorno configuradas
- [ ] SSL/HTTPS configurado (Let's Encrypt)
- [ ] PostgreSQL con backups automáticos
- [ ] PM2 configurado para auto-restart
- [ ] Nginx como reverse proxy
- [ ] Firewall configurado
- [ ] Monitoreo configurado
- [ ] Testing completo en dispositivo físico

### Testing:
- [ ] Login funciona
- [ ] Cámaras se pueden agregar
- [ ] Streaming funciona
- [ ] Detección funciona
- [ ] Notificaciones llegan
- [ ] Socket.IO conecta
- [ ] Personas conocidas se reconocen

---

## 🚀 ¡Listo para Producción!

Si seguiste todas las guías, tu sistema debería estar:
- ✅ Desplegado en servidor con SSL
- ✅ App iOS instalada en tu iPhone
- ✅ Notificaciones push funcionando
- ✅ Reconocimiento facial activo
- ✅ Monitoreo en tiempo real

¿Preguntas? Revisa la documentación o los logs con `pm2 logs`.

---

**Desarrollado con ❤️ usando:**
- React Native / Expo
- Node.js / Express
- Python / FastAPI
- PostgreSQL / Prisma
- Firebase / Socket.IO
