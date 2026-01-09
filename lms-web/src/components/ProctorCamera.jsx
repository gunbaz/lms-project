import React, { useRef, useEffect, useState } from 'react';

const ProctorCamera = ({ examId, onViolation, enabled = true }) => {
  const videoRef = useRef(null);
  const [cameraError, setCameraError] = useState(null);
  const [isRecording, setIsRecording] = useState(false);

  useEffect(() => {
    if (!enabled) return;

    let stream = null;

    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 320, height: 240, facingMode: 'user' },
          audio: false
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setIsRecording(true);
      } catch (error) {
        console.error('Kamera hatası:', error);
        setCameraError(error.message);
      }
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <div className="relative">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="w-48 h-36 rounded-lg border-2 border-green-500 object-cover"
          style={{ transform: 'scaleX(-1)' }}
        />
        <div className="absolute top-2 left-2 flex items-center gap-1">
          <div className={`w-3 h-3 rounded-full ${isRecording ? 'bg-red-500 animate-pulse' : 'bg-gray-500'}`} />
          <span className="text-xs text-white bg-black/50 px-1 rounded">
            {isRecording ? 'REC' : 'OFF'}
          </span>
        </div>
        {cameraError && (
          <div className="absolute inset-0 bg-gray-800/90 flex items-center justify-center rounded-lg">
            <span className="text-red-400 text-xs text-center p-2">Kamera açılamadı</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProctorCamera;
