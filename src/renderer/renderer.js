// State management
let settings = {};
let isWatching = false;
let messageCount = 0;
let translations = {};
let currentLocale = 'en';

// Language codes and flag SVG paths
const languages = {
  'en': { code: 'EN', name: 'English', flag: 'assets/flags/gb.svg' },
  'ru': { code: 'RU', name: 'Russian', flag: 'assets/flags/ru.svg' },
  'fr': { code: 'FR', name: 'French', flag: 'assets/flags/fr.svg' },
  'de': { code: 'DE', name: 'German', flag: 'assets/flags/de.svg' }
};

// Available languages in order for cycling
const availableLanguages = ['en', 'ru', 'fr', 'de'];

// DOM Elements
const elements = {
  // Status
  statusBar: document.getElementById('statusBar'),
  statusText: document.getElementById('statusText'),
  startBtn: document.getElementById('startBtn'),
  stopBtn: document.getElementById('stopBtn'),

  // Chat
  chatContainer: document.getElementById('chatContainer'),

  // Filters
  filterGeneral: document.getElementById('filterGeneral'),
  filterSearch: document.getElementById('filterSearch'),
  filterBattle: document.getElementById('filterBattle'),
  filterClan: document.getElementById('filterClan'),
  filterParty: document.getElementById('filterParty'),
  filterPrivate: document.getElementById('filterPrivate'),

  // Window controls
  languageBtn: document.getElementById('languageBtn'),
  minimizeBtn: document.getElementById('minimizeBtn'),
  closeBtn: document.getElementById('closeBtn'),

  // Settings
  settingsBtn: document.getElementById('settingsBtn'),
  settingsModal: document.getElementById('settingsModal'),
  closeSettingsBtn: document.getElementById('closeSettingsBtn'),
  saveSettingsBtn: document.getElementById('saveSettingsBtn'),
  languageSelect: document.getElementById('languageSelect'),
  languageDropdown: document.getElementById('languageDropdown'),
  opacitySlider: document.getElementById('opacitySlider'),
  opacityValue: document.getElementById('opacityValue'),
  fontSizeSelect: document.getElementById('fontSizeSelect'),
  themeSelect: document.getElementById('themeSelect'),
  alwaysOnTopCheck: document.getElementById('alwaysOnTopCheck'),
  autoScrollCheck: document.getElementById('autoScrollCheck'),
  showTimestampsCheck: document.getElementById('showTimestampsCheck'),
  showOriginalCheck: document.getElementById('showOriginalCheck'),
  saveHistoryCheck: document.getElementById('saveHistoryCheck'),
  maxHistoryInput: document.getElementById('maxHistoryInput'),
  selectPathBtn: document.getElementById('selectPathBtn'),
  currentPath: document.getElementById('currentPath'),

  // History
  historyBtn: document.getElementById('historyBtn'),
  historyModal: document.getElementById('historyModal'),
  closeHistoryBtn: document.getElementById('closeHistoryBtn'),
  historyContainer: document.getElementById('historyContainer'),
  exportHistoryBtn: document.getElementById('exportHistoryBtn'),
  clearHistoryBtn: document.getElementById('clearHistoryBtn'),
  historySearchInput: document.getElementById('historySearchInput'),

  // Search
  searchBar: document.getElementById('searchBar'),
  searchInput: document.getElementById('searchInput'),
  searchBtn: document.getElementById('searchBtn'),
  clearSearchBtn: document.getElementById('clearSearchBtn')
};

// Initialize
async function initialize() {
  await loadTranslations();
  await loadSettings();
  setupEventListeners();
  applySettings();
  updateUI();
}

// Load translations
async function loadTranslations() {
  currentLocale = await window.api.i18nGetLocale();
  translations = await window.api.i18nGetTranslations();
  console.log(`[Renderer] Loaded locale: ${currentLocale}`);
}

// Helper function to get translation
function t(key) {
  const keys = key.split('.');
  let value = translations;

  for (const k of keys) {
    value = value?.[k];
    if (value === undefined) {
      console.warn(`Translation missing: ${key}`);
      return key;
    }
  }

  return value;
}

// Update UI with current translations
function updateUI() {
  // Update language button flag image
  if (elements.languageBtn) {
    const lang = languages[currentLocale];
    const flagImg = document.getElementById('currentFlag');
    if (flagImg) {
      flagImg.src = lang.flag;
      flagImg.alt = lang.code;
    }
    elements.languageBtn.title = `Language: ${lang.name}`;
  }

  // Update all elements with data-i18n attribute
  document.querySelectorAll('[data-i18n]').forEach(element => {
    const key = element.getAttribute('data-i18n');
    element.textContent = t(key);
  });

  // Update title attributes
  document.querySelectorAll('[data-i18n-title]').forEach(element => {
    const key = element.getAttribute('data-i18n-title');
    element.title = t(key);
  });

  // Update placeholders
  document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
    const key = element.getAttribute('data-i18n-placeholder');
    element.placeholder = t(key);
  });
}

// Load settings from main process
async function loadSettings() {
  settings = await window.api.getSettings();

  // Update UI with settings
  elements.languageSelect.value = settings.language;
  elements.opacitySlider.value = settings.opacity * 100;
  elements.opacityValue.textContent = `${Math.round(settings.opacity * 100)}%`;
  elements.fontSizeSelect.value = settings.fontSize;
  elements.themeSelect.value = settings.theme;
  elements.alwaysOnTopCheck.checked = settings.alwaysOnTop;
  elements.autoScrollCheck.checked = settings.autoScroll;
  elements.showTimestampsCheck.checked = settings.showTimestamps;
  elements.showOriginalCheck.checked = settings.showOriginal;
  elements.saveHistoryCheck.checked = settings.saveHistory;
  elements.maxHistoryInput.value = settings.maxHistoryLines;

  // Update filters
  elements.filterGeneral.checked = settings.filters.general;
  elements.filterSearch.checked = settings.filters.search;
  elements.filterBattle.checked = settings.filters.battle;
  elements.filterClan.checked = settings.filters.clan;
  elements.filterParty.checked = settings.filters.party;
  elements.filterPrivate.checked = settings.filters.private;

  // Update path display
  if (settings.logPath) {
    elements.currentPath.textContent = `Path: ${settings.logPath}`;
  }
}

// Apply settings to UI
function applySettings() {
  document.body.setAttribute('data-theme', settings.theme);
  document.body.className = `font-${settings.fontSize}`;
}

// Setup event listeners
function setupEventListeners() {
  // Window controls
  elements.minimizeBtn.addEventListener('click', () => window.api.minimizeWindow());
  elements.closeBtn.addEventListener('click', () => window.api.closeWindow());

  // Start/Stop
  elements.startBtn.addEventListener('click', handleStart);
  elements.stopBtn.addEventListener('click', handleStop);

  // Settings
  elements.settingsBtn.addEventListener('click', () => showModal('settings'));
  elements.closeSettingsBtn.addEventListener('click', () => hideModal('settings'));
  elements.saveSettingsBtn.addEventListener('click', handleSaveSettings);
  elements.opacitySlider.addEventListener('input', (e) => {
    elements.opacityValue.textContent = `${e.target.value}%`;
  });
  elements.selectPathBtn.addEventListener('click', handleSelectPath);

  // Language dropdown
  elements.languageBtn.addEventListener('click', toggleLanguageDropdown);

  // Language options
  document.querySelectorAll('.language-option').forEach(option => {
    option.addEventListener('click', async (e) => {
      const lang = e.currentTarget.getAttribute('data-lang');
      await changeLanguage(lang);
      hideLanguageDropdown();
    });
  });

  // Close dropdown when clicking outside
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.language-selector')) {
      hideLanguageDropdown();
    }
  });

  // History
  elements.historyBtn.addEventListener('click', handleShowHistory);
  elements.closeHistoryBtn.addEventListener('click', () => hideModal('history'));
  elements.exportHistoryBtn.addEventListener('click', handleExportHistory);
  elements.clearHistoryBtn.addEventListener('click', handleClearHistory);
  elements.historySearchInput.addEventListener('input', handleHistorySearch);

  // Filters
  elements.filterGeneral.addEventListener('change', handleFilterChange);
  elements.filterSearch.addEventListener('change', handleFilterChange);
  elements.filterBattle.addEventListener('change', handleFilterChange);
  elements.filterClan.addEventListener('change', handleFilterChange);
  elements.filterParty.addEventListener('change', handleFilterChange);
  elements.filterPrivate.addEventListener('change', handleFilterChange);

  // Listen to messages from main process
  window.api.onChatMessage(handleChatMessage);
  window.api.onStatus(handleStatus);
  window.api.onError(handleError);
}

// Handle start watching
async function handleStart() {
  elements.startBtn.disabled = true;
  elements.startBtn.textContent = t('buttons.starting');

  const result = await window.api.startWatching();

  if (result.success) {
    isWatching = true;
    elements.startBtn.style.display = 'none';
    elements.stopBtn.style.display = 'inline-block';
    elements.stopBtn.disabled = false;
    elements.stopBtn.textContent = t('buttons.stop');

    // Clear welcome message
    const welcomeMsg = elements.chatContainer.querySelector('.welcome-message');
    if (welcomeMsg) {
      welcomeMsg.remove();
    }
  } else {
    elements.startBtn.disabled = false;
    elements.startBtn.textContent = t('buttons.start');
    showError(`${t('messages.failedToStart')}: ${result.error}`);
  }
}

// Handle stop watching
function handleStop() {
  elements.stopBtn.disabled = true;
  elements.stopBtn.textContent = t('buttons.stopping');

  window.api.stopWatching();

  isWatching = false;
  elements.stopBtn.style.display = 'none';
  elements.startBtn.style.display = 'inline-block';
  elements.startBtn.disabled = false;
  elements.startBtn.textContent = t('buttons.start');
}

// Handle incoming chat message
function handleChatMessage(message) {
  console.log('[Renderer] Received message:', message);
  messageCount++;

  const messageElement = createMessageElement(message);
  elements.chatContainer.appendChild(messageElement);

  // Auto-scroll if enabled
  if (settings.autoScroll) {
    elements.chatContainer.scrollTop = elements.chatContainer.scrollHeight;
  }

  // Limit messages in DOM to prevent memory issues
  const messages = elements.chatContainer.querySelectorAll('.chat-message');
  if (messages.length > 100) {
    messages[0].remove();
  }
}

// Create message element
function createMessageElement(message) {
  const div = document.createElement('div');
  div.className = `chat-message ${message.type.toLowerCase()}`;

  const header = document.createElement('div');
  header.className = 'message-header';

  if (settings.showTimestamps) {
    const time = document.createElement('span');
    time.className = 'message-time';
    time.textContent = message.time;
    header.appendChild(time);
  }

  const type = document.createElement('span');
  type.className = `message-type ${message.type.toLowerCase()}`;
  type.textContent = message.type;
  header.appendChild(type);

  const player = document.createElement('span');
  player.className = 'message-player';
  player.textContent = message.playerName;
  header.appendChild(player);

  div.appendChild(header);

  const text = document.createElement('div');
  text.className = 'message-text';
  text.textContent = message.translatedText;
  div.appendChild(text);

  // Show original if different from translation AND if setting is enabled
  if (settings.showOriginal && message.text !== message.translatedText) {
    const original = document.createElement('div');
    original.className = 'message-original';
    original.textContent = `${t('messages.original')} ${message.text}`;
    div.appendChild(original);
  }

  return div;
}

// Handle status updates
function handleStatus(status) {
  // Translate status message if it's a known key
  const statusKey = status.message.toLowerCase().replace(/[^a-z]/g, '');
  let translatedMessage = status.message;

  // Try to find translation for common status messages
  const statusMap = {
    'watchingfornewmessages': 'status.watching',
    'stoppedwatching': 'status.stopped',
    'ready': 'status.ready',
    'starting': 'status.starting',
    'searchingforcrossoutlogs': 'status.searching'
  };

  if (statusMap[statusKey]) {
    translatedMessage = t(statusMap[statusKey]);
  }

  elements.statusText.textContent = translatedMessage;

  const icon = elements.statusBar.querySelector('.status-icon');
  icon.className = 'status-icon';

  if (status.type === 'error') {
    icon.classList.add('error');
  } else if (status.type === 'warning') {
    icon.classList.add('warning');
  }
}

// Handle errors
function handleError(error) {
  showError(`${error.message}: ${error.details}`);
}

// Show error message
function showError(message) {
  const errorDiv = document.createElement('div');
  errorDiv.className = 'error-message';
  errorDiv.textContent = message;
  elements.chatContainer.appendChild(errorDiv);

  if (settings.autoScroll) {
    elements.chatContainer.scrollTop = elements.chatContainer.scrollHeight;
  }

  setTimeout(() => errorDiv.remove(), 5000);
}

// Show success message
function showSuccess(message) {
  const successDiv = document.createElement('div');
  successDiv.className = 'success-message';
  successDiv.textContent = message;
  elements.chatContainer.appendChild(successDiv);

  if (settings.autoScroll) {
    elements.chatContainer.scrollTop = elements.chatContainer.scrollHeight;
  }

  setTimeout(() => successDiv.remove(), 3000);
}

// Toggle language dropdown
function toggleLanguageDropdown(e) {
  e.stopPropagation();
  const dropdown = elements.languageDropdown;
  dropdown.classList.toggle('hidden');
}

// Hide language dropdown
function hideLanguageDropdown() {
  elements.languageDropdown.classList.add('hidden');
}

// Change language
async function changeLanguage(newLocale) {
  console.log(`[Renderer] Changing language to: ${newLocale}`);

  const result = await window.api.i18nSetLocale(newLocale);

  if (result.success) {
    currentLocale = result.locale;
    translations = await window.api.i18nGetTranslations();
    updateUI();

    await window.api.updateSettings({ interfaceLanguage: newLocale });
  }
}

// Handle save settings
async function handleSaveSettings() {
  const newSettings = {
    language: elements.languageSelect.value,
    opacity: elements.opacitySlider.value / 100,
    fontSize: elements.fontSizeSelect.value,
    theme: elements.themeSelect.value,
    alwaysOnTop: elements.alwaysOnTopCheck.checked,
    autoScroll: elements.autoScrollCheck.checked,
    showTimestamps: elements.showTimestampsCheck.checked,
    showOriginal: elements.showOriginalCheck.checked,
    saveHistory: elements.saveHistoryCheck.checked,
    maxHistoryLines: parseInt(elements.maxHistoryInput.value),
    filters: {
      general: elements.filterGeneral.checked,
      search: elements.filterSearch.checked,
      battle: elements.filterBattle.checked,
      clan: elements.filterClan.checked,
      party: elements.filterParty.checked,
      private: elements.filterPrivate.checked
    }
  };

  settings = await window.api.updateSettings(newSettings);
  applySettings();
  hideModal('settings');
  showSuccess(t('messages.settingsSaved'));
}

// Handle select path
async function handleSelectPath() {
  const result = await window.api.selectLogPath();

  if (result.success) {
    elements.currentPath.textContent = `${t('settings.pathAuto').split(':')[0]}: ${result.path}`;
    showSuccess(t('messages.pathUpdated'));
  }
}

// Handle show history
async function handleShowHistory() {
  const history = await window.api.getHistory(100);

  elements.historyContainer.innerHTML = '';

  if (history.length === 0) {
    elements.historyContainer.innerHTML = `<p class="history-empty">${t('history.noHistory')}</p>`;
  } else {
    history.forEach(message => {
      const messageElement = createMessageElement(message);
      elements.historyContainer.appendChild(messageElement);
    });
  }

  showModal('history');
}

// Handle export history
async function handleExportHistory() {
  const result = await window.api.exportHistory();

  if (result.success) {
    showSuccess(t('messages.historyExported'));
  }
}

// Handle clear history
async function handleClearHistory() {
  if (confirm(t('messages.confirmClearHistory'))) {
    await window.api.clearHistory();
    elements.historyContainer.innerHTML = `<p class="history-empty">${t('history.noHistory')}</p>`;
    showSuccess(t('messages.historyCleared'));
  }
}

// Handle history search
async function handleHistorySearch(e) {
  const query = e.target.value.trim();

  if (query.length < 2) {
    handleShowHistory();
    return;
  }

  const results = await window.api.searchHistory(query);

  elements.historyContainer.innerHTML = '';

  if (results.length === 0) {
    elements.historyContainer.innerHTML = `<p class="history-empty">${t('history.noMatches')}</p>`;
  } else {
    results.forEach(message => {
      const messageElement = createMessageElement(message);
      elements.historyContainer.appendChild(messageElement);
    });
  }
}

// Handle filter change
function handleFilterChange() {
  const filters = {
    general: elements.filterGeneral.checked,
    search: elements.filterSearch.checked,
    battle: elements.filterBattle.checked,
    clan: elements.filterClan.checked,
    party: elements.filterParty.checked,
    private: elements.filterPrivate.checked
  };

  window.api.updateSettings({ filters });
}

// Show modal
function showModal(type) {
  if (type === 'settings') {
    elements.settingsModal.classList.remove('hidden');
  } else if (type === 'history') {
    elements.historyModal.classList.remove('hidden');
  }
}

// Hide modal
function hideModal(type) {
  if (type === 'settings') {
    elements.settingsModal.classList.add('hidden');
  } else if (type === 'history') {
    elements.historyModal.classList.add('hidden');
  }
}

// Close modals on background click
elements.settingsModal.addEventListener('click', (e) => {
  if (e.target === elements.settingsModal) {
    hideModal('settings');
  }
});

elements.historyModal.addEventListener('click', (e) => {
  if (e.target === elements.historyModal) {
    hideModal('history');
  }
});

// Handle external links
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('external-link')) {
    e.preventDefault();
    const url = e.target.getAttribute('data-url');
    if (url) {
      window.api.openExternal(url);
    }
  }
});

// Initialize when DOM is ready
initialize();