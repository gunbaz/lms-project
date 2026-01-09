import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Settings = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [minimizeToTray, setMinimizeToTray] = useState(true);
  const [closeToTray, setCloseToTray] = useState(true);
  const [autoStart, setAutoStart] = useState(false);
  const [downloadsPath, setDownloadsPath] = useState('');

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const minimize = await window.electronAPI.getStoreValue('minimizeToTray', true);
    const close = await window.electronAPI.getStoreValue('closeToTray', true);
    const start = await window.electronAPI.getStoreValue('autoStart', false);
    const path = await window.electronAPI.getStoreValue('downloadsPath', '');
    
    setMinimizeToTray(minimize);
    setCloseToTray(close);
    setAutoStart(start);
    setDownloadsPath(path);
  };

  const handleSave = async () => {
    await window.electronAPI.setStoreValue('minimizeToTray', minimizeToTray);
    await window.electronAPI.setStoreValue('closeToTray', closeToTray);
    await window.electronAPI.setStoreValue('autoStart', autoStart);
    await window.electronAPI.setStoreValue('downloadsPath', downloadsPath);
    
    alert('Ayarlar kaydedildi!');
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
            Ayarlar
          </h1>

          <div className="space-y-6">
            {/* System Tray Settings */}
            <section>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Sistem Tepsisi
              </h2>
              
              <div className="space-y-4">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={minimizeToTray}
                    onChange={(e) => setMinimizeToTray(e.target.checked)}
                    className="mr-3"
                  />
                  <span className="text-gray-700 dark:text-gray-300">
                    Küçültüldüğünde sisteme gizle
                  </span>
                </label>
                
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={closeToTray}
                    onChange={(e) => setCloseToTray(e.target.checked)}
                    className="mr-3"
                  />
                  <span className="text-gray-700 dark:text-gray-300">
                    Kapatıldığında sisteme gizle
                  </span>
                </label>
              </div>
            </section>

            {/* Startup Settings */}
            <section>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Başlangıç
              </h2>
              
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={autoStart}
                  onChange={(e) => setAutoStart(e.target.checked)}
                  className="mr-3"
                />
                <span className="text-gray-700 dark:text-gray-300">
                  Sistem başlangıcında otomatik başlat
                </span>
              </label>
            </section>

            {/* Downloads Path */}
            <section>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                İndirme Klasörü
              </h2>
              
              <input
                type="text"
                value={downloadsPath}
                onChange={(e) => setDownloadsPath(e.target.value)}
                placeholder="Varsayılan: Downloads klasörü"
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </section>

            {/* Actions */}
            <div className="flex justify-end gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={() => navigate('/')}
                className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
              >
                İptal
              </button>
              <button
                onClick={handleSave}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Kaydet
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;

