<div align="center">
  <img src="assets/icons/logo.svg" alt="Учитель-Мастер" width="96" height="96" />
  <h1>Учитель-Мастер</h1>
  <p><b>Офлайн десктопное приложение для учителя на Electron и Vanilla JS</b></p>

  <p>
    <img src="https://img.shields.io/badge/Platform-Windows%2010%2F11-0078D6?style=for-the-badge&logo=windows&logoColor=white" alt="Windows" />
    <img src="https://img.shields.io/badge/Electron-33%20LTS-47848F?style=for-the-badge&logo=electron&logoColor=white" alt="Electron" />
    <img src="https://img.shields.io/badge/Mode-100%25%20Offline-22C55E?style=for-the-badge" alt="Offline" />
    <img src="https://img.shields.io/badge/Build-NSIS%20%2B%20Portable-F97316?style=for-the-badge" alt="NSIS + Portable" />
  </p>

  <p>
    <img src="https://skillicons.dev/icons?i=electron,js,html,css,nodejs,githubactions" alt="Стек технологий" />
  </p>
</div>

---

## О проекте

**«Учитель-Мастер»** — автономное настольное приложение для Windows, объединяющее интерактивную доску, учительский расчётчик и конструктор проверочных работ. Приложение работает полностью без интернета, не использует сторонние CDN и хранит все пользовательские данные локально в системной папке `userData`.

---

## Возможности

| Модуль | Функционал |
| :--- | :--- |
| **Доска** | Рисование мышью и стилусом (Pointer Events с поддержкой нажима), кисть, ластик, толщина, палитра, сетка вкл/выкл, Undo/Redo (`Ctrl+Z` / `Ctrl+Y`), экспорт в PNG и автосохранение в `userData/board.json`. |
| **Расчётчик** | Калькулятор оценок (средний балл, количество, качество знаний и успеваемость в %), прогноз «что будет, если поставить X», конвертер систем счисления (`10 ↔ 2 / 8 / 16`), расчёт объёма файла и времени передачи, экспорт в CSV (UTF-8 BOM для Excel). |
| **Проверочные** | Конструктор вопросов (один или несколько верных ответов), редактирование и удаление, генерация перемешанных вариантов, отдельный лист «Ключ ответов» для учителя, экспорт/импорт JSON, печать (`window.print`), автосохранение в `userData/tests.json`. |

---

## Автоматическая сборка `.exe` на GitHub (GitHub Actions)

В репозиторий встроен готовый workflow `.github/workflows/build-exe.yml`, который автоматически компилирует Windows `.exe` (инсталлятор NSIS + переносную версию Portable) в облаке GitHub без настройки локального окружения:

1. Загрузите содержимое проекта в свой репозиторий GitHub.
2. Перейдите во вкладку **Actions** → **Build Windows EXE** → **Run workflow** (или просто сделайте `git push` в ветку `main`).
3. После завершения сборки скачайте архив **teacher-master-windows-exe** из раздела **Artifacts** — внутри окажутся оба готовых файла `.exe`.
4. Чтобы автоматически опубликовать релиз с прикреплёнными `.exe` во вкладке **Releases**, создайте тег версии:
   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```

---

## Локальный запуск и сборка `.exe` на Windows

### 1. Установка Node.js LTS
1. Скачайте **Node.js LTS** для Windows с официального сайта: https://nodejs.org/
2. Установите с параметрами по умолчанию (включая `npm`).
3. Проверьте установку в терминале:
   ```cmd
   node -v
   npm -v
   ```

### 2. Запуск в режиме разработки
```cmd
npm install
npm start
```

### 3. Сборка Windows `.exe`
Запустите скрипт из корня проекта:

- **CMD / Проводник:**
  ```cmd
  build_exe.bat
  ```
- **PowerShell:**
  ```powershell
  .\build_exe.ps1
  ```
- **Вручную через npm:**
  ```cmd
  npm install
  npm run dist
  ```

Отдельные цели сборки:
- Только установщик NSIS: `npm run dist:nsis`
- Только переносная версия Portable: `npm run dist:portable`

### 4. Готовые артефакты
После сборки файлы появляются в папке `dist/`:
- `dist/Учитель-Мастер Setup 1.0.0.exe` — установщик Windows (NSIS, с выбором директории и ярлыком на рабочем столе);
- `dist/Учитель-Мастер 1.0.0.exe` — портативная версия (Portable), не требует установки.

---

## Шрифты и лицензия AA Logotyper

В папку `assets/fonts/` уже встроены свободные кириллические шрифты (лицензия SIL OFL) для стабильной офлайн-типографики из коробки:
- `NotoSans-Black.ttf` — резервный шрифт заголовков;
- `NotoSans-Regular.ttf` / `NotoSans-Bold.ttf` — основной текст интерфейса;
- `LiberationMono-Regular.ttf` — моноширинный шрифт для чисел и систем счисления.

Для заголовков в приоритете настроен фирменный шрифт **AA Logotyper** (`--font-heading: 'AA Logotyper', ...`):

> Положите лицензионные файлы шрифта в `assets/fonts/`. Использование должно соответствовать лицензии.

Поддерживаемые имена файлов:
- `assets/fonts/AA-Logotyper.woff2`
- `assets/fonts/AA-Logotyper.woff`
- `assets/fonts/AA-Logotyper.ttf`

После добавления файлов шрифта пересоберите `.exe` (локально или через GitHub Actions), чтобы шрифт вошёл в сборку.

---

## Перенос данных (`userData`)

Все локальные данные приложения сохраняются в каталоге пользователя Windows:

```text
%APPDATA%\Учитель-Мастер\
```

Файлы внутри:
- `board.json` — сохранённая интерактивная доска;
- `tests.json` — база вопросов проверочных работ;
- `calc.json` — последние введённые данные расчётчика.

Для переноса на другой ПК скопируйте эти `.json`-файлы в ту же папку `%APPDATA%\Учитель-Мастер\`.

---

## Структура проекта

```text
teacher-master/
├── .github/
│   └── workflows/
│       └── build-exe.yml
├── assets/
│   ├── fonts/
│   │   ├── NotoSans-Black.ttf
│   │   ├── NotoSans-Regular.ttf
│   │   ├── NotoSans-Bold.ttf
│   │   └── LiberationMono-Regular.ttf
│   └── icons/
│       ├── icon.ico
│       ├── icon.png
│       └── logo.svg
├── renderer/
│   ├── css/
│   │   └── styles.css
│   ├── js/
│   │   ├── app.js
│   │   ├── board.js
│   │   ├── calc.js
│   │   ├── storage.js
│   │   └── tests.js
│   └── index.html
├── .gitignore
├── README.md
├── build_exe.bat
├── build_exe.ps1
├── electron-builder.yml
├── main.js
├── package.json
└── preload.js
```

---

## Безопасность

- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`
- Обмен между интерфейсом и файловой системой идёт строго через `preload.js` и белый список IPC-каналов
- Жёсткая политика `Content-Security-Policy` без внешних запросов и CDN
