const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('api', {
  // Settings
  getSettings: () => ipcRenderer.invoke('get-settings'),
  updateSettings: (settings) => ipcRenderer.invoke('update-settings', settings),

  // Chat watching
  startWatching: () => ipcRenderer.invoke('start-watching'),
  stopWatching: () => ipcRenderer.invoke('stop-watching'),
  selectLogPath: () => ipcRenderer.invoke('select-log-path'),

  // History
  getHistory: (limit) => ipcRenderer.invoke('get-history', limit),
  clearHistory: () => ipcRenderer.invoke('clear-history'),
  exportHistory: () => ipcRenderer.invoke('export-history'),
  searchHistory: (query) => ipcRenderer.invoke('search-history', query),

  // Window controls
  minimizeWindow: () => ipcRenderer.invoke('minimize-window'),
  closeWindow: () => ipcRenderer.invoke('close-window'),

  // External links
  openExternal: (url) => ipcRenderer.invoke('open-external', url),

  // Localization
  i18nGetLocale: () => ipcRenderer.invoke('i18n-get-locale'),
  i18nSetLocale: (locale) => ipcRenderer.invoke('i18n-set-locale', locale),
  i18nGetTranslations: () => ipcRenderer.invoke('i18n-get-translations'),
  i18nGetAvailableLocales: () => ipcRenderer.invoke('i18n-get-available-locales'),

  // Event listeners
  onChatMessage: (callback) => {
    ipcRenderer.on('chat-message', (event, message) => callback(message));
  },

  onStatus: (callback) => {
    ipcRenderer.on('status', (event, status) => callback(status));
  },

  onError: (callback) => {
    ipcRenderer.on('error', (event, error) => callback(error));
  },

  // Remove listeners
  removeAllListeners: (channel) => {
    ipcRenderer.removeAllListeners(channel);
  }
});