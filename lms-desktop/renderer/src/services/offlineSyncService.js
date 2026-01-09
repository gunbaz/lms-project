// Offline Synchronization Service

class OfflineSyncService {
  constructor() {
    this.syncQueue = [];
    this.isOnline = navigator.onLine;
    this.syncInterval = null;
    this.syncInProgress = false;
    
    // Listen for online/offline events
    window.addEventListener('online', () => {
      this.isOnline = true;
      this.startSync();
    });
    
    window.addEventListener('offline', () => {
      this.isOnline = false;
    });
  }

  /**
   * Initialize offline sync
   */
  async initialize() {
    // Load sync queue from local storage
    const savedQueue = await window.electronAPI.getStoreValue('syncQueue', '[]');
    this.syncQueue = JSON.parse(savedQueue);
    
    // Start periodic sync
    this.startSync();
  }

  /**
   * Add item to sync queue
   */
  async addToQueue(action, data) {
    const queueItem = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      action,
      data,
      timestamp: new Date().toISOString(),
      retries: 0,
    };
    
    this.syncQueue.push(queueItem);
    await this.saveQueue();
    
    // Try to sync immediately if online
    if (this.isOnline) {
      this.startSync();
    }
  }

  /**
   * Save queue to local storage
   */
  async saveQueue() {
    await window.electronAPI.setStoreValue('syncQueue', JSON.stringify(this.syncQueue));
  }

  /**
   * Start sync process
   */
  async startSync() {
    if (!this.isOnline || this.syncInProgress || this.syncQueue.length === 0) {
      return;
    }

    this.syncInProgress = true;

    try {
      const itemsToSync = [...this.syncQueue];
      
      for (const item of itemsToSync) {
        try {
          await this.syncItem(item);
          
          // Remove from queue on success
          this.syncQueue = this.syncQueue.filter(q => q.id !== item.id);
        } catch (error) {
          console.error('Sync error for item:', item, error);
          
          // Increment retry count
          item.retries++;
          
          // Remove if max retries reached
          if (item.retries >= 5) {
            this.syncQueue = this.syncQueue.filter(q => q.id !== item.id);
            console.error('Max retries reached for item:', item);
          }
        }
      }
      
      await this.saveQueue();
    } catch (error) {
      console.error('Sync process error:', error);
    } finally {
      this.syncInProgress = false;
    }
  }

  /**
   * Sync individual item
   */
  async syncItem(item) {
    const { action, data } = item;
    
    // Import API dynamically to avoid circular dependencies
    const { examAPI, courseAPI } = await import('./api.js');
    
    switch (action) {
      case 'submit-exam':
        await examAPI.submit(data.examId, data.answers, data.violations);
        break;
        
      case 'update-progress':
        // Update course progress
        // await courseAPI.updateProgress(data.courseId, data.progress);
        break;
        
      case 'upload-assignment':
        // Upload assignment
        // await assignmentAPI.upload(data.assignmentId, data.file);
        break;
        
      default:
        console.warn('Unknown sync action:', action);
    }
  }

  /**
   * Get sync status
   */
  getStatus() {
    return {
      isOnline: this.isOnline,
      queueLength: this.syncQueue.length,
      syncInProgress: this.syncInProgress,
    };
  }

  /**
   * Clear sync queue
   */
  async clearQueue() {
    this.syncQueue = [];
    await this.saveQueue();
  }

  /**
   * Cache data for offline access
   */
  async cacheData(key, data) {
    const cacheKey = `cache_${key}`;
    await window.electronAPI.setStoreValue(cacheKey, JSON.stringify({
      data,
      timestamp: new Date().toISOString(),
    }));
  }

  /**
   * Get cached data
   */
  async getCachedData(key) {
    const cacheKey = `cache_${key}`;
    const cached = await window.electronAPI.getStoreValue(cacheKey, null);
    
    if (cached) {
      const parsed = JSON.parse(cached);
      return parsed.data;
    }
    
    return null;
  }

  /**
   * Download and cache course content
   */
  async downloadCourseContent(courseId, content) {
    try {
      // Create course directory
      const downloadsPath = await window.electronAPI.getStoreValue('downloadsPath', null);
      const os = await import('os');
      const homeDir = os.homedir();
      const coursePath = downloadsPath 
        ? `${downloadsPath}/courses/${courseId}`
        : `${homeDir}/Documents/LMS/courses/${courseId}`;
      
      await window.electronAPI.mkdir(coursePath);
      
      // Download files
      for (const item of content) {
        if (item.type === 'video' || item.type === 'pdf' || item.type === 'file') {
          const filePath = `${coursePath}/${item.filename || item.id}`;
          await window.electronAPI.downloadFile(item.url, filePath);
        }
      }
      
      // Cache metadata
      await this.cacheData(`course_${courseId}`, content);
      
      return { success: true, path: coursePath };
    } catch (error) {
      console.error('Error downloading course content:', error);
      return { success: false, error: error.message };
    }
  }
}

// Export singleton instance
export default new OfflineSyncService();

