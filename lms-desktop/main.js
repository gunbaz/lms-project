const { app, BrowserWindow, Tray, Menu, ipcMain, dialog, shell, nativeImage, screen } = require('electron');
const path = require('path');
const { autoUpdater } = require('electron-updater');
const Store = require('electron-store');
const fs = require('fs').promises;
const os = require('os');

// Store initialization
const store = new Store();

// Keep a global reference of window and tray objects
let mainWindow = null;
let tray = null;
let isQuitting = false;
let examMode = false;
let sebConfig = null;

// App configuration
const APP_CONFIG = {
  API_BASE_URL: process.env.API_BASE_URL || 'http://localhost:3000/api',
  WINDOW_WIDTH: 1400,
  WINDOW_HEIGHT: 900,
  MIN_WIDTH: 1024,
  MIN_HEIGHT: 768,
};

// Check if running in development
const isDev = process.env.NODE_ENV === 'development' || process.argv.includes('--dev');

// Enable live reload in development (optional - requires electron-reload package)
if (isDev) {
  try {
    const electronReload = require('electron-reload');
    electronReload(__dirname, {
      electron: path.join(__dirname, 'node_modules', '.bin', 'electron'),
      hardResetMethod: 'exit'
    });
  } catch (e) {
    // electron-reload is optional
    console.log('electron-reload not available - install it for live reload');
  }
}

// Security: Prevent new window creation
app.on('web-contents-created', (event, contents) => {
  contents.on('new-window', (event, navigationUrl) => {
    event.preventDefault();
    shell.openExternal(navigationUrl);
  });
});

// Create main application window
function createWindow() {
  // Create the browser window
  mainWindow = new BrowserWindow({
    width: APP_CONFIG.WINDOW_WIDTH,
    height: APP_CONFIG.WINDOW_HEIGHT,
    minWidth: APP_CONFIG.MIN_WIDTH,
    minHeight: APP_CONFIG.MIN_HEIGHT,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      webSecurity: true,
      allowRunningInsecureContent: false,
    },
    icon: getIconPath(),
    show: false, // Don't show until ready
    frame: !examMode, // Hide frame in exam mode
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
  });

  // Load the app
  const startUrl = isDev 
    ? 'http://localhost:5173' // Vite dev server
    : `file://${path.join(__dirname, 'renderer', 'index.html')}`;
  
  mainWindow.loadURL(startUrl);

  // Show window when ready
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    
    // Focus window
    if (isDev) {
      mainWindow.webContents.openDevTools();
    }
  });

  // Handle window closed
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Handle minimize to tray
  mainWindow.on('minimize', (event) => {
    if (store.get('minimizeToTray', true)) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  // Handle close
  mainWindow.on('close', (event) => {
    if (!isQuitting && store.get('closeToTray', true)) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  // Handle external links
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

// Get icon path based on platform
function getIconPath() {
  const iconName = process.platform === 'win32' ? 'icon.ico' : 'icon.png';
  return path.join(__dirname, 'assets', iconName);
}

// Create system tray
function createTray() {
  const iconPath = getIconPath();
  const trayIcon = nativeImage.createFromPath(iconPath);
  
  // Resize for tray (16x16 or 22x22 depending on platform)
  const traySize = process.platform === 'darwin' ? 22 : 16;
  trayIcon.setTemplateImage(true);
  
  tray = new Tray(trayIcon.resize({ width: traySize, height: traySize }));

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'LMS Desktop',
      enabled: false
    },
    { type: 'separator' },
    {
      label: 'Göster',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        } else {
          createWindow();
        }
      }
    },
    {
      label: 'Ayarlar',
      click: () => {
        if (mainWindow) {
          mainWindow.webContents.send('navigate', '/settings');
          mainWindow.show();
          mainWindow.focus();
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Çıkış',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);

  tray.setToolTip('LMS Desktop');
  tray.setContextMenu(contextMenu);

  // Double click to show window
  tray.on('double-click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    } else {
      createWindow();
    }
  });
}

// Enter Exam Mode (SEB-like)
function enterExamMode(config) {
  examMode = true;
  sebConfig = config;
  
  if (mainWindow) {
    // Enter kiosk mode
    mainWindow.setKiosk(true);
    mainWindow.setFullScreen(true);
    
    // Disable menu
    mainWindow.setMenuBarVisibility(false);
    
    // Prevent window manipulation
    mainWindow.setMovable(false);
    mainWindow.setResizable(false);
    mainWindow.setClosable(false);
    mainWindow.setMinimizable(false);
    mainWindow.setMaximizable(false);
    
    // Enable security measures
    enableSecurityMeasures();
  }
}

// Exit Exam Mode
function exitExamMode() {
  examMode = false;
  sebConfig = null;
  
  if (mainWindow) {
    mainWindow.setKiosk(false);
    mainWindow.setFullScreen(false);
    mainWindow.setMenuBarVisibility(true);
    mainWindow.setMovable(true);
    mainWindow.setResizable(true);
    mainWindow.setClosable(true);
    mainWindow.setMinimizable(true);
    mainWindow.setMaximizable(true);
    
    disableSecurityMeasures();
  }
}

// Enable security measures for exam mode
function enableSecurityMeasures() {
  // Block print screen (handled in preload)
  // Block clipboard (handled in preload)
  // Block dev tools (handled in preload)
  // Block app switching (handled in preload)
  
  // Set up global shortcuts blocking
  if (mainWindow) {
    mainWindow.webContents.on('before-input-event', (event, input) => {
      // Block F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C
      if (
        input.key === 'F12' ||
        (input.control && input.shift && (input.key === 'I' || input.key === 'J' || input.key === 'C')) ||
        (input.control && input.key === 'u') // Ctrl+U (view source)
      ) {
        event.preventDefault();
      }
    });
  }
}

// Disable security measures
function disableSecurityMeasures() {
  // Security measures are automatically disabled when exam mode is off
}

// IPC Handlers
ipcMain.handle('get-app-version', () => {
  return app.getVersion();
});

ipcMain.handle('get-api-url', () => {
  return APP_CONFIG.API_BASE_URL;
});

ipcMain.handle('get-store-value', (event, key, defaultValue) => {
  return store.get(key, defaultValue);
});

ipcMain.handle('set-store-value', (event, key, value) => {
  store.set(key, value);
});

ipcMain.handle('enter-exam-mode', (event, config) => {
  enterExamMode(config);
  return { success: true };
});

ipcMain.handle('exit-exam-mode', () => {
  exitExamMode();
  return { success: true };
});

ipcMain.handle('is-exam-mode', () => {
  return examMode;
});

// File system operations
ipcMain.handle('read-file', async (event, filePath) => {
  try {
    const data = await fs.readFile(filePath, 'utf-8');
    return { success: true, data };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('write-file', async (event, filePath, data) => {
  try {
    // Resolve ~ or relative paths
    if (filePath.startsWith('~/')) {
      filePath = path.join(os.homedir(), filePath.slice(2));
    } else if (!path.isAbsolute(filePath)) {
      // If relative path, assume it's relative to Downloads
      filePath = path.join(os.homedir(), 'Downloads', filePath);
    }
    
    // Ensure directory exists
    const dir = path.dirname(filePath);
    await fs.mkdir(dir, { recursive: true });
    
    await fs.writeFile(filePath, data, 'utf-8');
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('read-dir', async (event, dirPath) => {
  try {
    const files = await fs.readdir(dirPath);
    return { success: true, files };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('mkdir', async (event, dirPath) => {
  try {
    await fs.mkdir(dirPath, { recursive: true });
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('file-exists', async (event, filePath) => {
  try {
    await fs.access(filePath);
    return { success: true, exists: true };
  } catch (error) {
    return { success: true, exists: false };
  }
});

// Download manager
ipcMain.handle('download-file', async (event, url, filePath) => {
  try {
    const response = await mainWindow.webContents.downloadURL(url);
    // Download will be handled by session download event
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Güvenli ID alma fonksiyonu
function getDownloadId(item) {
  try {
    if (item.getId && typeof item.getId === 'function') {
      return item.getId();
    }
  } catch (error) {
    console.warn('getId() failed, using fallback:', error);
  }
  // Fallback: URL veya filename kullanarak benzersiz ID
  try {
    const url = item.getURL ? item.getURL() : '';
    const filename = item.getFilename ? item.getFilename() : '';
    return `${url}_${filename}_${Date.now()}`;
  } catch (error) {
    // Son fallback: timestamp kullan
    return `download_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Handle downloads
app.on('ready', () => {
  const { session } = require('electron');
  
  session.defaultSession.on('will-download', (event, item, webContents) => {
    try {
      const filePath = path.join(os.homedir(), 'Downloads', item.getFilename());
      item.setSavePath(filePath);
      
      const downloadId = getDownloadId(item);
      
      item.on('updated', (event, state) => {
        try {
          if (state === 'interrupted') {
            webContents.send('download-interrupted', {
              id: downloadId,
              filename: item.getFilename()
            });
          } else if (state === 'progressing') {
            if (item.isPaused()) {
              webContents.send('download-paused', {
                id: downloadId,
                filename: item.getFilename()
              });
            } else {
              const received = item.getReceivedBytes();
              const total = item.getTotalBytes();
              const percent = total > 0 ? (received / total) * 100 : 0;
              
              webContents.send('download-progress', {
                id: downloadId,
                filename: item.getFilename(),
                received: received,
                total: total,
                percent: percent
              });
            }
          }
        } catch (error) {
          console.error('Error in download updated event:', error);
        }
      });
      
      item.once('done', (event, state) => {
        try {
          if (state === 'completed') {
            webContents.send('download-completed', {
              id: downloadId,
              filename: item.getFilename(),
              path: filePath
            });
          } else {
            webContents.send('download-failed', {
              id: downloadId,
              filename: item.getFilename(),
              error: state
            });
          }
        } catch (error) {
          console.error('Error in download done event:', error);
        }
      });
    } catch (error) {
      console.error('Error setting up download handler:', error);
    }
  });
});

// Auto-updater configuration
autoUpdater.checkForUpdatesAndNotify();

autoUpdater.on('update-available', () => {
  if (mainWindow) {
    mainWindow.webContents.send('update-available');
  }
});

autoUpdater.on('update-downloaded', () => {
  if (mainWindow) {
    mainWindow.webContents.send('update-downloaded');
  }
});

autoUpdater.on('error', (error) => {
  console.error('Auto-updater error:', error);
});

// IPC handler for restart and install update
ipcMain.handle('restart-and-install', () => {
  autoUpdater.quitAndInstall();
});

// App event handlers
app.whenReady().then(() => {
  createWindow();
  createTray();
  
  // macOS: Re-create window when dock icon is clicked
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    } else if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
});

// Quit when all windows are closed (except macOS)
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Security: Prevent navigation to external URLs
app.on('web-contents-created', (event, contents) => {
  contents.on('will-navigate', (event, navigationUrl) => {
    const parsedUrl = new URL(navigationUrl);
    
    // Allow navigation within app
    if (parsedUrl.protocol === 'file:' || parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1') {
      return;
    }
    
    // In exam mode, check URL filter
    if (examMode && sebConfig) {
      const allowedUrls = sebConfig.allowedUrls || [];
      const isAllowed = allowedUrls.some(url => navigationUrl.startsWith(url));
      
      if (!isAllowed) {
        event.preventDefault();
        contents.send('navigation-blocked', navigationUrl);
      }
    } else {
      // Outside exam mode, block external navigation
      event.preventDefault();
      shell.openExternal(navigationUrl);
    }
  });
});

// Handle certificate errors (for development)
app.on('certificate-error', (event, webContents, url, error, certificate, callback) => {
  if (isDev) {
    event.preventDefault();
    callback(true);
  } else {
    callback(false);
  }
});

// Export for testing
module.exports = { createWindow, enterExamMode, exitExamMode };

