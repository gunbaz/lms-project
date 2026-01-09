// SEB User-Agent kontrolü - Detaylı
export const isSEBBrowser = () => {
  const userAgent = navigator.userAgent.toLowerCase();
  return userAgent.includes('seb') || 
         userAgent.includes('safeexambrowser') ||
         userAgent.includes('safe exam browser');
};

// SEB versiyonunu al
export const getSEBVersion = () => {
  const userAgent = navigator.userAgent;
  const match = userAgent.match(/SEB\/(\d+\.\d+\.\d+)/);
  return match ? match[1] : null;
};

// Browser Exam Key doğrulama
export const validateBrowserExamKey = async (examId, providedKey) => {
  try {
    const response = await fetch(`/api/exams/${examId}/validate-seb-key`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ browserExamKey: providedKey })
    });
    return response.ok;
  } catch {
    return false;
  }
};

// SEB Config Key kontrolü (URL'den veya header'dan)
export const validateSEBKey = (expectedKey) => {
  const urlParams = new URLSearchParams(window.location.search);
  const sebKey = urlParams.get('sebkey');
  return sebKey === expectedKey;
};

// Kiosk modu kontrolü
export const isKioskMode = () => {
  // Tam ekran kontrolü
  const isFullscreen = window.innerHeight === screen.height && 
                       window.innerWidth === screen.width;
  
  // SEB'de olup olmadığımızı kontrol et
  const inSEB = isSEBBrowser();
  
  return isFullscreen && inSEB;
};

// Fullscreen API
export const enterFullscreen = async () => {
  const elem = document.documentElement;
  try {
    if (elem.requestFullscreen) {
      await elem.requestFullscreen();
    } else if (elem.webkitRequestFullscreen) {
      await elem.webkitRequestFullscreen();
    } else if (elem.msRequestFullscreen) {
      await elem.msRequestFullscreen();
    }
    return true;
  } catch (error) {
    console.error('Fullscreen error:', error);
    return false;
  }
};

export const exitFullscreen = () => {
  if (document.exitFullscreen) {
    document.exitFullscreen();
  } else if (document.webkitExitFullscreen) {
    document.webkitExitFullscreen();
  }
};

export const isFullscreen = () => {
  return !!(document.fullscreenElement || 
            document.webkitFullscreenElement || 
            document.msFullscreenElement);
};

// Clipboard engelleme
export const disableClipboard = () => {
  const handler = (e) => {
    e.preventDefault();
    e.stopPropagation();
    return false;
  };
  
  document.addEventListener('copy', handler, true);
  document.addEventListener('cut', handler, true);
  document.addEventListener('paste', handler, true);
  
  // Clipboard API'yi de engelle
  if (navigator.clipboard) {
    navigator.clipboard.writeText = () => Promise.reject('Disabled');
    navigator.clipboard.readText = () => Promise.reject('Disabled');
  }
};

// Sağ tık engelleme
export const disableRightClick = () => {
  document.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    return false;
  }, true);
};

// DevTools engelleme (0.8 puan)
export const disableDevTools = () => {
  // F12 ve diğer kısayolları engelle
  document.addEventListener('keydown', (e) => {
    // F12
    if (e.key === 'F12' || e.keyCode === 123) {
      e.preventDefault();
      return false;
    }
    // Ctrl+Shift+I (DevTools)
    if (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.keyCode === 73)) {
      e.preventDefault();
      return false;
    }
    // Ctrl+Shift+J (Console)
    if (e.ctrlKey && e.shiftKey && (e.key === 'J' || e.key === 'j' || e.keyCode === 74)) {
      e.preventDefault();
      return false;
    }
    // Ctrl+Shift+C (Inspect)
    if (e.ctrlKey && e.shiftKey && (e.key === 'C' || e.key === 'c' || e.keyCode === 67)) {
      e.preventDefault();
      return false;
    }
    // Ctrl+U (View Source)
    if (e.ctrlKey && (e.key === 'U' || e.key === 'u' || e.keyCode === 85)) {
      e.preventDefault();
      return false;
    }
    // Ctrl+S (Save)
    if (e.ctrlKey && (e.key === 'S' || e.key === 's' || e.keyCode === 83)) {
      e.preventDefault();
      return false;
    }
    // Ctrl+P (Print)
    if (e.ctrlKey && (e.key === 'P' || e.key === 'p' || e.keyCode === 80)) {
      e.preventDefault();
      return false;
    }
  }, true);
  
  // DevTools açık mı kontrol et (basit yöntem)
  const checkDevTools = () => {
    const widthThreshold = window.outerWidth - window.innerWidth > 160;
    const heightThreshold = window.outerHeight - window.innerHeight > 160;
    
    if (widthThreshold || heightThreshold) {
      // DevTools açık olabilir - uyarı ver
      console.clear();
      document.body.innerHTML = '<div style="display:flex;justify-content:center;align-items:center;height:100vh;font-size:24px;color:red;">Güvenlik ihlali tespit edildi!</div>';
    }
  };
  
  setInterval(checkDevTools, 1000);
};

// Print Screen engelleme (1.0 puan)
export const disablePrintScreen = () => {
  document.addEventListener('keyup', (e) => {
    if (e.key === 'PrintScreen' || e.keyCode === 44) {
      // Clipboard'ı temizle
      navigator.clipboard.writeText('').catch(() => {});
      
      // Uyarı göster
      alert('Ekran görüntüsü almak yasaktır!');
    }
  }, true);
  
  // Windows Snipping Tool kısayolları
  document.addEventListener('keydown', (e) => {
    // Win+Shift+S
    if (e.shiftKey && (e.key === 'S' || e.key === 's') && (e.metaKey || e.key === 'Meta')) {
      e.preventDefault();
      return false;
    }
  }, true);
};

// Tab/pencere değiştirme algılama
export const detectTabSwitch = (onSwitch) => {
  let switchCount = 0;
  
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      switchCount++;
      onSwitch({
        type: 'tab_hidden',
        count: switchCount,
        timestamp: new Date().toISOString()
      });
    }
  });
  
  window.addEventListener('blur', () => {
    switchCount++;
    onSwitch({
      type: 'window_blur',
      count: switchCount,
      timestamp: new Date().toISOString()
    });
  });
  
  return () => switchCount;
};

// Tüm güvenlik önlemlerini aktifleştir
export const enableAllSecurityMeasures = (onViolation) => {
  disableClipboard();
  disableRightClick();
  disableDevTools();
  disablePrintScreen();
  
  // Tab değiştirme algılama
  detectTabSwitch((violation) => {
    if (onViolation) onViolation(violation);
  });
  
  // Text seçimini engelle (CSS yedeği)
  document.body.style.userSelect = 'none';
  document.body.style.webkitUserSelect = 'none';
  
  // Drag & Drop engelle
  document.addEventListener('dragstart', (e) => e.preventDefault(), true);
  document.addEventListener('drop', (e) => e.preventDefault(), true);
};

