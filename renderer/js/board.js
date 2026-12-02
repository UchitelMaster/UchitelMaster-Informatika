import { loadData, saveData, savePngDialog, confirmAction, showInfo } from './storage.js';

const BOARD_FILE = 'board.json';
const MAX_HISTORY = 100;
const GRID_STEP = 28;

export async function initBoard() {
  const stage = document.getElementById('board-stage');
  const canvas = document.getElementById('board-canvas');
  const ctx = canvas.getContext('2d');

  const inkCanvas = document.createElement('canvas');
  const inkCtx = inkCanvas.getContext('2d');

  const btnBrush = document.getElementById('tool-brush');
  const btnEraser = document.getElementById('tool-eraser');
  const sizeInput = document.getElementById('board-size');
  const sizeValue = document.getElementById('board-size-value');
  const colorInput = document.getElementById('board-color');
  const swatches = document.getElementById('board-swatches');
  const btnGrid = document.getElementById('board-grid-toggle');
  const btnUndo = document.getElementById('board-undo');
  const btnRedo = document.getElementById('board-redo');
  const btnClear = document.getElementById('board-clear');
  const btnSavePng = document.getElementById('board-save-png');
  const statusEl = document.getElementById('board-status');

  const state = {
    tool: 'brush',
    color: '#111827',
    size: 4,
    grid: true,
    strokes: [],
    undoStack: [],
    redoStack: []
  };

  let isDrawing = false;
  let activePointerId = null;
  let currentStroke = null;
  let saveTimer = null;

  const saved = await loadData(BOARD_FILE, null);
  if (saved && typeof saved === 'object') {
    if (Array.isArray(saved.strokes)) state.strokes = saved.strokes;
    if (typeof saved.grid === 'boolean') state.grid = saved.grid;
    if (typeof saved.color === 'string') state.color = saved.color;
    if (typeof saved.size === 'number') state.size = saved.size;
  }

  sizeInput.value = String(state.size);
  sizeValue.textContent = `${state.size} px`;
  colorInput.value = state.color;
  updateSwatchSelection(state.color);
  updateGridButton();

  function cloneStrokes(strokes) {
    return strokes.map((s) => ({
      tool: s.tool,
      color: s.color,
      size: s.size,
      points: s.points.map((p) => ({ x: p.x, y: p.y, p: p.p }))
    }));
  }

  function pushUndoSnapshot() {
    state.undoStack.push(cloneStrokes(state.strokes));
    if (state.undoStack.length > MAX_HISTORY) {
      state.undoStack.shift();
    }
    state.redoStack = [];
    updateHistoryButtons();
  }

  function updateHistoryButtons() {
    btnUndo.disabled = state.undoStack.length === 0;
    btnRedo.disabled = state.redoStack.length === 0;
  }

  function updateGridButton() {
    btnGrid.textContent = state.grid ? 'Сетка: Вкл' : 'Сетка: Выкл';
    btnGrid.setAttribute('aria-pressed', String(state.grid));
    btnGrid.classList.toggle('btn-tool', state.grid);
    btnGrid.classList.toggle('is-active', state.grid);
  }

  function updateSwatchSelection(hexColor) {
    const normalized = hexColor.toLowerCase();
    swatches.querySelectorAll('.swatch').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.color.toLowerCase() === normalized);
    });
  }

  function setTool(tool) {
    state.tool = tool;
    btnBrush.classList.toggle('is-active', tool === 'brush');
    btnEraser.classList.toggle('is-active', tool === 'eraser');
  }

  function scheduleAutosave() {
    statusEl.textContent = 'Сохранение...';
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      const ok = await saveData(BOARD_FILE, {
        version: 1,
        grid: state.grid,
        color: state.color,
        size: state.size,
        strokes: state.strokes
      });
      statusEl.textContent = ok ? 'Сохранено' : 'Ошибка сохранения';
    }, 450);
  }

  function resizeCanvas() {
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    inkCanvas.width = canvas.width;
    inkCanvas.height = canvas.height;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    inkCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    redrawAll();
  }

  function drawGridOn(targetCtx, width, height) {
    targetCtx.save();
    targetCtx.strokeStyle = '#e2e8f0';
    targetCtx.lineWidth = 1;
    targetCtx.beginPath();

    for (let x = GRID_STEP; x < width; x += GRID_STEP) {
      targetCtx.moveTo(x + 0.5, 0);
      targetCtx.lineTo(x + 0.5, height);
    }
    for (let y = GRID_STEP; y < height; y += GRID_STEP) {
      targetCtx.moveTo(0, y + 0.5);
      targetCtx.lineTo(width, y + 0.5);
    }
    targetCtx.stroke();
    targetCtx.restore();
  }

  function drawStrokeOn(targetCtx, stroke) {
    const pts = stroke.points;
    if (!pts || pts.length === 0) return;

    targetCtx.save();
    targetCtx.lineCap = 'round';
    targetCtx.lineJoin = 'round';

    if (stroke.tool === 'eraser') {
      targetCtx.globalCompositeOperation = 'destination-out';
      targetCtx.strokeStyle = 'rgba(0,0,0,1)';
    } else {
      targetCtx.globalCompositeOperation = 'source-over';
      targetCtx.strokeStyle = stroke.color;
    }

    const baseWidth = stroke.tool === 'eraser' ? Math.max(stroke.size * 2.2, 10) : stroke.size;

    if (pts.length === 1) {
      targetCtx.fillStyle = stroke.tool === 'eraser' ? 'rgba(0,0,0,1)' : stroke.color;
      targetCtx.beginPath();
      targetCtx.arc(pts[0].x, pts[0].y, (baseWidth * (pts[0].p || 1)) / 2, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.restore();
      return;
    }

    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const pressure = ((prev.p || 1) + (curr.p || 1)) / 2;
      targetCtx.lineWidth = Math.max(1, baseWidth * pressure);
      targetCtx.beginPath();
      targetCtx.moveTo(prev.x, prev.y);
      targetCtx.lineTo(curr.x, curr.y);
      targetCtx.stroke();
    }

    targetCtx.restore();
  }

  function redrawAll() {
    const rect = stage.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    if (width <= 0 || height <= 0) return;

    inkCtx.clearRect(0, 0, width, height);
    for (const stroke of state.strokes) {
      drawStrokeOn(inkCtx, stroke);
    }

    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    if (state.grid) {
      drawGridOn(ctx, width, height);
    }
    ctx.drawImage(inkCanvas, 0, 0, width, height);
    ctx.restore();
  }

  function getPointerPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const isPen = event.pointerType === 'pen';
    const pressure = isPen && event.pressure > 0 ? Math.min(Math.max(event.pressure * 1.4, 0.35), 1.6) : 1;
    return {
      x: Number((event.clientX - rect.left).toFixed(1)),
      y: Number((event.clientY - rect.top).toFixed(1)),
      p: Number(pressure.toFixed(2))
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);

    isDrawing = true;
    activePointerId = event.pointerId;
    pushUndoSnapshot();

    currentStroke = {
      tool: state.tool,
      color: state.color,
      size: state.size,
      points: [getPointerPoint(event)]
    };
    state.strokes.push(currentStroke);
    redrawAll();
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!isDrawing || event.pointerId !== activePointerId || !currentStroke) return;
    event.preventDefault();

    const pt = getPointerPoint(event);
    const last = currentStroke.points[currentStroke.points.length - 1];
    const dist = Math.hypot(pt.x - last.x, pt.y - last.y);
    if (dist < 1.2) return;

    currentStroke.points.push(pt);
    redrawAll();
  });

  function finishStroke(event) {
    if (!isDrawing || event.pointerId !== activePointerId) return;
    isDrawing = false;
    activePointerId = null;
    currentStroke = null;
    scheduleAutosave();
  }

  canvas.addEventListener('pointerup', finishStroke);
  canvas.addEventListener('pointercancel', finishStroke);

  btnBrush.addEventListener('click', () => setTool('brush'));
  btnEraser.addEventListener('click', () => setTool('eraser'));

  sizeInput.addEventListener('input', () => {
    state.size = Number(sizeInput.value);
    sizeValue.textContent = `${state.size} px`;
    scheduleAutosave();
  });

  colorInput.addEventListener('input', () => {
    state.color = colorInput.value;
    updateSwatchSelection(state.color);
    setTool('brush');
    scheduleAutosave();
  });

  swatches.addEventListener('click', (event) => {
    const btn = event.target.closest('.swatch');
    if (!btn) return;
    state.color = btn.dataset.color;
    colorInput.value = state.color;
    updateSwatchSelection(state.color);
    setTool('brush');
    scheduleAutosave();
  });

  btnGrid.addEventListener('click', () => {
    state.grid = !state.grid;
    updateGridButton();
    redrawAll();
    scheduleAutosave();
  });

  function doUndo() {
    if (state.undoStack.length === 0) return;
    state.redoStack.push(cloneStrokes(state.strokes));
    state.strokes = state.undoStack.pop();
    updateHistoryButtons();
    redrawAll();
    scheduleAutosave();
  }

  function doRedo() {
    if (state.redoStack.length === 0) return;
    state.undoStack.push(cloneStrokes(state.strokes));
    state.strokes = state.redoStack.pop();
    updateHistoryButtons();
    redrawAll();
    scheduleAutosave();
  }

  btnUndo.addEventListener('click', doUndo);
  btnRedo.addEventListener('click', doRedo);

  btnClear.addEventListener('click', async () => {
    if (state.strokes.length === 0) return;
    const confirmed = await confirmAction('Очистить всю доску? Действие можно будет отменить кнопкой «Отменить».', 'Очистка доски');
    if (!confirmed) return;

    pushUndoSnapshot();
    state.strokes = [];
    redrawAll();
    scheduleAutosave();
  });

  btnSavePng.addEventListener('click', async () => {
    redrawAll();
    const stamp = new Date().toISOString().slice(0, 10);
    const dataUrl = canvas.toDataURL('image/png');
    const savedPath = await savePngDialog(dataUrl, `doska-informatika-${stamp}.png`);
    if (savedPath) {
      await showInfo(`Изображение доски сохранено:\n${savedPath}`, 'Сохранение PNG');
    }
  });

  window.addEventListener('keydown', (event) => {
    const boardTab = document.getElementById('tab-board');
    if (!boardTab.classList.contains('is-active')) return;
    if (event.target.matches('input, textarea, select')) return;

    if (event.ctrlKey && event.key.toLowerCase() === 'z' && !event.shiftKey) {
      event.preventDefault();
      doUndo();
    } else if ((event.ctrlKey && event.key.toLowerCase() === 'y') || (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'z')) {
      event.preventDefault();
      doRedo();
    } else if (event.key.toLowerCase() === 'b') {
      setTool('brush');
    } else if (event.key.toLowerCase() === 'e') {
      setTool('eraser');
    }
  });

  const resizeObserver = new ResizeObserver(() => resizeCanvas());
  resizeObserver.observe(stage);

  updateHistoryButtons();
  resizeCanvas();

  return { resizeCanvas };
}
