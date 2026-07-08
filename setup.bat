@echo off
echo ============================================
echo   FinanzasApp - Script de Instalacion
echo ============================================
echo.

echo [1/4] Verificando Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js no encontrado. Instala desde https://nodejs.org
    pause
    exit /b 1
)
echo OK - Node.js encontrado.

echo.
echo [2/4] Instalando dependencias del Backend...
cd backend
call npm install
if errorlevel 1 goto error
cd ..

echo.
echo [3/4] Instalando dependencias del Frontend...
cd frontend
call npm install
if errorlevel 1 goto error
cd ..

echo.
echo [4/4] Configurando variables de entorno...
if not exist backend\.env (
    copy backend\.env.example backend\.env
    echo IMPORTANTE: Edita backend\.env con tus credenciales de MySQL
) else (
    echo Archivo .env ya existe.
)

echo.
echo ============================================
echo   Instalacion completada exitosamente!
echo ============================================
echo.
echo PASOS SIGUIENTES:
echo   1. Edita backend\.env con tu password de MySQL
echo   2. Ejecuta el schema SQL:
echo      mysql -u root -p ^< backend/database/schema.sql
echo   3. Abre DOS terminales:
echo      Terminal 1: cd backend ^&^& npm run dev
echo      Terminal 2: cd frontend ^&^& npm run dev
echo   4. Abre: http://localhost:5173
echo.
pause
exit /b 0

:error
echo.
echo ERROR: Fallo la instalacion.
pause
exit /b 1
