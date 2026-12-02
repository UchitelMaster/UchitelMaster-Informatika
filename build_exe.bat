@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo ============================================================
echo   Сборка приложения "Учитель-Мастер Информатика" (.exe)
echo ============================================================
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo [ОШИБКА] Node.js не найден. Установите Node.js LTS с https://nodejs.org/
  pause
  exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
  echo [ОШИБКА] npm не найден. Переустановите Node.js LTS.
  pause
  exit /b 1
)

echo Найден Node.js:
node -v
echo Найден npm:
call npm -v
echo.

if not exist "node_modules" (
  echo [1/2] Папка node_modules не найдена. Выполняется npm install...
  call npm install
  if errorlevel 1 (
    echo [ОШИБКА] Не удалось установить зависимости.
    pause
    exit /b 1
  )
) else (
  echo [1/2] Зависимости уже установлены.
)

echo.
echo [2/2] Сборка инсталлятора NSIS и Portable .exe...
call npm run dist
if errorlevel 1 (
  echo [ОШИБКА] Сборка завершилась с ошибкой.
  pause
  exit /b 1
)

echo.
echo ============================================================
echo   Сборка успешно завершена! Готовые файлы .exe:
echo ============================================================
for %%f in ("dist\*.exe") do (
  echo   %%~ff
)
echo.
pause
