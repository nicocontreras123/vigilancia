.PHONY: help setup install dev docker-up docker-down logs clean

help:
	@echo "Comandos disponibles:"
	@echo "  make setup       - Configura el proyecto completo"
	@echo "  make install     - Instala todas las dependencias"
	@echo "  make dev         - Inicia todos los servicios en desarrollo"
	@echo "  make docker-up   - Inicia todos los servicios con Docker"
	@echo "  make docker-down - Detiene todos los servicios Docker"
	@echo "  make logs        - Muestra logs de Docker"
	@echo "  make clean       - Limpia archivos temporales y builds"

setup:
	@echo "🚀 Configurando proyecto..."
	@cp backend/.env.example backend/.env || true
	@cp ml-service/.env.example ml-service/.env || true
	@cp frontend/.env.example frontend/.env || true
	@echo "✅ Archivos .env creados. Por favor configúralos antes de continuar."

install:
	@echo "📦 Instalando dependencias del backend..."
	@cd backend && npm install
	@echo "📦 Instalando dependencias del ML service..."
	@cd ml-service && python3 -m venv venv && . venv/bin/activate && pip install -r requirements.txt
	@echo "📦 Instalando dependencias del frontend..."
	@cd frontend && npm install
	@echo "✅ Todas las dependencias instaladas."

dev:
	@echo "🔧 Iniciando servicios en modo desarrollo..."
	@echo "Asegúrate de tener PostgreSQL corriendo."
	@cd backend && npm run start:dev &
	@cd ml-service && . venv/bin/activate && uvicorn src.app:app --reload &
	@cd frontend && npm start &

docker-up:
	@echo "🐳 Iniciando servicios con Docker..."
	@docker-compose up -d
	@echo "✅ Servicios iniciados. Revisa con 'make logs'"

docker-down:
	@echo "🛑 Deteniendo servicios Docker..."
	@docker-compose down

logs:
	@docker-compose logs -f

clean:
	@echo "🧹 Limpiando archivos temporales..."
	@rm -rf backend/node_modules backend/dist backend/logs
	@rm -rf ml-service/venv ml-service/temp ml-service/logs
	@rm -rf frontend/node_modules frontend/.expo frontend/dist
	@echo "✅ Limpieza completada."
