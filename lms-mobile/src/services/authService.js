import api from './api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { isBiometricEnabled } from './biometricService';
import { clearCredentials } from './credentialService';

export const login = async (email, password) => {
  try {
    const response = await api.post('/auth/login', {
      email,
      password,
    });

    const { token, user } = response.data;
    
    // Token'ı kaydet
    await AsyncStorage.setItem('token', token);
    await AsyncStorage.setItem('user', JSON.stringify(user));

    return { token, user };
  } catch (error) {
    console.error('Login error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      response: error.response?.data,
      status: error.response?.status,
    });
    
    // Daha detaylı hata mesajları
    if (!error.response) {
      // Network hatası
      if (error.message?.includes('Network Error') || error.code === 'NETWORK_ERROR' || error.code === 'ECONNREFUSED') {
        throw 'Bağlantı hatası. Backend servisine erişilemiyor. Lütfen:\n1. Backend servisinin çalıştığından emin olun\n2. Telefon ve bilgisayarın aynı Wi-Fi ağında olduğunu kontrol edin\n3. IP adresinin doğru olduğunu kontrol edin (172.20.10.13:3000)';
      }
      if (error.code === 'ETIMEDOUT' || error.message?.includes('timeout')) {
        throw 'Bağlantı zaman aşımına uğradı. Lütfen tekrar deneyin.';
      }
      throw 'Bağlantı hatası. İnternet bağlantınızı kontrol edin.';
    }
    
    // HTTP hata kodları
    if (error.response.status === 401) {
      throw 'E-posta veya şifre hatalı.';
    }
    if (error.response.status === 500) {
      throw 'Sunucu hatası. Lütfen daha sonra tekrar deneyin.';
    }
    
    throw error.response?.data?.error || error.message || 'Giriş yapılırken bir hata oluştu';
  }
};

export const register = async (email, password, name, role) => {
  try {
    const response = await api.post('/auth/register', {
      email,
      password,
      name,
      role,
    });

    const { token, user } = response.data;
    
    // Token'ı kaydet
    await AsyncStorage.setItem('token', token);
    await AsyncStorage.setItem('user', JSON.stringify(user));

    return { token, user };
  } catch (error) {
    throw error.response?.data?.error || 'Kayıt olurken bir hata oluştu';
  }
};

export const logout = async () => {
  try {
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('user');
    
    // Biyometrik kapalıysa credentials'ı da sil
    try {
      const biometricEnabled = await isBiometricEnabled();
      if (!biometricEnabled) {
        await clearCredentials();
      }
    } catch (credError) {
      console.error('Credentials kontrol edilirken hata:', credError);
      // Hata olsa bile devam et
    }
  } catch (error) {
    console.error('Logout hatası:', error);
  }
};

export const getToken = async () => {
  try {
    return await AsyncStorage.getItem('token');
  } catch (error) {
    console.error('Token alınırken hata:', error);
    return null;
  }
};

export const getUser = async () => {
  try {
    const userStr = await AsyncStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  } catch (error) {
    console.error('Kullanıcı bilgisi alınırken hata:', error);
    return null;
  }
};

export const clearAuth = async () => {
  try {
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('user');
    
    // Biyometrik kapalıysa credentials'ı da sil
    try {
      const biometricEnabled = await isBiometricEnabled();
      if (!biometricEnabled) {
        await clearCredentials();
      }
    } catch (credError) {
      console.error('Credentials kontrol edilirken hata:', credError);
    }
  } catch (error) {
    console.error('Auth temizlenirken hata:', error);
  }
};

