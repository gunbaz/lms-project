import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isSEBBrowser, enterFullscreen, isFullscreen, enableAllSecurityMeasures } from '../utils/sebDetection';
import { isInSEB } from '../utils/sebConfigGenerator';

const SEBGuard = ({ children, examId, requireSEB = false, onViolation }) => {
  const { t } = useTranslation();
  const [violations, setViolations] = useState([]);
  const [showWarning, setShowWarning] = useState(false);

  useEffect(() => {
    // SEB zorunluluğu kontrolü
    if (requireSEB && !isSEBBrowser()) {
      return;
    }

    // SEB içindeyiz veya SEB gerekmiyorsa, ek güvenlik önlemleri al
    if (isInSEB() || !requireSEB) {
      // Güvenlik önlemlerini aktifleştir
      enableAllSecurityMeasures((violationType) => {
        const newViolation = {
          type: violationType,
          timestamp: new Date().toISOString(),
          examId
        };
        setViolations(prev => [...prev, newViolation]);
        setShowWarning(true);
        
        if (onViolation) {
          onViolation(newViolation);
        }

        // 3 saniye sonra uyarıyı kapat
        setTimeout(() => setShowWarning(false), 3000);
      });

      // Fullscreen moduna geç
      enterFullscreen();

      // Fullscreen'den çıkışı algıla
      const handleFullscreenChange = () => {
        if (!isFullscreen()) {
          setShowWarning(true);
          enterFullscreen();
        }
      };
      document.addEventListener('fullscreenchange', handleFullscreenChange);

      return () => {
        document.removeEventListener('fullscreenchange', handleFullscreenChange);
      };
    }
  }, [examId, requireSEB, onViolation]);

  // SEB gerekli ama yüklü değil
  if (requireSEB && !isSEBBrowser()) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <div className="bg-white dark:bg-gray-800 p-8 rounded-lg shadow-lg max-w-md text-center">
          <div className="text-red-500 text-6xl mb-4">🔒</div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Safe Exam Browser Gerekli
          </h2>
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            Bu sınava girmek için Safe Exam Browser (SEB) kullanmanız gerekmektedir.
          </p>
          <a 
            href="https://safeexambrowser.org/download_en.html"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 inline-block"
          >
            SEB'i İndir
          </a>
          <div className="mt-4 text-sm text-gray-500">
            <p>Kurulum sonrası bu sayfayı SEB ile açın.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Güvenlik İhlali Uyarısı */}
      {showWarning && (
        <div className="fixed top-0 left-0 right-0 bg-red-600 text-white py-3 px-4 text-center z-50 animate-pulse">
          ⚠️ Güvenlik İhlali Tespit Edildi! Bu aktivite kaydedildi.
        </div>
      )}
      
      {/* İhlal Sayacı */}
      {violations.length > 0 && (
        <div className="fixed top-4 right-4 bg-yellow-500 text-black px-3 py-1 rounded-full text-sm z-40">
          ⚠️ {violations.length} ihlal
        </div>
      )}

      {children}
    </div>
  );
};

export default SEBGuard;

