const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i++) {
    crc ^= buffer[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makePngChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([length, typeBuf, data, crcBuf]);
}

function createIconPngBuffer(size) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = size * 4 + 1;
  const raw = Buffer.alloc(size * stride);
  const radius = size * 0.2;

  for (let y = 0; y < size; y++) {
    const rowStart = y * stride;
    raw[rowStart] = 0;
    for (let x = 0; x < size; x++) {
      const idx = rowStart + 1 + x * 4;
      const nx = x / size;
      const ny = y / size;

      const cx = Math.max(radius - x, 0, x - (size - 1 - radius));
      const cy = Math.max(radius - y, 0, y - (size - 1 - radius));
      const inRoundedRect = cx * cx + cy * cy <= radius * radius;

      if (!inRoundedRect) {
        raw[idx] = 0;
        raw[idx + 1] = 0;
        raw[idx + 2] = 0;
        raw[idx + 3] = 0;
        continue;
      }

      let r = Math.round(18 + ny * 16);
      let g = Math.round(28 + ny * 22);
      let b = Math.round(48 + ny * 32);
      const a = 255;

      const border = size * 0.05;
      const innerBorder = size * 0.095;
      if (
        x >= border &&
        x <= size - border &&
        y >= border &&
        y <= size - border &&
        (x < innerBorder || x > size - innerBorder || y < innerBorder || y > size - innerBorder)
      ) {
        r = 249;
        g = 115;
        b = 22;
      }

      const inBoard = nx >= 0.22 && nx <= 0.78 && ny >= 0.25 && ny <= 0.68;
      const inBoardFrame = nx >= 0.19 && nx <= 0.81 && ny >= 0.22 && ny <= 0.71;
      const inTray = nx >= 0.26 && nx <= 0.74 && ny >= 0.74 && ny <= 0.79;
      const inChalk = nx >= 0.56 && nx <= 0.70 && ny >= 0.62 && ny <= 0.655;
      const inLine1 = nx >= 0.28 && nx <= 0.64 && ny >= 0.34 && ny <= 0.385;
      const inLine2 = nx >= 0.28 && nx <= 0.52 && ny >= 0.44 && ny <= 0.485;

      if (inBoardFrame && !inBoard) {
        r = 249;
        g = 115;
        b = 22;
      } else if (inBoard) {
        r = 20;
        g = 56;
        b = 52;
      }

      if (inLine1 || inLine2 || inChalk) {
        r = 248;
        g = 250;
        b = 252;
      } else if (inTray) {
        r = 249;
        g = 115;
        b = 22;
      }

      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = a;
    }
  }

  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', idat),
    makePngChunk('IEND', Buffer.alloc(0))
  ]);
}

function createIcoFromPng(png256Buffer) {
  const header = Buffer.from([0, 0, 1, 0, 1, 0]);
  const entry = Buffer.alloc(16);
  entry[0] = 0;
  entry[1] = 0;
  entry[2] = 0;
  entry[3] = 0;
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(png256Buffer.length, 8);
  entry.writeUInt32LE(22, 12);
  return Buffer.concat([header, entry, png256Buffer]);
}

function ensureDefaultIcons() {
  const iconsDir = path.join(__dirname, 'assets', 'icons');
  const fontsDir = path.join(__dirname, 'assets', 'fonts');
  fs.mkdirSync(iconsDir, { recursive: true });
  fs.mkdirSync(fontsDir, { recursive: true });

  const pngPath = path.join(iconsDir, 'icon.png');
  const icoPath = path.join(iconsDir, 'icon.ico');

  if (!fs.existsSync(pngPath)) {
    fs.writeFileSync(pngPath, createIconPngBuffer(512));
  }
  if (!fs.existsSync(icoPath)) {
    const png256 = createIconPngBuffer(256);
    fs.writeFileSync(icoPath, createIcoFromPng(png256));
  }
}

if (process.argv.includes('--generate-icons')) {
  ensureDefaultIcons();
  process.exit(0);
}

const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');

const ALLOWED_DATA_FILES = new Set(['board.json', 'tests.json', 'calc.json']);

let mainWindow = null;

function getSafeDataPath(filename) {
  if (typeof filename !== 'string' || !ALLOWED_DATA_FILES.has(filename)) {
    throw new Error(`Недопустимое имя файла данных: ${filename}`);
  }
  return path.join(app.getPath('userData'), filename);
}

function createMainWindow() {
  ensureDefaultIcons();

  const iconFile = process.platform === 'win32'
    ? path.join(__dirname, 'assets', 'icons', 'icon.ico')
    : path.join(__dirname, 'assets', 'icons', 'icon.png');

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 980,
    minHeight: 680,
    title: 'Учитель-Мастер',
    icon: iconFile,
    frame: true,
    backgroundColor: '#0f172a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  Menu.setApplicationMenu(null);

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

ipcMain.handle('storage:read', async (_event, filename) => {
  try {
    const filePath = getSafeDataPath(filename);
    if (!fs.existsSync(filePath)) {
      return { ok: true, data: null };
    }
    const raw = await fs.promises.readFile(filePath, 'utf-8');
    return { ok: true, data: JSON.parse(raw) };
  } catch (error) {
    return { ok: false, error: `Ошибка чтения ${filename}: ${error.message}` };
  }
});

ipcMain.handle('storage:write', async (_event, filename, payload) => {
  try {
    const filePath = getSafeDataPath(filename);
    await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
    const serialized = JSON.stringify(payload, null, 2);
    await fs.promises.writeFile(filePath, serialized, 'utf-8');
    return { ok: true };
  } catch (error) {
    return { ok: false, error: `Ошибка сохранения ${filename}: ${error.message}` };
  }
});

ipcMain.handle('file:savePng', async (_event, dataUrl, defaultName = 'doska.png') => {
  try {
    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: 'Сохранить доску как PNG',
      defaultPath: path.join(app.getPath('documents'), defaultName),
      filters: [{ name: 'Изображение PNG', extensions: ['png'] }]
    });

    if (canceled || !filePath) {
      return { ok: true, canceled: true };
    }

    const base64Data = String(dataUrl).replace(/^data:image\/png;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');
    await fs.promises.writeFile(filePath, buffer);
    return { ok: true, canceled: false, filePath };
  } catch (error) {
    return { ok: false, error: `Не удалось сохранить PNG: ${error.message}` };
  }
});

ipcMain.handle('file:saveCsv', async (_event, csvContent, defaultName = 'raschet.csv') => {
  try {
    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: 'Экспорт результатов в CSV',
      defaultPath: path.join(app.getPath('documents'), defaultName),
      filters: [{ name: 'Таблица CSV (Excel)', extensions: ['csv'] }]
    });

    if (canceled || !filePath) {
      return { ok: true, canceled: true };
    }

    await fs.promises.writeFile(filePath, '\uFEFF' + String(csvContent), 'utf-8');
    return { ok: true, canceled: false, filePath };
  } catch (error) {
    return { ok: false, error: `Не удалось сохранить CSV: ${error.message}` };
  }
});

ipcMain.handle('file:saveJson', async (_event, data, defaultName = 'proverochnaya.json') => {
  try {
    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: 'Экспорт проверочной работы в JSON',
      defaultPath: path.join(app.getPath('documents'), defaultName),
      filters: [{ name: 'Файл JSON', extensions: ['json'] }]
    });

    if (canceled || !filePath) {
      return { ok: true, canceled: true };
    }

    await fs.promises.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
    return { ok: true, canceled: false, filePath };
  } catch (error) {
    return { ok: false, error: `Не удалось сохранить JSON: ${error.message}` };
  }
});

ipcMain.handle('file:openJson', async () => {
  try {
    const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
      title: 'Импорт проверочной работы из JSON',
      defaultPath: app.getPath('documents'),
      properties: ['openFile'],
      filters: [{ name: 'Файл JSON', extensions: ['json'] }]
    });

    if (canceled || !filePaths || filePaths.length === 0) {
      return { ok: true, canceled: true };
    }

    const raw = await fs.promises.readFile(filePaths[0], 'utf-8');
    const parsed = JSON.parse(raw);
    return { ok: true, canceled: false, data: parsed, filePath: filePaths[0] };
  } catch (error) {
    return { ok: false, error: `Не удалось загрузить JSON: ${error.message}` };
  }
});

ipcMain.handle('dialog:showError', async (_event, title, message) => {
  await dialog.showMessageBox(mainWindow, {
    type: 'error',
    title: title || 'Ошибка — Учитель-Мастер',
    message: String(message || 'Произошла непредвиденная ошибка.'),
    buttons: ['Понятно']
  });
});

ipcMain.handle('dialog:showInfo', async (_event, title, message) => {
  await dialog.showMessageBox(mainWindow, {
    type: 'info',
    title: title || 'Учитель-Мастер',
    message: String(message || ''),
    buttons: ['ОК']
  });
});

ipcMain.handle('dialog:confirm', async (_event, title, message) => {
  const result = await dialog.showMessageBox(mainWindow, {
    type: 'question',
    title: title || 'Подтверждение',
    message: String(message || 'Вы уверены?'),
    buttons: ['Да', 'Отмена'],
    defaultId: 0,
    cancelId: 1
  });
  return result.response === 0;
});

ipcMain.handle('app:getUserDataPath', () => app.getPath('userData'));

app.whenReady().then(() => {
  app.setName('Учитель-Мастер');
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
