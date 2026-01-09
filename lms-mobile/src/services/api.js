import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Platform kontrolü için
import { Platform } from 'react-native';

// Base URL ayarı
const baseURL = 'http://172.20.10.8:3000/api';

// Backend Base URL (API olmadan)
export const BACKEND_BASE_URL = 'http://172.20.10.8:3000';

// OMR Base URL
export const OMR_BASE_URL = 'http://172.20.10.8:5000/api';

// Axios instance oluştur
const api = axios.create({
  baseURL,
  timeout: 30000, // 30 saniye timeout
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - Token ekle
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('Token alınırken hata:', error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - Hata yönetimi
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Detaylı hata loglama
    if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND' || error.code === 'ETIMEDOUT') {
      console.error('Network error:', {
        code: error.code,
        message: error.message,
        baseURL: baseURL,
      });
    }
    
    if (error.response?.status === 401) {
      // Token geçersizse temizle
      await AsyncStorage.removeItem('token');
    }
    return Promise.reject(error);
  }
);

export default api;

