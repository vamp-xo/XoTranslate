const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron');
const path = require('path');
const Store = require('electron-store');
const ChatWatcher = require('./chatWatcher');
const TranslationService = require('./translationService');
const i18n = require('./localization');

// Set App User Model ID for Windows taskbar
if (process.platform === 'win32') {
  app.setAppUserModelId('com.vamp.xotranslate');
}

// Initialize persistent storage
const store = new Store();

let mainWindow;
let chatWatcher;
let translationService;
let settings = {}; // Move to module scope so it can be updated

// Default settings
const defaultSettings = {
  language: 'en',
  interfaceLanguage: 'en',
  opacity: 0.85,
  alwaysOnTop: true,
  theme: 'dark',
  fontSize: 'medium',
  autoScroll: true,
  showTimestamps: true,
  showOriginal: true,
  filters: {
    general: true,
    search: true,
    battle: true,
    clan: true,
    party: true,
    private: true
  },
  soundNotifications: false,
  logPath: null,
  saveHistory: true,
  maxHistoryLines: 1000
};

function createWindow() {
  // Load settings from store
  settings = { ...defaultSettings, ...store.get('settings', {}) };

  // Load interface language
  i18n.setLocale(settings.interfaceLanguage || 'en');
  console.log(`[App] Interface language: ${i18n.getLocale()}`);

  mainWindow = new BrowserWindow({
    width: 600,
    height: 400,
    minWidth: 400,
    minHeight: 300,
    backgroundColor: '#1a1a1a',
    titleBarStyle: 'hidden',
    frame: false,
    opacity: settings.opacity,
    icon: path.join(__dirname, '../assets/icon.png'),
    fullScreenable: false,
    skipTaskbar: false,
    alwaysOnTop: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  // Set to screen-saver level to stay above most windows
  mainWindow.setAlwaysOnTop(true, 'screen-saver');
  mainWindow.loadFile(path.join(__dirname, 'renderer/index.html'));

  // Initialize services
  translationService = new TranslationService(settings.language);
  chatWatcher = new ChatWatcher(store);

  // Handle chat messages
  chatWatcher.on('message', async (message) => {
    try {
      console.log('[Main] Received message:', message);
      console.log('[Main] Current filters:', settings.filters);
      console.log('[Main] Message type:', message.type, '-> lowercase:', message.type.toLowerCase());
      console.log('[Main] Filter value for type:', settings.filters[message.type.toLowerCase()]);

      // Apply filters
      if (!settings.filters[message.type.toLowerCase()]) {
        console.log('[Main] ❌ Message filtered out by type:', message.type);
        return;
      }

      console.log('[Main] ✅ Message passed filter, translating...');
      // Translate message
      const translatedText = await translationService.translate(message.text);
      console.log('[Main] Translation complete:', translatedText);

      const processedMessage = {
        ...message,
        translatedText,
        timestamp: new Date().toISOString()
      };

      console.log('[Main] Sending message to renderer:', processedMessage);
      // Send to renderer
      mainWindow.webContents.send('chat-message', processedMessage);

      // Save to history if enabled
      if (settings.saveHistory) {
        saveToHistory(processedMessage);
      }
    } catch (error) {
      console.error('[Main] Error processing message:', error);
      mainWindow.webContents.send('error', {
        message: 'Translation error',
        details: error.message
      });
    }
  });

  chatWatcher.on('error', (error) => {
    mainWindow.webContents.send('error', {
      message: 'Chat watcher error',
      details: error.message
    });
  });

  chatWatcher.on('status', (status) => {
    mainWindow.webContents.send('status', status);
  });

  mainWindow.on('closed', () => {
    console.log('[App] Window closed');
    if (chatWatcher) {
      chatWatcher.removeAllListeners();
      chatWatcher.stop();
      chatWatcher = null;
    }
    mainWindow = null;
  });

  // Development tools
  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }
}

// IPC Handlers
ipcMain.handle('get-settings', () => {
  return { ...defaultSettings, ...store.get('settings', {}) };
});

ipcMain.handle('update-settings', (event, newSettings) => {
  const currentSettings = store.get('settings', {});
  const updatedSettings = { ...currentSettings, ...newSettings };
  store.set('settings', updatedSettings);

  // Update the module-scoped settings variable
  settings = { ...defaultSettings, ...updatedSettings };

  console.log('[Main] Settings updated, new filters:', settings.filters);

  // Apply settings immediately
  if (newSettings.opacity !== undefined) {
    mainWindow.setOpacity(newSettings.opacity);
  }
  if (newSettings.alwaysOnTop !== undefined) {
    mainWindow.setAlwaysOnTop(newSettings.alwaysOnTop, 'floating');
  }
  if (newSettings.language !== undefined) {
    translationService.setLanguage(newSettings.language);
  }

  return updatedSettings;
});

ipcMain.handle('start-watching', async () => {
  try {
    await chatWatcher.start();
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('stop-watching', () => {
  chatWatcher.stop();
  return { success: true };
});

ipcMain.handle('select-log-path', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    title: 'Select Crossout Logs Directory',
    message: 'Select the folder containing Crossout log files'
  });

  if (!result.canceled && result.filePaths.length > 0) {
    const selectedPath = result.filePaths[0];
    store.set('settings.logPath', selectedPath);
    return { success: true, path: selectedPath };
  }

  return { success: false };
});

ipcMain.handle('get-history', (event, limit = 100) => {
  const history = store.get('chatHistory', []);
  return history.slice(-limit);
});

ipcMain.handle('clear-history', () => {
  store.set('chatHistory', []);
  return { success: true };
});

ipcMain.handle('export-history', async () => {
  const history = store.get('chatHistory', []);

  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Export Chat History',
    defaultPath: `crossout-chat-${new Date().toISOString().split('T')[0]}.json`,
    filters: [
      { name: 'JSON', extensions: ['json'] },
      { name: 'Text', extensions: ['txt'] }
    ]
  });

  if (!result.canceled && result.filePath) {
    const fs = require('fs').promises;

    if (result.filePath.endsWith('.json')) {
      await fs.writeFile(result.filePath, JSON.stringify(history, null, 2));
    } else {
      // Format as text
      const text = history.map(msg =>
        `[${msg.time}] ${msg.type} ${msg.playerName}: ${msg.translatedText || msg.text}`
      ).join('\n');
      await fs.writeFile(result.filePath, text);
    }

    return { success: true, path: result.filePath };
  }

  return { success: false };
});

ipcMain.handle('search-history', (event, query) => {
  const history = store.get('chatHistory', []);
  const lowerQuery = query.toLowerCase();

  return history.filter(msg =>
    msg.text.toLowerCase().includes(lowerQuery) ||
    msg.translatedText?.toLowerCase().includes(lowerQuery) ||
    msg.playerName.toLowerCase().includes(lowerQuery)
  );
});

ipcMain.handle('open-external', (event, url) => {
  shell.openExternal(url);
});

ipcMain.handle('minimize-window', () => {
  mainWindow.minimize();
});

ipcMain.handle('close-window', () => {
  mainWindow.close();
});

// Localization handlers
ipcMain.handle('i18n-get-locale', () => {
  return i18n.getLocale();
});

ipcMain.handle('i18n-set-locale', (event, locale) => {
  const success = i18n.setLocale(locale);
  if (success) {
    const settings = store.get('settings', {});
    settings.interfaceLanguage = locale;
    store.set('settings', settings);
  }
  return { success, locale: i18n.getLocale() };
});

ipcMain.handle('i18n-get-translations', () => {
  return i18n.getAllTranslations();
});

ipcMain.handle('i18n-get-available-locales', () => {
  return i18n.getAvailableLocales();
});

function saveToHistory(message) {
  const history = store.get('chatHistory', []);
  const settings = store.get('settings', defaultSettings);

  history.push(message);

  // Limit history size
  if (history.length > settings.maxHistoryLines) {
    history.shift();
  }

  store.set('chatHistory', history);
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  console.log('[App] All windows closed');
  if (chatWatcher) {
    chatWatcher.removeAllListeners();
    chatWatcher.stop();
    chatWatcher = null;
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  console.log('[App] Before quit');
  if (chatWatcher) {
    chatWatcher.removeAllListeners();
    chatWatcher.stop();
    chatWatcher = null;
  }
});