#!/bin/bash

# Vigilancia - Script de despliegue
# Este script automatiza el proceso de despliegue en servidor

set -e  # Exit on error

echo "🚀 Iniciando despliegue de Vigilancia..."

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Función para imprimir con color
print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

print_info() {
    echo -e "${YELLOW}ℹ $1${NC}"
}

# 1. Verificar que estamos en el directorio correcto
if [ ! -f "ecosystem.config.js" ]; then
    print_error "No se encuentra ecosystem.config.js. Ejecuta este script desde la raíz del proyecto."
    exit 1
fi

print_success "Directorio verificado"

# 2. Git pull (si estamos en un repo)
if [ -d ".git" ]; then
    print_info "Actualizando código desde Git..."
    git pull origin main || git pull origin master
    print_success "Código actualizado"
else
    print_info "No es un repositorio Git, saltando actualización"
fi

# 3. Backend - Instalar dependencias y compilar
print_info "Desplegando Backend..."
cd backend

# Backup de .env
if [ -f ".env" ]; then
    cp .env .env.backup
    print_success "Backup de .env creado"
fi

# Instalar dependencias
npm install --production=false
print_success "Dependencias de backend instaladas"

# Generar Prisma client
npm run prisma:generate
print_success "Prisma client generado"

# Ejecutar migraciones
npm run prisma:migrate deploy
print_success "Migraciones ejecutadas"

# Build
npm run build
print_success "Backend compilado"

cd ..

# 4. ML Service - Actualizar dependencias
print_info "Desplegando ML Service..."
cd ml-service

# Activar entorno virtual y actualizar dependencias
if [ -d "venv" ]; then
    source venv/bin/activate
    pip install -r requirements.txt
    deactivate
    print_success "Dependencias de ML Service actualizadas"
else
    print_error "No se encuentra venv. Créalo con: python3 -m venv venv"
    exit 1
fi

cd ..

# 5. Reiniciar servicios con PM2
print_info "Reiniciando servicios..."

# Verificar si PM2 está instalado
if ! command -v pm2 &> /dev/null; then
    print_error "PM2 no está instalado. Instálalo con: npm install -g pm2"
    exit 1
fi

# Reiniciar aplicaciones
pm2 reload ecosystem.config.js
print_success "Servicios reiniciados"

# 6. Verificar estado
sleep 3
pm2 status

# 7. Health checks
print_info "Verificando servicios..."

# Backend health check
BACKEND_HEALTH=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/health)
if [ "$BACKEND_HEALTH" = "200" ]; then
    print_success "Backend funcionando correctamente"
else
    print_error "Backend no responde (HTTP $BACKEND_HEALTH)"
fi

# ML Service health check
ML_HEALTH=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8000/health)
if [ "$ML_HEALTH" = "200" ]; then
    print_success "ML Service funcionando correctamente"
else
    print_error "ML Service no responde (HTTP $ML_HEALTH)"
fi

# 8. Mostrar logs recientes
print_info "Últimas líneas de logs:"
pm2 logs --lines 10 --nostream

echo ""
print_success "🎉 Despliegue completado exitosamente!"
echo ""
print_info "Comandos útiles:"
echo "  - Ver logs:      pm2 logs"
echo "  - Ver status:    pm2 status"
echo "  - Reiniciar:     pm2 restart all"
echo "  - Detener:       pm2 stop all"
echo "  - Monitorear:    pm2 monit"
