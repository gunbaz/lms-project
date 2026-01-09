import { useState } from 'react';
import { useTranslation } from 'react-i18next';

export default function VideoPlayer({ url, title }) {
  const { t } = useTranslation();
  const [error, setError] = useState(false);

  if (error) {
    return (
      <div className="w-full bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-8 text-center">
        <svg className="w-12 h-12 text-red-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          {t('content.videoLoadError', 'Video yüklenemedi')}
        </p>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors text-sm"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
          {t('content.openInNewTab', 'Yeni Sekmede Aç')}
        </a>
      </div>
    );
  }

  return (
    <div className="w-full bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
        <h3 className="text-sm font-medium text-gray-900 dark:text-white flex items-center gap-2">
          <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          {title || t('content.video', 'Video')}
        </h3>
      </div>
      <div className="relative" style={{ paddingBottom: '56.25%', height: 0, overflow: 'hidden', background: '#000' }}>
        <video
          src={url}
          controls
          className="absolute top-0 left-0 w-full h-full"
          onError={() => setError(true)}
          preload="metadata"
        >
          <source src={url} type="video/mp4" />
          <source src={url} type="video/quicktime" />
          <source src={url} type="video/x-msvideo" />
          <source src={url} type="video/webm" />
          {t('content.videoNotSupported', 'Tarayıcınız video oynatmayı desteklemiyor')}
        </video>
      </div>
    </div>
  );
}

