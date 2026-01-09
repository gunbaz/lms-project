import axios from 'axios';

// Get API URL - will be set dynamically
let API_BASE_URL = 'http://localhost:3000/api';

// Initialize API URL
if (window.electronAPI) {
  window.electronAPI.getApiUrl().then(url => {
    API_BASE_URL = url;
    api.defaults.baseURL = url;
  });
}

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 200, // 200ms target for performance
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - Add auth token
api.interceptors.request.use(
  async (config) => {
    const token = await window.electronAPI?.getStoreValue('auth_token', null);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - Handle errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Clear token and redirect to login
      await window.electronAPI?.setStoreValue('auth_token', null);
      await window.electronAPI?.setStoreValue('user', null);
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Performance monitoring
const performanceMonitor = {
  startTime: null,
  endTime: null,
  
  start() {
    this.startTime = performance.now();
  },
  
  end() {
    this.endTime = performance.now();
    const duration = this.endTime - this.startTime;
    
    if (duration > 200) {
      console.warn(`API call took ${duration.toFixed(2)}ms (target: 200ms)`);
    }
    
    return duration;
  }
};

// Wrapper for API calls with performance monitoring
const apiCall = async (method, url, data = null, config = {}) => {
  performanceMonitor.start();
  
  try {
    const response = await api.request({
      method,
      url,
      data,
      ...config,
    });
    
    const duration = performanceMonitor.end();
    
    // Log slow requests in development
    if (process.env.NODE_ENV === 'development' && duration > 200) {
      console.warn(`Slow API call: ${method} ${url} - ${duration.toFixed(2)}ms`);
    }
    
    return response;
  } catch (error) {
    performanceMonitor.end();
    throw error;
  }
};

// API methods
export const authAPI = {
  login: async (email, password) => {
    const response = await apiCall('post', '/auth/login', { email, password });
    const { token, user } = response.data;
    
    // Store token and user
    await window.electronAPI?.setStoreValue('auth_token', token);
    await window.electronAPI?.setStoreValue('user', JSON.stringify(user));
    
    return { token, user };
  },
  
  register: async (name, email, password, role) => {
    const response = await apiCall('post', '/auth/register', { name, email, password, role });
    const { token, user } = response.data;
    
    await window.electronAPI?.setStoreValue('auth_token', token);
    await window.electronAPI?.setStoreValue('user', JSON.stringify(user));
    
    return { token, user };
  },
  
  logout: async () => {
    await window.electronAPI?.setStoreValue('auth_token', null);
    await window.electronAPI?.setStoreValue('user', null);
  },
  
  getCurrentUser: async () => {
    const userStr = await window.electronAPI?.getStoreValue('user', null);
    return userStr ? JSON.parse(userStr) : null;
  },
  
  getToken: async () => {
    return await window.electronAPI?.getStoreValue('auth_token', null);
  },
};

export const courseAPI = {
  getAll: async () => {
    const response = await apiCall('get', '/courses');
    return response.data;
  },
  
  getById: async (id) => {
    const response = await apiCall('get', `/courses/${id}`);
    return response.data;
  },
  
  create: async (courseData) => {
    const response = await apiCall('post', '/courses', courseData);
    return response.data;
  },
  
  update: async (id, courseData) => {
    const response = await apiCall('put', `/courses/${id}`, courseData);
    return response.data;
  },
  
  delete: async (id) => {
    const response = await apiCall('delete', `/courses/${id}`);
    return response.data;
  },
};

export const examAPI = {
  getAll: async () => {
    const response = await apiCall('get', '/exams');
    return response.data;
  },
  
  getById: async (id) => {
    const response = await apiCall('get', `/exams/${id}`);
    return response.data;
  },
  
  getQuestions: async (id) => {
    const response = await apiCall('get', `/exams/${id}/questions`);
    return response.data;
  },
  
  submit: async (id, answers, violations = []) => {
    const response = await apiCall('post', `/exams/${id}/submit`, {
      answers,
      violations,
      submittedAt: new Date().toISOString(),
    });
    return response.data;
  },
  
  create: async (examData) => {
    const response = await apiCall('post', '/exams', examData);
    return response.data;
  },
  
  update: async (id, examData) => {
    const response = await apiCall('put', `/exams/${id}`, examData);
    return response.data;
  },

  // Get exam submissions (for instructor/admin)
  getSubmissions: async (id) => {
    const response = await apiCall('get', `/exams/${id}/submissions`);
    return response.data;
  },

  // Get submission detail
  getSubmissionDetail: async (examId, submissionId) => {
    const response = await apiCall('get', `/exams/${examId}/submissions/${submissionId}`);
    return response.data;
  },

  // Update submission grade (manual grading)
  updateSubmissionGrade: async (examId, submissionId, data) => {
    const response = await apiCall('put', `/exams/${examId}/submissions/${submissionId}/grade`, data);
    return response.data;
  },
};

export default api;

