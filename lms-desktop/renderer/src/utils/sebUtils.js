// Safe Exam Browser (SEB) Utilities

/**
 * Generate SEB configuration file (plist format)
 */
export const generateSEBConfig = (exam, baseUrl) => {
  const examUrl = `${baseUrl}/exam/${exam.id}/take?seb=true&browserKey=${exam.seb_key || exam.id}`;
  const quitUrl = `${baseUrl}/exam/${exam.id}/completed`;

  const config = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>startURL</key>
  <string>${examUrl}</string>
  
  <key>startURLAllowReload</key>
  <true/>
  
  <key>quitURL</key>
  <string>${quitUrl}</string>
  
  <key>allowQuit</key>
  <true/>
  
  <key>quitURLConfirm</key>
  <false/>
  
  <key>sendBrowserExamKey</key>
  <true/>
  
  <key>browserExamKey</key>
  <string>${exam.seb_key || exam.id}</string>
  
  <key>examSessionClearCookiesOnStart</key>
  <true/>
  
  <key>allowSpellCheck</key>
  <false/>
  
  <key>allowDictionaryLookup</key>
  <false/>
  
  <key>allowPreferencesWindow</key>
  <false/>
  
  <key>enablePrintScreen</key>
  <false/>
  
  <key>blockScreenShots</key>
  <true/>
  
  <key>allowScreenSharing</key>
  <false/>
  
  <key>enableBrowserWindowToolbar</key>
  <false/>
  
  <key>hideBrowserWindowToolbar</key>
  <true/>
  
  <key>showReloadButton</key>
  <false/>
  
  <key>allowBrowsingBackForward</key>
  <false/>
  
  <key>newBrowserWindowByLinkPolicy</key>
  <integer>0</integer>
  
  <key>newBrowserWindowByScriptPolicy</key>
  <integer>0</integer>
  
  <key>urlFilterEnable</key>
  <true/>
  
  <key>urlFilterEnableContentFilter</key>
  <false/>
  
  <key>URLFilterRules</key>
  <array>
    <dict>
      <key>action</key>
      <integer>1</integer>
      <key>active</key>
      <true/>
      <key>expression</key>
      <string>${baseUrl}/*</string>
      <key>regex</key>
      <false/>
    </dict>
  </array>
  
  <key>createNewDesktop</key>
  <true/>
  
  <key>killExplorerShell</key>
  <false/>
  
  <key>allowVirtualMachine</key>
  <true/>
  
  <key>allowVideoCapture</key>
  <true/>
  
  <key>allowAudioCapture</key>
  <true/>
</dict>
</plist>`;

  return config;
};

/**
 * Download SEB config file
 */
export const downloadSEBConfig = async (exam, baseUrl) => {
  try {
    if (!exam || !exam.id) {
      throw new Error('Sınav bilgisi eksik');
    }

    if (!window.electronAPI || !window.electronAPI.writeFile) {
      throw new Error('Electron API mevcut değil');
    }

    const config = generateSEBConfig(exam, baseUrl);
    const filename = `${(exam.title || 'sinav').replace(/[^a-zA-Z0-9]/g, '_')}_sinav.seb`;
    
    // Save to downloads folder
    const downloadsPath = await window.electronAPI.getStoreValue('downloadsPath', null);
    
    // Default Downloads folder path - will be handled by main process if needed
    let filePath;
    if (downloadsPath) {
      filePath = downloadsPath.endsWith('/') || downloadsPath.endsWith('\\') 
        ? `${downloadsPath}${filename}`
        : `${downloadsPath}/${filename}`;
    } else {
      // Use default Downloads folder - main process will resolve this
      // For Windows: C:\Users\Username\Downloads
      // For macOS: /Users/Username/Downloads
      // For Linux: /home/Username/Downloads
      filePath = `~/Downloads/${filename}`;
    }
    
    console.log('Writing SEB config to:', filePath);
    const result = await window.electronAPI.writeFile(filePath, config);
    
    if (result && result.success) {
      return { success: true, path: result.path || filePath };
    } else {
      throw new Error(result?.error || 'Dosya yazılamadı');
    }
  } catch (error) {
    console.error('downloadSEBConfig error:', error);
    throw error;
  }
};

/**
 * Check if running in SEB mode
 */
export const isInSEB = () => {
  const userAgent = navigator.userAgent.toLowerCase();
  const urlParams = new URLSearchParams(window.location.search);
  
  return userAgent.includes('seb') || 
         userAgent.includes('safeexambrowser') ||
         urlParams.get('seb') === 'true';
};

/**
 * Verify Browser Key
 */
export const verifyBrowserKey = (examKey, receivedKey) => {
  return examKey === receivedKey;
};

/**
 * Enter Exam Mode (Electron-specific)
 */
export const enterExamMode = async (examConfig) => {
  const config = {
    examId: examConfig.examId,
    sebKey: examConfig.sebKey,
    allowedUrls: examConfig.allowedUrls || [],
    proctoringEnabled: examConfig.proctoringEnabled || false,
  };
  
  const result = await window.electronAPI.enterExamMode(config);
  
  if (result.success) {
    // Enable security measures in renderer
    if (window.securityAPI) {
      window.securityAPI.enableMeasures();
    }
    
    return true;
  }
  
  return false;
};

/**
 * Exit Exam Mode
 */
export const exitExamMode = async () => {
  const result = await window.electronAPI.exitExamMode();
  
  if (result.success) {
    // Disable security measures
    if (window.securityAPI) {
      window.securityAPI.disableMeasures();
    }
    
    return true;
  }
  
  return false;
};

/**
 * Check if in exam mode
 */
export const isExamMode = async () => {
  return await window.electronAPI.isExamMode();
};

/**
 * Parse SEB config from file
 */
export const parseSEBConfig = async (filePath) => {
  try {
    const result = await window.electronAPI.readFile(filePath);
    
    if (!result.success) {
      throw new Error(result.error);
    }
    
    // Parse plist XML (simplified - in production use a proper plist parser)
    const parser = new DOMParser();
    const doc = parser.parseFromString(result.data, 'text/xml');
    
    const config = {};
    const dict = doc.querySelector('dict');
    
    if (dict) {
      const keys = dict.querySelectorAll('key');
      const values = dict.querySelectorAll('string, integer, true, false');
      
      keys.forEach((key, index) => {
        const value = values[index];
        if (value) {
          if (value.tagName === 'string') {
            config[key.textContent] = value.textContent;
          } else if (value.tagName === 'integer') {
            config[key.textContent] = parseInt(value.textContent, 10);
          } else if (value.tagName === 'true') {
            config[key.textContent] = true;
          } else if (value.tagName === 'false') {
            config[key.textContent] = false;
          }
        }
      });
    }
    
    return config;
  } catch (error) {
    console.error('Error parsing SEB config:', error);
    throw error;
  }
};

