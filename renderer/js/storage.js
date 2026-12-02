function getApi() {
  if (!window.teacherAPI) {
    throw new Error('Мост IPC (window.teacherAPI) недоступен.');
  }
  return window.teacherAPI;
}

export async function showError(message, title = 'Ошибка — Учитель-Мастер Информатика') {
  try {
    await getApi().showError(title, message);
  } catch (err) {
    console.error(title, message, err);
  }
}

export async function showInfo(message, title = 'Учитель-Мастер Информатика') {
  try {
    await getApi().showInfo(title, message);
  } catch (err) {
    console.error(title, message, err);
  }
}

export async function confirmAction(message, title = 'Подтверждение') {
  try {
    return await getApi().confirm(title, message);
  } catch (err) {
    console.error(err);
    return false;
  }
}

export async function loadData(filename, fallbackValue) {
  try {
    const res = await getApi().readStorage(filename);
    if (!res.ok) {
      await showError(res.error);
      return fallbackValue;
    }
    return res.data !== null && res.data !== undefined ? res.data : fallbackValue;
  } catch (err) {
    await showError(`Ошибка загрузки данных (${filename}): ${err.message}`);
    return fallbackValue;
  }
}

export async function saveData(filename, payload) {
  try {
    const res = await getApi().writeStorage(filename, payload);
    if (!res.ok) {
      await showError(res.error);
      return false;
    }
    return true;
  } catch (err) {
    await showError(`Ошибка сохранения данных (${filename}): ${err.message}`);
    return false;
  }
}

export async function savePngDialog(dataUrl, defaultName) {
  const res = await getApi().savePng(dataUrl, defaultName);
  if (!res.ok) {
    await showError(res.error);
    return null;
  }
  return res.canceled ? null : res.filePath;
}

export async function saveCsvDialog(csvContent, defaultName) {
  const res = await getApi().saveCsv(csvContent, defaultName);
  if (!res.ok) {
    await showError(res.error);
    return null;
  }
  return res.canceled ? null : res.filePath;
}

export async function saveJsonDialog(data, defaultName) {
  const res = await getApi().saveJson(data, defaultName);
  if (!res.ok) {
    await showError(res.error);
    return null;
  }
  return res.canceled ? null : res.filePath;
}

export async function openJsonDialog() {
  const res = await getApi().openJson();
  if (!res.ok) {
    await showError(res.error);
    return null;
  }
  return res.canceled ? null : res.data;
}

export async function getUserDataPath() {
  try {
    return await getApi().getUserDataPath();
  } catch {
    return '';
  }
}
