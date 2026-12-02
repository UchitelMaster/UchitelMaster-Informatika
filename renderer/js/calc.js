import { loadData, saveData, saveCsvDialog, showInfo } from './storage.js';

const CALC_FILE = 'calc.json';

function parseGrades(rawText) {
  if (!rawText) return [];
  const matches = rawText.match(/[1-5]/g);
  return matches ? matches.map(Number) : [];
}

function calcGradeStats(grades) {
  const count = grades.length;
  if (count === 0) {
    return { count: 0, avg: null, quality: 0, success: 0, dist: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } };
  }
  const dist = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  for (const g of grades) {
    sum += g;
    if (dist[g] !== undefined) dist[g]++;
  }
  const avg = sum / count;
  const quality = ((dist[4] + dist[5]) / count) * 100;
  const success = ((dist[3] + dist[4] + dist[5]) / count) * 100;
  return { count, avg, quality, success, dist };
}

function parseBigIntByBase(str, base) {
  const cleaned = str.trim().replace(/\s+/g, '');
  if (!cleaned) return { ok: false, error: '' };

  const negative = cleaned.startsWith('-');
  const digits = negative || cleaned.startsWith('+') ? cleaned.slice(1) : cleaned;
  if (!digits) return { ok: false, error: 'Введите цифры числа.' };

  const validators = {
    2: /^[01]+$/,
    3: /^[0-2]+$/,
    8: /^[0-7]+$/,
    10: /^[0-9]+$/,
    16: /^[0-9a-fA-F]+$/
  };

  if (!validators[base].test(digits)) {
    return { ok: false, error: `Недопустимые символы для системы с основанием ${base}.` };
  }

  let value = 0n;
  const bigBase = BigInt(base);
  for (const ch of digits.toUpperCase()) {
    const digit = parseInt(ch, 16);
    value = value * bigBase + BigInt(digit);
  }
  return { ok: true, value: negative ? -value : value };
}

function formatBigInt(value, base) {
  const negative = value < 0n;
  const abs = negative ? -value : value;
  const formatted = abs.toString(base).toUpperCase();
  return negative ? `-${formatted}` : formatted;
}

function formatNumber(val, decimals = 4) {
  if (!Number.isFinite(val)) return '—';
  if (Math.abs(val) >= 1e12 || (val !== 0 && Math.abs(val) < 1e-4)) {
    return val.toExponential(4);
  }
  return Number(val.toFixed(decimals)).toLocaleString('ru-RU', { maximumFractionDigits: decimals });
}

function formatDuration(totalSeconds) {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '—';
  if (totalSeconds < 1) {
    return `${(totalSeconds * 1000).toFixed(1)} мс (${totalSeconds.toFixed(4)} с)`;
  }
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts = [];
  if (hours > 0) parts.push(`${hours} ч`);
  if (minutes > 0 || hours > 0) parts.push(`${minutes} мин`);
  parts.push(`${seconds.toFixed(2)} сек`);
  return `${parts.join(' ')} (всего ${totalSeconds.toFixed(2)} с)`;
}

function formatBitsSummary(totalBits) {
  if (!Number.isFinite(totalBits) || totalBits < 0) return '—';
  const bytes = totalBits / 8;
  const kb = bytes / 1024;
  const mb = kb / 1024;
  if (mb >= 1) {
    return `${formatNumber(totalBits, 0)} бит = ${formatNumber(bytes, 2)} Б = ${formatNumber(kb, 2)} КБ = ${formatNumber(mb, 3)} МБ`;
  }
  if (kb >= 1) {
    return `${formatNumber(totalBits, 0)} бит = ${formatNumber(bytes, 2)} Б = ${formatNumber(kb, 3)} КБ`;
  }
  return `${formatNumber(totalBits, 0)} бит = ${formatNumber(bytes, 2)} Б`;
}

function escapeCsvCell(val) {
  const str = String(val ?? '');
  if (/[;"\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function initCalc() {
  const gradesInput = document.getElementById('grades-input');
  const gradesClear = document.getElementById('grades-clear');
  const metricAvg = document.getElementById('metric-avg');
  const metricCount = document.getElementById('metric-count');
  const metricQuality = document.getElementById('metric-quality');
  const metricSuccess = document.getElementById('metric-success');
  const distContainer = document.getElementById('grades-distribution');
  const whatifGrade = document.getElementById('whatif-grade');
  const whatifCount = document.getElementById('whatif-count');
  const whatifResult = document.getElementById('whatif-result');
  const whatifTableWrap = document.getElementById('whatif-table-wrap');

  const radixInput = document.getElementById('radix-input');
  const radixBase = document.getElementById('radix-base');
  const radixError = document.getElementById('radix-error');
  const outDec = document.getElementById('out-dec');
  const outBin = document.getElementById('out-bin');
  const outOct = document.getElementById('out-oct');
  const outHex = document.getElementById('out-hex');
  const outBinStats = document.getElementById('out-bin-stats');

  const fileSizeInput = document.getElementById('file-size-input');
  const fileSizeUnit = document.getElementById('file-size-unit');
  const fileSizeStandard = document.getElementById('file-size-standard');
  const sizeBitsEl = document.getElementById('size-bits');
  const sizeBytesEl = document.getElementById('size-bytes');
  const sizeKbEl = document.getElementById('size-kb');
  const sizeMbEl = document.getElementById('size-mb');
  const netSpeedInput = document.getElementById('net-speed-input');
  const netSpeedUnit = document.getElementById('net-speed-unit');
  const transferTimeEl = document.getElementById('transfer-time');

  const textCharsInput = document.getElementById('text-chars-input');
  const alphabetPowerInput = document.getElementById('alphabet-power-input');
  const textInfoResult = document.getElementById('text-info-result');

  const imgWidthInput = document.getElementById('img-width-input');
  const imgHeightInput = document.getElementById('img-height-input');
  const imgColorsInput = document.getElementById('img-colors-input');
  const imgInfoResult = document.getElementById('img-info-result');

  const audioChannelsInput = document.getElementById('audio-channels-input');
  const audioRateInput = document.getElementById('audio-rate-input');
  const audioDepthInput = document.getElementById('audio-depth-input');
  const audioSecInput = document.getElementById('audio-sec-input');
  const audioInfoResult = document.getElementById('audio-info-result');

  const btnExportCsv = document.getElementById('calc-export-csv');

  let saveTimer = null;
  let lastSnapshot = {
    grades: [],
    stats: null,
    whatIf: null,
    radix: null,
    file: null,
    coding: null
  };

  const saved = await loadData(CALC_FILE, null);
  if (saved && typeof saved === 'object') {
    if (typeof saved.gradesText === 'string') gradesInput.value = saved.gradesText;
    if (typeof saved.radixInput === 'string') radixInput.value = saved.radixInput;
    if (saved.radixBase) radixBase.value = String(saved.radixBase);
    if (saved.fileSize !== undefined) fileSizeInput.value = String(saved.fileSize);
    if (saved.fileUnit) fileSizeUnit.value = saved.fileUnit;
    if (saved.fileStandard) fileSizeStandard.value = String(saved.fileStandard);
    if (saved.netSpeed !== undefined) netSpeedInput.value = String(saved.netSpeed);
    if (saved.netSpeedUnit) netSpeedUnit.value = saved.netSpeedUnit;
    if (saved.textChars !== undefined) textCharsInput.value = String(saved.textChars);
    if (saved.alphabetPower !== undefined) alphabetPowerInput.value = String(saved.alphabetPower);
    if (saved.imgWidth !== undefined) imgWidthInput.value = String(saved.imgWidth);
    if (saved.imgHeight !== undefined) imgHeightInput.value = String(saved.imgHeight);
    if (saved.imgColors !== undefined) imgColorsInput.value = String(saved.imgColors);
    if (saved.audioChannels !== undefined) audioChannelsInput.value = String(saved.audioChannels);
    if (saved.audioRate !== undefined) audioRateInput.value = String(saved.audioRate);
    if (saved.audioDepth !== undefined) audioDepthInput.value = String(saved.audioDepth);
    if (saved.audioSec !== undefined) audioSecInput.value = String(saved.audioSec);
  }

  function scheduleSave() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveData(CALC_FILE, {
        gradesText: gradesInput.value,
        radixInput: radixInput.value,
        radixBase: radixBase.value,
        fileSize: fileSizeInput.value,
        fileUnit: fileSizeUnit.value,
        fileStandard: fileSizeStandard.value,
        netSpeed: netSpeedInput.value,
        netSpeedUnit: netSpeedUnit.value,
        textChars: textCharsInput.value,
        alphabetPower: alphabetPowerInput.value,
        imgWidth: imgWidthInput.value,
        imgHeight: imgHeightInput.value,
        imgColors: imgColorsInput.value,
        audioChannels: audioChannelsInput.value,
        audioRate: audioRateInput.value,
        audioDepth: audioDepthInput.value,
        audioSec: audioSecInput.value
      });
    }, 500);
  }

  function updateGrades() {
    const grades = parseGrades(gradesInput.value);
    const stats = calcGradeStats(grades);
    lastSnapshot.grades = grades;
    lastSnapshot.stats = stats;

    metricCount.textContent = String(stats.count);
    metricAvg.textContent = stats.avg === null ? '—' : stats.avg.toFixed(2);
    metricQuality.textContent = `${stats.quality.toFixed(1)}%`;
    metricSuccess.textContent = `${stats.success.toFixed(1)}%`;

    distContainer.innerHTML = [5, 4, 3, 2, 1]
      .filter((g) => g >= 2 || stats.dist[g] > 0)
      .map((g) => `<span class="dist-pill">Оценка <strong>${g}</strong>: ${stats.dist[g]}</span>`)
      .join('');

    const addGrade = Number(whatifGrade.value);
    const addCount = Math.min(Math.max(parseInt(whatifCount.value, 10) || 1, 1), 20);
    const projectedGrades = [...grades, ...Array(addCount).fill(addGrade)];
    const proj = calcGradeStats(projectedGrades);

    const delta = stats.avg === null ? 0 : proj.avg - stats.avg;
    const deltaSign = delta > 0 ? '+' : '';
    const deltaClass = delta > 0 ? 'delta-up' : delta < 0 ? 'delta-down' : '';

    lastSnapshot.whatIf = {
      grade: addGrade,
      count: addCount,
      avg: proj.avg,
      delta,
      quality: proj.quality,
      success: proj.success
    };

    whatifResult.innerHTML = `
      Если добавить <strong>${addCount} × «${addGrade}»</strong>:
      средний балл станет <strong>${proj.avg.toFixed(2)}</strong>
      ${stats.avg !== null ? `(<span class="${deltaClass}">${deltaSign}${delta.toFixed(2)}</span>)` : ''},
      качество — <strong>${proj.quality.toFixed(1)}%</strong>,
      успеваемость — <strong>${proj.success.toFixed(1)}%</strong>.
    `;

    const rows = [5, 4, 3, 2].map((g) => {
      const p = calcGradeStats([...grades, g]);
      const d = stats.avg === null ? 0 : p.avg - stats.avg;
      const cls = d > 0 ? 'delta-up' : d < 0 ? 'delta-down' : '';
      return `
        <tr>
          <td>+1 оценка «${g}»</td>
          <td><strong>${p.avg.toFixed(2)}</strong></td>
          <td class="${cls}">${stats.avg === null ? '—' : `${d > 0 ? '+' : ''}${d.toFixed(2)}`}</td>
          <td>${p.quality.toFixed(1)}%</td>
          <td>${p.success.toFixed(1)}%</td>
        </tr>
      `;
    });

    whatifTableWrap.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Сценарий</th>
            <th>Новый средний</th>
            <th>Изменение</th>
            <th>Качество</th>
            <th>Успеваемость</th>
          </tr>
        </thead>
        <tbody>${rows.join('')}</tbody>
      </table>
    `;
  }

  function updateRadix() {
    const base = Number(radixBase.value);
    const parsed = parseBigIntByBase(radixInput.value, base);

    if (!parsed.ok) {
      outDec.textContent = '—';
      outBin.textContent = '—';
      outOct.textContent = '—';
      outHex.textContent = '—';
      outBinStats.textContent = '—';
      radixError.hidden = !parsed.error;
      radixError.textContent = parsed.error;
      lastSnapshot.radix = null;
      return;
    }

    radixError.hidden = true;
    const dec = formatBigInt(parsed.value, 10);
    const bin = formatBigInt(parsed.value, 2);
    const oct = formatBigInt(parsed.value, 8);
    const hex = formatBigInt(parsed.value, 16);

    const binDigits = bin.replace('-', '');
    const onesCount = (binDigits.match(/1/g) || []).length;
    const zerosCount = (binDigits.match(/0/g) || []).length;
    const binStatsText = `разрядов: ${binDigits.length} (единиц: ${onesCount}, нулей: ${zerosCount})`;

    outDec.textContent = dec;
    outBin.textContent = bin;
    outOct.textContent = oct;
    outHex.textContent = hex;
    outBinStats.textContent = binStatsText;

    lastSnapshot.radix = { input: radixInput.value.trim(), base, dec, bin, oct, hex, binStatsText };
  }

  function updateFileSize() {
    const rawSize = parseFloat(fileSizeInput.value);
    const unit = fileSizeUnit.value;
    const k = Number(fileSizeStandard.value);

    if (!Number.isFinite(rawSize) || rawSize < 0) {
      sizeBitsEl.textContent = '—';
      sizeBytesEl.textContent = '—';
      sizeKbEl.textContent = '—';
      sizeMbEl.textContent = '—';
      transferTimeEl.textContent = '—';
      lastSnapshot.file = null;
      return;
    }

    let bytes = 0;
    if (unit === 'bit') bytes = rawSize / 8;
    else if (unit === 'byte') bytes = rawSize;
    else if (unit === 'kb') bytes = rawSize * k;
    else if (unit === 'mb') bytes = rawSize * k * k;
    else if (unit === 'gb') bytes = rawSize * k * k * k;

    const bits = bytes * 8;
    const kb = bytes / k;
    const mb = bytes / (k * k);

    sizeBitsEl.textContent = formatNumber(bits, 2);
    sizeBytesEl.textContent = formatNumber(bytes, 2);
    sizeKbEl.textContent = formatNumber(kb, 4);
    sizeMbEl.textContent = formatNumber(mb, 6);

    const speedVal = parseFloat(netSpeedInput.value);
    const speedUnit = netSpeedUnit.value;
    let bitsPerSec = 0;

    if (Number.isFinite(speedVal) && speedVal > 0) {
      if (speedUnit === 'bps') bitsPerSec = speedVal;
      else if (speedUnit === 'kbps') bitsPerSec = speedVal * k;
      else if (speedUnit === 'mbps') bitsPerSec = speedVal * k * k;
      else if (speedUnit === 'kBps') bitsPerSec = speedVal * 8 * k;
      else if (speedUnit === 'mBps') bitsPerSec = speedVal * 8 * k * k;
    }

    const seconds = bitsPerSec > 0 ? bits / bitsPerSec : NaN;
    const timeFormatted = Number.isFinite(seconds) ? formatDuration(seconds) : 'Укажите скорость > 0';
    transferTimeEl.textContent = timeFormatted;

    lastSnapshot.file = {
      input: `${rawSize} ${unit}`,
      standard: k,
      bits,
      bytes,
      kb,
      mb,
      speed: `${speedVal || 0} ${speedUnit}`,
      time: timeFormatted
    };
  }

  function updateCodingInfo() {
    const kChars = parseFloat(textCharsInput.value);
    const nAlpha = parseFloat(alphabetPowerInput.value);
    let textSummary = '—';
    if (Number.isFinite(kChars) && kChars >= 0 && Number.isFinite(nAlpha) && nAlpha >= 1) {
      const bitDepth = nAlpha === 1 ? 1 : Math.ceil(Math.log2(nAlpha));
      const totalBits = kChars * bitDepth;
      textSummary = `i = ${bitDepth} бит/симв. → ${formatBitsSummary(totalBits)}`;
    }
    textInfoResult.textContent = textSummary;

    const w = parseFloat(imgWidthInput.value);
    const h = parseFloat(imgHeightInput.value);
    const colors = parseFloat(imgColorsInput.value);
    let imgSummary = '—';
    if (Number.isFinite(w) && w > 0 && Number.isFinite(h) && h > 0 && Number.isFinite(colors) && colors >= 2) {
      const bitDepth = Math.ceil(Math.log2(colors));
      const totalBits = w * h * bitDepth;
      imgSummary = `i = ${bitDepth} бит/пикс. (${w * h} пикс.) → ${formatBitsSummary(totalBits)}`;
    }
    imgInfoResult.textContent = imgSummary;

    const ch = parseFloat(audioChannelsInput.value);
    const rateKhz = parseFloat(audioRateInput.value);
    const depth = parseFloat(audioDepthInput.value);
    const sec = parseFloat(audioSecInput.value);
    let audioSummary = '—';
    if (
      Number.isFinite(ch) && ch > 0 &&
      Number.isFinite(rateKhz) && rateKhz > 0 &&
      Number.isFinite(depth) && depth > 0 &&
      Number.isFinite(sec) && sec >= 0
    ) {
      const totalBits = ch * (rateKhz * 1000) * depth * sec;
      audioSummary = formatBitsSummary(totalBits);
    }
    audioInfoResult.textContent = audioSummary;

    lastSnapshot.coding = { textSummary, imgSummary, audioSummary };
  }

  gradesInput.addEventListener('input', () => {
    updateGrades();
    scheduleSave();
  });

  document.querySelectorAll('[data-add-grade]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const current = gradesInput.value.trim();
      gradesInput.value = current ? `${current} ${btn.dataset.addGrade}` : btn.dataset.addGrade;
      updateGrades();
      scheduleSave();
    });
  });

  gradesClear.addEventListener('click', () => {
    gradesInput.value = '';
    updateGrades();
    scheduleSave();
  });

  whatifGrade.addEventListener('change', updateGrades);
  whatifCount.addEventListener('input', updateGrades);

  radixInput.addEventListener('input', () => {
    updateRadix();
    scheduleSave();
  });
  radixBase.addEventListener('change', () => {
    updateRadix();
    scheduleSave();
  });

  document.querySelectorAll('[data-copy-target]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const target = document.getElementById(btn.dataset.copyTarget);
      if (!target || target.textContent === '—') return;
      try {
        await navigator.clipboard.writeText(target.textContent);
        const orig = btn.textContent;
        btn.textContent = 'Скопировано';
        setTimeout(() => {
          btn.textContent = orig;
        }, 1100);
      } catch {
        return;
      }
    });
  });

  [fileSizeInput, fileSizeUnit, fileSizeStandard, netSpeedInput, netSpeedUnit].forEach((el) => {
    el.addEventListener('input', () => {
      updateFileSize();
      scheduleSave();
    });
    el.addEventListener('change', () => {
      updateFileSize();
      scheduleSave();
    });
  });

  [
    textCharsInput,
    alphabetPowerInput,
    imgWidthInput,
    imgHeightInput,
    imgColorsInput,
    audioChannelsInput,
    audioRateInput,
    audioDepthInput,
    audioSecInput
  ].forEach((el) => {
    el.addEventListener('input', () => {
      updateCodingInfo();
      scheduleSave();
    });
    el.addEventListener('change', () => {
      updateCodingInfo();
      scheduleSave();
    });
  });

  btnExportCsv.addEventListener('click', async () => {
    const rows = [
      ['Раздел', 'Показатель', 'Значение'],
      ['Оценки', 'Список оценок', lastSnapshot.grades.join(' ') || 'Нет'],
      ['Оценки', 'Количество', lastSnapshot.stats?.count ?? 0],
      ['Оценки', 'Средний балл', lastSnapshot.stats?.avg !== null ? lastSnapshot.stats.avg.toFixed(2) : '—'],
      ['Оценки', 'Качество знаний (%)', `${(lastSnapshot.stats?.quality ?? 0).toFixed(1)}%`],
      ['Оценки', 'Успеваемость (%)', `${(lastSnapshot.stats?.success ?? 0).toFixed(1)}%`]
    ];

    if (lastSnapshot.whatIf) {
      rows.push([
        'Прогноз оценок',
        `Если добавить ${lastSnapshot.whatIf.count} x ${lastSnapshot.whatIf.grade}`,
        `Средний: ${lastSnapshot.whatIf.avg.toFixed(2)}; Качество: ${lastSnapshot.whatIf.quality.toFixed(1)}%; Успеваемость: ${lastSnapshot.whatIf.success.toFixed(1)}%`
      ]);
    }

    if (lastSnapshot.radix) {
      rows.push(
        ['Системы счисления', 'Исходное число', `${lastSnapshot.radix.input} (осн. ${lastSnapshot.radix.base})`],
        ['Системы счисления', 'Двоичная (2)', lastSnapshot.radix.bin],
        ['Системы счисления', 'Восьмеричная (8)', lastSnapshot.radix.oct],
        ['Системы счисления', 'Десятичная (10)', lastSnapshot.radix.dec],
        ['Системы счисления', 'Шестнадцатеричная (16)', lastSnapshot.radix.hex],
        ['Системы счисления', 'Статистика двоичной записи', lastSnapshot.radix.binStatsText]
      );
    }

    if (lastSnapshot.file) {
      rows.push(
        ['Объём файла', 'Исходный объём', `${lastSnapshot.file.input} (база ${lastSnapshot.file.standard})`],
        ['Объём файла', 'Биты', lastSnapshot.file.bits],
        ['Объём файла', 'Байты', lastSnapshot.file.bytes],
        ['Объём файла', 'КБ', lastSnapshot.file.kb],
        ['Объём файла', 'МБ', lastSnapshot.file.mb],
        ['Передача файла', 'Скорость канала', lastSnapshot.file.speed],
        ['Передача файла', 'Время передачи', lastSnapshot.file.time]
      );
    }

    if (lastSnapshot.coding) {
      rows.push(
        ['Кодирование информации', 'Текст (I = K * i)', lastSnapshot.coding.textSummary],
        ['Кодирование информации', 'Изображение (I = W * H * i)', lastSnapshot.coding.imgSummary],
        ['Кодирование информации', 'Звук (I = k * f * i * t)', lastSnapshot.coding.audioSummary]
      );
    }

    const csv = rows.map((r) => r.map(escapeCsvCell).join(';')).join('\r\n');
    const stamp = new Date().toISOString().slice(0, 10);
    const savedPath = await saveCsvDialog(csv, `raschet-informatika-${stamp}.csv`);
    if (savedPath) {
      await showInfo(`Результаты экспортированы в CSV:\n${savedPath}`, 'Экспорт CSV');
    }
  });

  updateGrades();
  updateRadix();
  updateFileSize();
  updateCodingInfo();
}
