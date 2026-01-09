// SEB Config XML/Plist formatında oluştur

export const generateSEBConfig = (exam, baseUrl) => {
  const examUrl = `${baseUrl}/exam/${exam.id}/take?seb=true`;
  const quitUrl = `${baseUrl}/exam/${exam.id}/completed`;

  // SEB config plist formatında (XML)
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
  
  <key>hashedQuitPassword</key>
  <string></string>
  
  <key>ignoreQuitPassword</key>
  <true/>
  
  <key>allowUserQuitWithEmptyPassword</key>
  <true/>
  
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

// Config dosyasını indir
export const downloadSEBConfig = (exam) => {
  const baseUrl = window.location.origin;
  const config = generateSEBConfig(exam, baseUrl);
  
  const blob = new Blob([config], { type: 'application/seb' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `${exam.title.replace(/[^a-zA-Z0-9]/g, '_')}_sinav.seb`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

// SEB içinde miyiz kontrol et
export const isInSEB = () => {
  const userAgent = navigator.userAgent.toLowerCase();
  const urlParams = new URLSearchParams(window.location.search);
  
  return userAgent.includes('seb') || 
         userAgent.includes('safeexambrowser') ||
         urlParams.get('seb') === 'true';
};

