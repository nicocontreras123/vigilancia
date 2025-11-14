#!/bin/bash

# Script para probar la webcam antes de integrar con la aplicación

echo "🎥 Test de Webcam para Sistema de Vigilancia"
echo "==========================================="
echo ""

# Detectar sistema operativo
OS=$(uname -s)
echo "Sistema operativo detectado: $OS"
echo ""

# Verificar FFmpeg
if ! command -v ffmpeg &> /dev/null; then
    echo "❌ FFmpeg no está instalado"
    echo "Instala FFmpeg primero:"
    if [[ "$OS" == "Darwin" ]]; then
        echo "  brew install ffmpeg"
    elif [[ "$OS" == "Linux" ]]; then
        echo "  sudo apt-get install ffmpeg"
    fi
    exit 1
fi

echo "✅ FFmpeg instalado: $(ffmpeg -version | head -n1)"
echo ""

# Listar dispositivos según el sistema operativo
echo "📹 Dispositivos de video disponibles:"
echo "-----------------------------------"

if [[ "$OS" == "Darwin" ]]; then
    echo "Listando dispositivos AVFoundation..."
    echo ""
    ffmpeg -f avfoundation -list_devices true -i "" 2>&1 | grep -A 10 "AVFoundation video devices"

    echo ""
    echo "Para usar en la aplicación:"
    echo "  - Webcam ID 0: Primera cámara listada (normalmente FaceTime HD Camera)"
    echo "  - Webcam ID 1: Segunda cámara (si existe)"

elif [[ "$OS" == "Linux" ]]; then
    echo "Listando dispositivos Video4Linux..."
    echo ""
    ls -la /dev/video* 2>/dev/null || echo "No se encontraron dispositivos /dev/video*"

    if command -v v4l2-ctl &> /dev/null; then
        echo ""
        v4l2-ctl --list-devices
    fi

    echo ""
    echo "Para usar en la aplicación:"
    echo "  - Webcam ID 0: /dev/video0"
    echo "  - Webcam ID 1: /dev/video1"

else
    echo "❌ Sistema operativo no soportado para este script"
    echo "Ejecuta manualmente: ffmpeg -list_devices true -f dshow -i dummy"
    exit 1
fi

echo ""
echo "==========================================="
echo "🧪 Prueba rápida de captura"
echo "-----------------------------------"
echo "Capturando 1 frame de prueba..."
echo ""

# Directorio temporal
TEST_DIR="/tmp/vigilancia-webcam-test"
mkdir -p "$TEST_DIR"

# Capturar según el sistema
if [[ "$OS" == "Darwin" ]]; then
    # macOS - capturar de la primera cámara
    ffmpeg -f avfoundation -framerate 30 -i "0:none" -frames:v 1 "$TEST_DIR/test-frame.jpg" -y 2>&1 | tail -n 10

elif [[ "$OS" == "Linux" ]]; then
    # Linux - capturar de /dev/video0
    if [ -e /dev/video0 ]; then
        ffmpeg -f v4l2 -framerate 30 -video_size 1280x720 -i /dev/video0 -frames:v 1 "$TEST_DIR/test-frame.jpg" -y 2>&1 | tail -n 10
    else
        echo "❌ No se encontró /dev/video0"
        exit 1
    fi
fi

# Verificar resultado
if [ -f "$TEST_DIR/test-frame.jpg" ]; then
    echo ""
    echo "✅ Frame capturado exitosamente!"
    echo "📁 Archivo guardado en: $TEST_DIR/test-frame.jpg"

    # Mostrar tamaño del archivo
    FILE_SIZE=$(ls -lh "$TEST_DIR/test-frame.jpg" | awk '{print $5}')
    echo "📊 Tamaño: $FILE_SIZE"

    echo ""
    echo "Para ver la imagen:"
    if [[ "$OS" == "Darwin" ]]; then
        echo "  open $TEST_DIR/test-frame.jpg"
        # Abrir automáticamente en macOS
        open "$TEST_DIR/test-frame.jpg" 2>/dev/null
    else
        echo "  xdg-open $TEST_DIR/test-frame.jpg"
    fi

    echo ""
    echo "✅ Todo listo! Tu webcam está funcionando correctamente."
    echo ""
    echo "Próximos pasos:"
    echo "1. Inicia el backend: cd backend && npm run start:dev"
    echo "2. Inicia el frontend y agrega una cámara tipo WEBCAM"
    echo "3. Usa webcamId '0' (o el número que desees probar)"

else
    echo ""
    echo "❌ No se pudo capturar el frame"
    echo "Verifica que:"
    echo "  - La webcam no esté siendo usada por otra aplicación"
    echo "  - Tienes permisos de acceso a la cámara"
    if [[ "$OS" == "Darwin" ]]; then
        echo "  - En macOS: System Preferences > Security & Privacy > Camera"
    elif [[ "$OS" == "Linux" ]]; then
        echo "  - En Linux: Tu usuario está en el grupo 'video'"
        echo "    Ejecuta: sudo usermod -a -G video $USER"
        echo "    Luego reinicia sesión"
    fi
    exit 1
fi

echo ""
echo "==========================================="
