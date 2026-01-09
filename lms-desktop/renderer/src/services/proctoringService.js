// Proctoring Service - Webcam, Screen Recording, Face Detection

class ProctoringService {
  constructor() {
    this.webcamStream = null;
    this.screenStream = null;
    this.mediaRecorder = null;
    this.faceDetectionInterval = null;
    this.violations = [];
    this.isRecording = false;
    this.faceApiLoaded = false;
    
    // Face detection configuration
    this.faceDetectionConfig = {
      interval: 2000, // Check every 2 seconds
      minConfidence: 0.5,
      maxPersons: 1, // Alert if more than 1 person detected
    };
  }

  /**
   * Initialize face-api.js models
   */
  async loadFaceApiModels() {
    if (this.faceApiLoaded) {
      return true;
    }

    try {
      // In a real implementation, you would load face-api.js models
      // For now, we'll use a simplified approach
      // const faceapi = require('face-api.js');
      // await faceapi.nets.tinyFaceDetector.loadFromUri('/models');
      
      this.faceApiLoaded = true;
      return true;
    } catch (error) {
      console.error('Error loading face-api models:', error);
      return false;
    }
  }

  /**
   * Request webcam access
   */
  async requestWebcamAccess() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user',
        },
        audio: true,
      });

      this.webcamStream = stream;
      return { success: true, stream };
    } catch (error) {
      console.error('Error accessing webcam:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Request screen sharing
   */
  async requestScreenShare() {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          cursor: 'always',
        },
        audio: false,
      });

      this.screenStream = stream;
      return { success: true, stream };
    } catch (error) {
      console.error('Error accessing screen:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Start recording
   */
  async startRecording(examId, onViolation) {
    if (this.isRecording) {
      return { success: false, error: 'Already recording' };
    }

    try {
      // Request webcam and screen
      const webcamResult = await this.requestWebcamAccess();
      if (!webcamResult.success) {
        return webcamResult;
      }

      const screenResult = await this.requestScreenShare();
      if (!screenResult.success) {
        // Screen share is optional
        console.warn('Screen share not available');
      }

      // Combine streams (simplified - in production use proper stream mixing)
      const combinedStream = webcamResult.stream;
      
      // Create MediaRecorder
      const options = {
        mimeType: 'video/webm;codecs=vp9',
        videoBitsPerSecond: 2500000, // 2.5 Mbps
      };

      this.mediaRecorder = new MediaRecorder(combinedStream, options);
      const chunks = [];

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      this.mediaRecorder.onstop = async () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        await this.uploadRecording(examId, blob);
      };

      this.mediaRecorder.start(10000); // Record in 10-second chunks
      this.isRecording = true;

      // Start face detection
      await this.startFaceDetection(webcamResult.stream, onViolation);

      return { success: true };
    } catch (error) {
      console.error('Error starting recording:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Stop recording
   */
  async stopRecording() {
    if (!this.isRecording) {
      return { success: false, error: 'Not recording' };
    }

    try {
      if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
        this.mediaRecorder.stop();
      }

      // Stop face detection
      this.stopFaceDetection();

      // Stop streams
      if (this.webcamStream) {
        this.webcamStream.getTracks().forEach(track => track.stop());
        this.webcamStream = null;
      }

      if (this.screenStream) {
        this.screenStream.getTracks().forEach(track => track.stop());
        this.screenStream = null;
      }

      this.isRecording = false;
      return { success: true };
    } catch (error) {
      console.error('Error stopping recording:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Start face detection
   */
  async startFaceDetection(videoStream, onViolation) {
    if (!this.faceApiLoaded) {
      await this.loadFaceApiModels();
    }

    const video = document.createElement('video');
    video.srcObject = videoStream;
    video.play();

    this.faceDetectionInterval = setInterval(async () => {
      try {
        // Simplified face detection - in production use face-api.js
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0);

        // Detect faces (simplified - replace with actual face-api.js detection)
        // const detections = await faceapi.detectAllFaces(video, new faceapi.TinyFaceDetectorOptions());
        
        // For now, we'll simulate detection
        // In production, use: const detections = await faceapi.detectAllFaces(video);
        
        // Check for violations
        // if (detections.length > this.faceDetectionConfig.maxPersons) {
        //   const violation = {
        //     type: 'multiple-persons',
        //     timestamp: new Date().toISOString(),
        //     details: { personCount: detections.length },
        //   };
        //   this.violations.push(violation);
        //   if (onViolation) {
        //     onViolation(violation);
        //   }
        // }
        
        // Check for no face detected
        // if (detections.length === 0) {
        //   const violation = {
        //     type: 'no-face-detected',
        //     timestamp: new Date().toISOString(),
        //   };
        //   this.violations.push(violation);
        //   if (onViolation) {
        //     onViolation(violation);
        //   }
        // }
      } catch (error) {
        console.error('Face detection error:', error);
      }
    }, this.faceDetectionConfig.interval);
  }

  /**
   * Stop face detection
   */
  stopFaceDetection() {
    if (this.faceDetectionInterval) {
      clearInterval(this.faceDetectionInterval);
      this.faceDetectionInterval = null;
    }
  }

  /**
   * Upload recording to server
   */
  async uploadRecording(examId, blob) {
    try {
      const formData = new FormData();
      formData.append('video', blob, `exam_${examId}_${Date.now()}.webm`);
      formData.append('examId', examId);

      // Get API URL
      const apiUrl = await window.electronAPI.getApiUrl();
      
      // Upload to backend
      const response = await fetch(`${apiUrl}/exams/${examId}/proctoring/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${await window.electronAPI.getStoreValue('auth_token')}`,
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      return { success: true };
    } catch (error) {
      console.error('Error uploading recording:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Capture photo for ID verification
   */
  async captureIDPhoto() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user',
        },
      });

      const video = document.createElement('video');
      video.srcObject = stream;
      video.play();

      return new Promise((resolve) => {
        video.onloadedmetadata = () => {
          const canvas = document.createElement('canvas');
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(video, 0, 0);

          canvas.toBlob((blob) => {
            stream.getTracks().forEach(track => track.stop());
            resolve({ success: true, blob });
          }, 'image/jpeg', 0.9);
        };
      });
    } catch (error) {
      console.error('Error capturing ID photo:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get violations
   */
  getViolations() {
    return this.violations;
  }

  /**
   * Clear violations
   */
  clearViolations() {
    this.violations = [];
  }
}

// Export singleton instance
export default new ProctoringService();

