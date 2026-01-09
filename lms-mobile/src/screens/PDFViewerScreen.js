import React, { useState, useEffect, useContext, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  Platform,
  Dimensions,
} from 'react-native';
import { WebView } from 'react-native-webview';
import * as FileSystem from 'expo-file-system';
import { useTranslation } from 'react-i18next';
import { ThemeContext } from '../context/ThemeContext';
import { getToken } from '../services/authService';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const PDFViewerScreen = ({ route, navigation }) => {
  const { t } = useTranslation();
  const { colors, isDarkMode } = useContext(ThemeContext);
  
  const { pdfUrl, title = '' } = route.params || {};
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [localPdfUri, setLocalPdfUri] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);

  // PDF'i indir ve yerel olarak kaydet
  const downloadPDF = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Token'ı al
      const token = await getToken();
      
      // Dosya adını URL'den çıkar
      const fileName = pdfUrl.split('/').pop() || 'document.pdf';
      const localUri = `${FileSystem.cacheDirectory}${fileName}.pdf`;

      // Önce cache'de var mı kontrol et
      const fileInfo = await FileSystem.getInfoAsync(localUri);
      
      if (fileInfo.exists) {
        console.log('PDF cache\'den yükleniyor:', localUri);
        setLocalPdfUri(localUri);
        setLoading(false);
        return;
      }

      // PDF'i indir
      console.log('PDF indiriliyor:', pdfUrl);
      const downloadResult = await FileSystem.downloadAsync(
        pdfUrl,
        localUri,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );

      if (downloadResult.status === 200) {
        console.log('PDF indirildi:', downloadResult.uri);
        setLocalPdfUri(downloadResult.uri);
      } else {
        throw new Error(`PDF indirilemedi. Status: ${downloadResult.status}`);
      }
    } catch (err) {
      console.error('PDF indirme hatası:', err);
      setError(err.message || 'PDF yüklenirken bir hata oluştu');
    } finally {
      setLoading(false);
    }
  }, [pdfUrl]);

  useEffect(() => {
    if (pdfUrl) {
      downloadPDF();
    }
  }, [pdfUrl, downloadPDF]);

  // Navigation başlığını ayarla
  useEffect(() => {
    navigation.setOptions({
      title: title || 'PDF Görüntüleyici',
    });
  }, [navigation, title]);

  // PDF.js tabanlı HTML içeriği - hem iOS hem Android'de çalışır
  const getPdfJsHtml = (pdfUri) => {
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=3.0, user-scalable=yes">
  <title>PDF Viewer</title>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      background-color: ${isDarkMode ? '#1a1a1a' : '#f5f5f5'};
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      overflow-x: hidden;
    }
    #pdf-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 10px;
      padding-bottom: 80px;
    }
    .page-canvas {
      margin-bottom: 10px;
      background: white;
      box-shadow: 0 2px 8px rgba(0,0,0,0.15);
      border-radius: 4px;
    }
    #loading {
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      height: 100vh;
      color: ${isDarkMode ? '#fff' : '#333'};
    }
    .spinner {
      width: 40px;
      height: 40px;
      border: 4px solid ${isDarkMode ? '#333' : '#ddd'};
      border-top-color: ${colors.primary};
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    #error {
      display: none;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      height: 100vh;
      color: ${colors.error || '#ff4444'};
      padding: 20px;
      text-align: center;
    }
    #page-info {
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: ${isDarkMode ? 'rgba(0,0,0,0.8)' : 'rgba(255,255,255,0.95)'};
      color: ${isDarkMode ? '#fff' : '#333'};
      padding: 8px 16px;
      border-radius: 20px;
      font-size: 14px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.2);
      z-index: 100;
    }
  </style>
</head>
<body>
  <div id="loading">
    <div class="spinner"></div>
    <p style="margin-top: 16px;">PDF yükleniyor...</p>
  </div>
  <div id="error">
    <p>PDF yüklenirken hata oluştu</p>
  </div>
  <div id="pdf-container"></div>
  <div id="page-info"></div>

  <script>
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    
    const pdfUri = '${pdfUri}';
    const container = document.getElementById('pdf-container');
    const loadingEl = document.getElementById('loading');
    const errorEl = document.getElementById('error');
    const pageInfoEl = document.getElementById('page-info');
    
    let pdfDoc = null;
    let currentVisiblePage = 1;
    
    async function loadPDF() {
      try {
        const loadingTask = pdfjsLib.getDocument(pdfUri);
        pdfDoc = await loadingTask.promise;
        
        loadingEl.style.display = 'none';
        
        const numPages = pdfDoc.numPages;
        pageInfoEl.textContent = '1 / ' + numPages;
        
        // React Native'e sayfa bilgisini gönder
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'pageInfo',
          currentPage: 1,
          totalPages: numPages
        }));
        
        // Tüm sayfaları render et
        for (let pageNum = 1; pageNum <= numPages; pageNum++) {
          await renderPage(pageNum);
        }
        
        // Scroll olayını dinle
        setupScrollListener(numPages);
        
      } catch (error) {
        console.error('PDF yükleme hatası:', error);
        loadingEl.style.display = 'none';
        errorEl.style.display = 'flex';
        errorEl.querySelector('p').textContent = 'PDF yüklenirken hata: ' + error.message;
        
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'error',
          message: error.message
        }));
      }
    }
    
    async function renderPage(pageNum) {
      const page = await pdfDoc.getPage(pageNum);
      
      // Ekran genişliğine göre ölçekle
      const screenWidth = window.innerWidth - 20;
      const viewport = page.getViewport({ scale: 1 });
      const scale = screenWidth / viewport.width;
      const scaledViewport = page.getViewport({ scale: scale });
      
      const canvas = document.createElement('canvas');
      canvas.className = 'page-canvas';
      canvas.id = 'page-' + pageNum;
      canvas.width = scaledViewport.width;
      canvas.height = scaledViewport.height;
      
      const context = canvas.getContext('2d');
      
      await page.render({
        canvasContext: context,
        viewport: scaledViewport
      }).promise;
      
      container.appendChild(canvas);
    }
    
    function setupScrollListener(numPages) {
      let ticking = false;
      
      window.addEventListener('scroll', function() {
        if (!ticking) {
          window.requestAnimationFrame(function() {
            // Hangi sayfa görünür durumda bul
            const scrollTop = window.scrollY;
            const windowHeight = window.innerHeight;
            
            for (let i = 1; i <= numPages; i++) {
              const canvas = document.getElementById('page-' + i);
              if (canvas) {
                const rect = canvas.getBoundingClientRect();
                const pageCenter = rect.top + rect.height / 2;
                
                if (pageCenter > 0 && pageCenter < windowHeight) {
                  if (currentVisiblePage !== i) {
                    currentVisiblePage = i;
                    pageInfoEl.textContent = i + ' / ' + numPages;
                    
                    window.ReactNativeWebView.postMessage(JSON.stringify({
                      type: 'pageChange',
                      currentPage: i,
                      totalPages: numPages
                    }));
                  }
                  break;
                }
              }
            }
            ticking = false;
          });
          ticking = true;
        }
      });
    }
    
    loadPDF();
  </script>
</body>
</html>
    `;
  };

  // WebView mesajlarını işle
  const handleWebViewMessage = (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      
      if (data.type === 'pageInfo' || data.type === 'pageChange') {
        setCurrentPage(data.currentPage);
        setTotalPages(data.totalPages);
      } else if (data.type === 'error') {
        setError(data.message);
      }
    } catch (err) {
      console.error('WebView mesaj hatası:', err);
    }
  };

  // Yeniden dene
  const handleRetry = () => {
    setError(null);
    setLocalPdfUri(null);
    downloadPDF();
  };

  const dynamicStyles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.background,
    },
    loadingText: {
      marginTop: 16,
      fontSize: 16,
      color: colors.text,
    },
    webView: {
      flex: 1,
      backgroundColor: isDarkMode ? '#1a1a1a' : '#f5f5f5',
    },
    errorContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
      backgroundColor: colors.background,
    },
    errorText: {
      color: colors.error || '#ff4444',
      fontSize: 16,
      textAlign: 'center',
      marginBottom: 20,
    },
    retryButton: {
      backgroundColor: colors.primary,
      paddingHorizontal: 24,
      paddingVertical: 12,
      borderRadius: 8,
    },
    retryButtonText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '600',
    },
  });

  // Yükleniyor durumu
  if (loading) {
    return (
      <View style={dynamicStyles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={dynamicStyles.loadingText}>
          {t('pdf.loading') || 'PDF yükleniyor...'}
        </Text>
      </View>
    );
  }

  // Hata durumu
  if (error) {
    return (
      <View style={dynamicStyles.errorContainer}>
        <Text style={dynamicStyles.errorText}>
          {error}
        </Text>
        <TouchableOpacity style={dynamicStyles.retryButton} onPress={handleRetry}>
          <Text style={dynamicStyles.retryButtonText}>
            {t('common.retry') || 'Tekrar Dene'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // PDF göster
  if (localPdfUri) {
    return (
      <View style={dynamicStyles.container}>
        <WebView
          source={{ html: getPdfJsHtml(localPdfUri) }}
          style={dynamicStyles.webView}
          originWhitelist={['*']}
          allowFileAccess={true}
          allowFileAccessFromFileURLs={true}
          allowUniversalAccessFromFileURLs={true}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          mixedContentMode="always"
          onMessage={handleWebViewMessage}
          onError={(syntheticEvent) => {
            const { nativeEvent } = syntheticEvent;
            console.error('WebView error:', nativeEvent);
            setError('PDF görüntülenirken hata oluştu');
          }}
        />
      </View>
    );
  }

  return null;
};

export default PDFViewerScreen;
