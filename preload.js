const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('teacherAPI', {
  readStorage: (filename) => ipcRenderer.invoke('storage:read', filename),
  writeStorage: (filename, payload) => ipcRenderer.invoke('storage:write', filename, payload),
  savePng: (dataUrl, defaultName) => ipcRenderer.invoke('file:savePng', dataUrl, defaultName),
  saveCsv: (csvContent, defaultName) => ipcRenderer.invoke('file:saveCsv', csvContent, defaultName),
  saveJson: (data, defaultName) => ipcRenderer.invoke('file:saveJson', data, defaultName),
  openJson: () => ipcRenderer.invoke('file:openJson'),
  showError: (title, message) => ipcRenderer.invoke('dialog:showError', title, message),
  showInfo: (title, message) => ipcRenderer.invoke('dialog:showInfo', title, message),
  confirm: (title, message) => ipcRenderer.invoke('dialog:confirm', title, message),
  getUserDataPath: () => ipcRenderer.invoke('app:getUserDataPath')
});
