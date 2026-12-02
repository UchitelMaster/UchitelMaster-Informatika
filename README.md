<div align="center">
  <img src="assets/icons/logo.svg" alt="Учитель-Мастер Информатика" width="96" height="96" />
  <h1>Учитель-Мастер Информатика</h1>
  <p><b>Офлайн десктопное приложение для учителя информатики на Electron и Vanilla JS</b></p>

  <p>
    <img src="https://img.shields.io/badge/Platform-Windows%2010%2F11-0078D6?style=for-the-badge&logo=windows&logoColor=white" alt="Windows" />
    <img src="https://img.shields.io/badge/Electron-33%20LTS-47848F?style=for-the-badge&logo=electron&logoColor=white" alt="Electron" />
    <img src="https://img.shields.io/badge/Mode-100%25%20Offline-22C55E?style=for-the-badge" alt="Offline" />
    <img src="https://img.shields.io/badge/Build-NSIS%20%2B%20Portable-0EA5E9?style=for-the-badge" alt="NSIS + Portable" />
  </p>

  <p>
    <img src="https://skillicons.dev/icons?i=electron,js,html,css,nodejs,githubactions" alt="Стек технологий" />
  </p>
</div>

---

## О проекте

**«Учитель-Мастер Информатика»** — автономное настольное приложение для Windows, разработанное специально для кабинета информатики и ИКТ. Объединяет интерактивную доску для разбора алгоритмов и схем, специализированный расчётчик ИКТ и конструктор проверочных работ с готовыми примерами заданий ОГЭ/ЕГЭ.

Приложение работает полностью без интернета, не обращается к внешним CDN и сохраняет все данные локально в системном каталоге `userData`.

---

## Возможности для учителя информатики

| Модуль | Функционал |
| :--- | :--- |
| **Доска** | Рисование мышью и стилусом (Pointer Events с учётом нажима), кисть, ластик, толщина, палитра, координатная сетка вкл/выкл, Undo/Redo (`Ctrl+Z` / `Ctrl+Y`), экспорт в PNG и автосохранение в `userData/board.json`. |
| **Расчётчик ИКТ** | • **Оценки:** средний балл, количество, качество знаний и успеваемость в %, прогноз «что будет, если поставить X».<br>• **Системы счисления:** перевод `2 ↔ 3 ↔ 8 ↔ 10 ↔ 16` с подсчётом значащих нулей и единиц в двоичной записи.<br>• **Объём и сеть:** перевод биты / байты / КБ / МБ / ГБ (база `1024` для ЕГЭ/ОГЭ и `1000` для СИ) и расчёт времени передачи файла.<br>• **Формулы кодирования:** расчёт информационного объёма текста (`I = K · i`, `N = 2ⁱ`), растрового изображения (`I = W · H · i`) и звука (`I = k · f · i · t`).<br>• Экспорт всех вычислений в CSV (UTF-8 BOM для Excel). |
| **Проверочные** | Банк вопросов по информатике (предустановлены стартовые вопросы по системам счисления, кодированию графики и алгебре логики), один или несколько правильных ответов, редактирование, генерация перемешанных вариантов, лист «Ключ ответов» для учителя, экспорт/импорт JSON, печать (`window.print`), автосохранение в `userData/tests.json`. |

---

## Автоматическая сборка `.exe` на GitHub (GitHub Actions)

В проект встроен готовый workflow `.github/workflows/build-exe.yml`, который автоматически собирает Windows `.exe` (инсталлятор NSIS + переносную версию Portable) в облаке GitHub:

1. Загрузите файлы проекта в свой репозиторий GitHub.
2. Откройте вкладку **Actions** → **Build Windows EXE** → **Run workflow** (или выполните `git push` в ветку `main`).
3. Скачайте готовые `.exe` из раздела **Artifacts** (`uchitel-master-informatika-windows-exe`).
4. Для публикации релиза с прикреплёнными `.exe` во вкладке **Releases** отправьте тег:
   ```bash
   git tag v1.1.0
   git push origin v1.1.0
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
- **CMD / Проводник:**
  ```cmd
  build_exe.bat
  ```
- **PowerShell:**
  ```powershell
  .\build_exe.ps1
  ```
- **Через npm:**
  ```cmd
  npm install
  npm run dist
  ```

### 4. Готовые артефакты
После сборки файлы появляются в папке `dist/`:
- `dist/Учитель-Мастер Информатика Setup 1.1.0.exe` — установщик Windows (NSIS);
- `dist/Учитель-Мастер Информатика 1.1.0.exe` — портативная версия (Portable).

---

## Шрифты и лицензия AA Logotyper

В `assets/fonts/` уже встроены свободные кириллические шрифты (лицензия SIL OFL) для стабильной работы офлайн:
- `NotoSans-Black.ttf` — резервный шрифт заголовков;
- `NotoSans-Regular.ttf` / `NotoSans-Bold.ttf` — основной шрифт интерфейса;
- `LiberationMono-Regular.ttf` — моноширинный шрифт для чисел и систем счисления.

Для заголовков в приоритете настроен фирменный шрифт **AA Logotyper** (`--font-heading: 'AA Logotyper', ...`):

> Положите лицензионные файлы шрифта в `assets/fonts/`. Использование должно соответствовать лицензии.

Ожидаемые имена файлов:
- `assets/fonts/AA-Logotyper.woff2`
- `assets/fonts/AA-Logotyper.woff`
- `assets/fonts/AA-Logotyper.ttf`

После добавления файлов шрифта пересоберите `.exe`, чтобы шрифт вошёл в сборку.

---

## Перенос данных (`userData`)

Все локальные данные приложения сохраняются в папке пользователя Windows:

```text
%APPDATA%\Учитель-Мастер Информатика\
```

Файлы внутри:
- `board.json` — сохранённая интерактивная доска;
- `tests.json` — банк вопросов проверочных работ;
- `calc.json` — последние введённые значения расчётчика.

---

## Структура проекта

```text
teacher-master-informatics/
├── .github/
│   └── workflows/
│       └── build-exe.yml
├── assets/
│   ├── fonts/
│   │   ├── LiberationMono-Regular.ttf
│   │   ├── NotoSans-Black.ttf
│   │   ├── NotoSans-Bold.ttf
│   │   └── NotoSans-Regular.ttf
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
