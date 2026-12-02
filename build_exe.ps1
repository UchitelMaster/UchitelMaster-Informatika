[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$ErrorActionPreference = "Stop"

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  Сборка приложения «Учитель-Мастер Информатика» (.exe)" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "[ОШИБКА] Node.js не найден. Установите Node.js LTS с https://nodejs.org/" -ForegroundColor Red
    exit 1
}

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Write-Host "[ОШИБКА] npm не найден. Переустановите Node.js LTS." -ForegroundColor Red
    exit 1
}

Write-Host ("Node.js: " + (node -v))
Write-Host ("npm:     " + (npm -v))
Write-Host ""

if (-not (Test-Path -Path "node_modules")) {
    Write-Host "[1/2] Папка node_modules не найдена. Выполняется npm install..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ОШИБКА] Не удалось выполнить npm install." -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "[1/2] Папка node_modules уже существует." -ForegroundColor Green
}

Write-Host ""
Write-Host "[2/2] Запуск сборки (npm run dist)..." -ForegroundColor Yellow
npm run dist
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ОШИБКА] Ошибка при сборке electron-builder." -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "============================================================" -ForegroundColor Green
Write-Host "  Сборка успешно завершена! Готовые файлы .exe:" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green

$exeFiles = Get-ChildItem -Path "dist" -Filter "*.exe" -ErrorAction SilentlyContinue
if ($exeFiles) {
    foreach ($file in $exeFiles) {
        Write-Host ("  " + $file.FullName) -ForegroundColor White
    }
} else {
    Write-Host "  Файлы .exe в папке dist/ не обнаружены." -ForegroundColor Yellow
}
