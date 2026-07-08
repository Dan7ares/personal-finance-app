@echo off
echo.
echo ============================================
echo   FinanzasApp - Configuracion de MySQL
echo ============================================
echo.
echo Creando base de datos "finanzas_db"...
echo (Se pedira la contrasena de MySQL: 1234)
echo.

mysql -u root -p1234 < "%~dp0schema.sql"

if %ERRORLEVEL% == 0 (
    echo.
    echo [OK] Base de datos creada e inicializada con exito.
    echo.
    echo Tablas creadas:
    mysql -u root -p1234 -e "USE finanzas_db; SHOW TABLES;"
    echo.
    echo Ahora puedes iniciar el servidor backend:
    echo   cd backend
    echo   npm install
    echo   npm run dev
) else (
    echo.
    echo [ERROR] Hubo un problema al crear la base de datos.
    echo Verifica que MySQL este corriendo y la contrasena sea correcta.
    echo.
)

pause
