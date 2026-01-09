import React, { useState, useEffect } from 'react';

const DownloadManager = () => {
  const [downloads, setDownloads] = useState([]);

  useEffect(() => {
    // Listen for download events
    const handleProgress = (event, data) => {
      setDownloads(prev => {
        const existing = prev.find(d => d.id === data.id);
        if (existing) {
          return prev.map(d => 
            d.id === data.id 
              ? { ...d, ...data, status: 'downloading' }
              : d
          );
        }
        return [...prev, { ...data, status: 'downloading' }];
      });
    };

    const handleCompleted = (event, data) => {
      setDownloads(prev => prev.map(d => 
        d.id === data.id 
          ? { ...d, ...data, status: 'completed' }
          : d
      ));
    };

    const handleFailed = (event, data) => {
      setDownloads(prev => prev.map(d => 
        d.id === data.id 
          ? { ...d, ...data, status: 'failed' }
          : d
      ));
    };

    window.electronAPI.onDownloadProgress(handleProgress);
    window.electronAPI.onDownloadCompleted(handleCompleted);
    window.electronAPI.onDownloadFailed(handleFailed);

    return () => {
      window.electronAPI.removeAllListeners('download-progress');
      window.electronAPI.removeAllListeners('download-completed');
      window.electronAPI.removeAllListeners('download-failed');
    };
  }, []);

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return '✓';
      case 'failed':
        return '✗';
      case 'downloading':
        return '⬇';
      default:
        return '⏳';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'text-green-600';
      case 'failed':
        return 'text-red-600';
      case 'downloading':
        return 'text-blue-600';
      default:
        return 'text-gray-600';
    }
  };

  if (downloads.length === 0) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 max-w-md z-50">
      <h3 className="text-lg font-semibold mb-3 text-gray-900 dark:text-white">
        İndirmeler
      </h3>
      
      <div className="space-y-2 max-h-64 overflow-y-auto">
        {downloads.map((download) => (
          <div
            key={download.id}
            className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className={getStatusColor(download.status)}>
                  {getStatusIcon(download.status)}
                </span>
                <span className="text-sm font-medium text-gray-900 dark:text-white truncate">
                  {download.filename}
                </span>
              </div>
              
              {download.status === 'downloading' && download.total && (
                <div className="mt-1">
                  <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400 mb-1">
                    <span>{formatBytes(download.received)} / {formatBytes(download.total)}</span>
                    <span>{download.percent?.toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-1.5">
                    <div
                      className="bg-blue-600 h-1.5 rounded-full transition-all"
                      style={{ width: `${download.percent || 0}%` }}
                    />
                  </div>
                </div>
              )}
              
              {download.status === 'completed' && (
                <p className="text-xs text-green-600 mt-1">
                  İndirme tamamlandı
                </p>
              )}
              
              {download.status === 'failed' && (
                <p className="text-xs text-red-600 mt-1">
                  İndirme başarısız
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DownloadManager;

