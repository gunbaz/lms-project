import React, { useState, useEffect, useRef } from 'react';
import proctoringService from '../services/proctoringService';

const ProctoringCamera = ({ examId, onViolation }) => {
  const [stream, setStream] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [violations, setViolations] = useState([]);
  const videoRef = useRef(null);

  useEffect(() => {
    const initializeCamera = async () => {
      try {
        const result = await proctoringService.requestWebcamAccess();
        if (result.success) {
          setStream(result.stream);
          if (videoRef.current) {
            videoRef.current.srcObject = result.stream;
          }
        }
      } catch (error) {
        console.error('Error initializing camera:', error);
      }
    };

    initializeCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (stream && onViolation) {
      const handleViolation = (violation) => {
        setViolations(prev => [...prev, violation]);
        onViolation(violation);
      };

      // Start recording
      proctoringService.startRecording(examId, handleViolation).then(result => {
        if (result.success) {
          setIsRecording(true);
        }
      });
    }

    return () => {
      if (isRecording) {
        proctoringService.stopRecording();
      }
    };
  }, [stream, examId, onViolation]);

  return (
    <div className="fixed bottom-4 right-4 w-64 h-48 bg-black rounded-lg overflow-hidden shadow-lg z-40 border-2 border-red-500">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="w-full h-full object-cover"
      />
      
      {isRecording && (
        <div className="absolute top-2 left-2 flex items-center gap-2 bg-red-600 text-white px-2 py-1 rounded text-xs">
          <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span>
          Kayıt
        </div>
      )}
      
      {violations.length > 0 && (
        <div className="absolute top-2 right-2 bg-yellow-500 text-black px-2 py-1 rounded text-xs">
          ⚠️ {violations.length}
        </div>
      )}
    </div>
  );
};

export default ProctoringCamera;

