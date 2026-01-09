const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // App info
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  getApiUrl: () => ipcRenderer.invoke('get-api-url'),
  
  // Store operations
  getStoreValue: (key, defaultValue) => ipcRenderer.invoke('get-store-value', key, defaultValue),
  setStoreValue: (key, value) => ipcRenderer.invoke('set-store-value', key, value),
  
  // Exam mode
  enterExamMode: (config) => ipcRenderer.invoke('enter-exam-mode', config),
  exitExamMode: () => ipcRenderer.invoke('exit-exam-mode'),
  isExamMode: () => ipcRenderer.invoke('is-exam-mode'),
  
  // File system
  readFile: (filePath) => ipcRenderer.invoke('read-file', filePath),
  writeFile: (filePath, data) => ipcRenderer.invoke('write-file', filePath, data),
  readDir: (dirPath) => ipcRenderer.invoke('read-dir', dirPath),
  mkdir: (dirPath) => ipcRenderer.invoke('mkdir', dirPath),
  fileExists: (filePath) => ipcRenderer.invoke('file-exists', filePath),
  
  // Download manager
  downloadFile: (url, filePath) => ipcRenderer.invoke('download-file', url, filePath),
  
  // Update
  restartAndInstall: () => ipcRenderer.invoke('restart-and-install'),
  
  // Events
  onUpdateAvailable: (callback) => ipcRenderer.on('update-available', callback),
  onUpdateDownloaded: (callback) => ipcRenderer.on('update-downloaded', callback),
  onDownloadProgress: (callback) => ipcRenderer.on('download-progress', callback),
  onDownloadCompleted: (callback) => ipcRenderer.on('download-completed', callback),
  onDownloadFailed: (callback) => ipcRenderer.on('download-failed', callback),
  onNavigationBlocked: (callback) => ipcRenderer.on('navigation-blocked', callback),
  onNavigate: (callback) => ipcRenderer.on('navigate', callback),
  
  // Remove listeners
  removeAllListeners: (channel) => ipcRenderer.removeAllListeners(channel),
});

// Security measures for exam mode
let examModeActive = false;
let securityMeasures = {
  printScreen: false,
  clipboard: false,
  devTools: false,
  appSwitch: false,
};

// Initialize security measures
function initSecurityMeasures() {
  // Check exam mode status
  ipcRenderer.invoke('is-exam-mode').then(isActive => {
    examModeActive = isActive;
    if (isActive) {
      enableSecurityMeasures();
    }
  });
  
  // Listen for exam mode changes
  ipcRenderer.invoke('is-exam-mode').then(isActive => {
    examModeActive = isActive;
    if (isActive) {
      enableSecurityMeasures();
    } else {
      disableSecurityMeasures();
    }
  });
}

// Enable security measures
function enableSecurityMeasures() {
  examModeActive = true;
  
  // Block Print Screen
  securityMeasures.printScreen = true;
  document.addEventListener('keydown', blockPrintScreen);
  
  // Block Clipboard operations
  securityMeasures.clipboard = true;
  document.addEventListener('copy', blockClipboard);
  document.addEventListener('cut', blockClipboard);
  document.addEventListener('paste', blockClipboard);
  document.addEventListener('contextmenu', blockContextMenu);
  
  // Block DevTools
  securityMeasures.devTools = true;
  document.addEventListener('keydown', blockDevTools);
  
  // Block App Switching (Alt+Tab, Cmd+Tab)
  securityMeasures.appSwitch = true;
  document.addEventListener('keydown', blockAppSwitch);
  
  // Block right-click
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  
  // Block text selection (optional, can be disabled for better UX)
  // document.addEventListener('selectstart', (e) => e.preventDefault());
  
  // Block drag and drop
  document.addEventListener('dragstart', (e) => e.preventDefault());
  document.addEventListener('drop', (e) => e.preventDefault());
  
  // Block F5 and Ctrl+R (refresh)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'F5' || (e.ctrlKey && e.key === 'r')) {
      e.preventDefault();
    }
  });
  
  // Block window blur (tab switching)
  window.addEventListener('blur', () => {
    window.focus();
  });
}

// Disable security measures
function disableSecurityMeasures() {
  examModeActive = false;
  
  document.removeEventListener('keydown', blockPrintScreen);
  document.removeEventListener('copy', blockClipboard);
  document.removeEventListener('cut', blockClipboard);
  document.removeEventListener('paste', blockClipboard);
  document.removeEventListener('contextmenu', blockContextMenu);
  document.removeEventListener('keydown', blockDevTools);
  document.removeEventListener('keydown', blockAppSwitch);
  
  securityMeasures = {
    printScreen: false,
    clipboard: false,
    devTools: false,
    appSwitch: false,
  };
}

// Block Print Screen
function blockPrintScreen(e) {
  if (e.key === 'PrintScreen' || 
      (e.key === 'F13' && e.shiftKey) || // macOS
      (e.ctrlKey && e.shiftKey && e.key === 'S')) {
    e.preventDefault();
    e.stopPropagation();
    ipcRenderer.send('security-violation', { type: 'print-screen', timestamp: Date.now() });
    return false;
  }
}

// Block Clipboard
function blockClipboard(e) {
  if (examModeActive && securityMeasures.clipboard) {
    e.preventDefault();
    e.stopPropagation();
    ipcRenderer.send('security-violation', { type: 'clipboard', timestamp: Date.now() });
    return false;
  }
}

// Block Context Menu
function blockContextMenu(e) {
  if (examModeActive) {
    e.preventDefault();
    e.stopPropagation();
    return false;
  }
}

// Block DevTools
function blockDevTools(e) {
  if (examModeActive && securityMeasures.devTools) {
    // F12
    if (e.key === 'F12') {
      e.preventDefault();
      e.stopPropagation();
      ipcRenderer.send('security-violation', { type: 'devtools', timestamp: Date.now() });
      return false;
    }
    
    // Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C
    if (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C')) {
      e.preventDefault();
      e.stopPropagation();
      ipcRenderer.send('security-violation', { type: 'devtools', timestamp: Date.now() });
      return false;
    }
    
    // Cmd+Option+I (macOS)
    if (e.metaKey && e.altKey && e.key === 'I') {
      e.preventDefault();
      e.stopPropagation();
      ipcRenderer.send('security-violation', { type: 'devtools', timestamp: Date.now() });
      return false;
    }
    
    // Ctrl+U (View Source)
    if (e.ctrlKey && e.key === 'u') {
      e.preventDefault();
      e.stopPropagation();
      ipcRenderer.send('security-violation', { type: 'view-source', timestamp: Date.now() });
      return false;
    }
  }
}

// Block App Switching
function blockAppSwitch(e) {
  if (examModeActive && securityMeasures.appSwitch) {
    // Alt+Tab (Windows/Linux)
    if (e.altKey && e.key === 'Tab') {
      e.preventDefault();
      e.stopPropagation();
      ipcRenderer.send('security-violation', { type: 'app-switch', timestamp: Date.now() });
      return false;
    }
    
    // Cmd+Tab (macOS)
    if (e.metaKey && e.key === 'Tab') {
      e.preventDefault();
      e.stopPropagation();
      ipcRenderer.send('security-violation', { type: 'app-switch', timestamp: Date.now() });
      return false;
    }
    
    // Windows key (Windows)
    if (e.key === 'Meta' || e.key === 'OSLeft' || e.key === 'OSRight') {
      e.preventDefault();
      e.stopPropagation();
      ipcRenderer.send('security-violation', { type: 'windows-key', timestamp: Date.now() });
      return false;
    }
  }
}

// Initialize on load
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSecurityMeasures);
} else {
  initSecurityMeasures();
}

// Expose security API
contextBridge.exposeInMainWorld('securityAPI', {
  enableMeasures: enableSecurityMeasures,
  disableMeasures: disableSecurityMeasures,
  isActive: () => examModeActive,
});

