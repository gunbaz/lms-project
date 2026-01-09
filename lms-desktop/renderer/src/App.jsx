import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import DownloadManager from './components/DownloadManager';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Exam from './pages/Exam';
import ExamResults from './pages/ExamResults';
import Settings from './pages/Settings';
import { AuthProvider, useAuth } from './context/AuthContext';
import offlineSyncService from './services/offlineSyncService';

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <Login />}
      />
      <Route
        path="/"
        element={user ? <Dashboard /> : <Navigate to="/login" replace />}
      />
      <Route
        path="/exam/:id/results"
        element={user ? <ExamResults /> : <Navigate to="/login" replace />}
      />
      <Route
        path="/exam/:id"
        element={user ? <Exam /> : <Navigate to="/login" replace />}
      />
      <Route
        path="/settings"
        element={user ? <Settings /> : <Navigate to="/login" replace />}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [updateDownloaded, setUpdateDownloaded] = useState(false);

  useEffect(() => {
    // Initialize offline sync
    offlineSyncService.initialize();

    // Listen for update events
    const handleUpdateAvailable = () => {
      setUpdateAvailable(true);
    };

    const handleUpdateDownloaded = () => {
      setUpdateDownloaded(true);
    };

    window.electronAPI.onUpdateAvailable(handleUpdateAvailable);
    window.electronAPI.onUpdateDownloaded(handleUpdateDownloaded);

    return () => {
      window.electronAPI.removeAllListeners('update-available');
      window.electronAPI.removeAllListeners('update-downloaded');
    };
  }, []);

  const handleInstallUpdate = async () => {
    await window.electronAPI.restartAndInstall();
  };

  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
          <AppRoutes />
          <DownloadManager />
          
          {/* Update notifications */}
          {updateAvailable && !updateDownloaded && (
            <div className="fixed top-4 right-4 bg-blue-600 text-white px-4 py-3 rounded-lg shadow-lg z-50">
              <p>Güncelleme mevcut. İndiriliyor...</p>
            </div>
          )}
          
          {updateDownloaded && (
            <div className="fixed top-4 right-4 bg-green-600 text-white px-4 py-3 rounded-lg shadow-lg z-50">
              <div className="flex items-center justify-between gap-4">
                <p>Güncelleme indirildi. Yeniden başlatmak için tıklayın.</p>
                <button
                  onClick={handleInstallUpdate}
                  className="bg-white text-green-600 px-4 py-2 rounded hover:bg-gray-100"
                >
                  Yeniden Başlat
                </button>
              </div>
            </div>
          )}
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;

