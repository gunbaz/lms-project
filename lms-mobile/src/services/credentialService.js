import AsyncStorage from '@react-native-async-storage/async-storage';

const CREDENTIALS_KEY = 'biometric_credentials';

/**
 * Base64 encoding helper
 * React Native'de btoa/atob mevcut değilse polyfill kullanır
 */
const base64Encode = (str) => {
  try {
    // Web ortamında btoa kullan
    if (typeof btoa !== 'undefined') {
      return btoa(unescape(encodeURIComponent(str)));
    }
    // React Native için polyfill
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
    let output = '';
    let i = 0;
    str = unescape(encodeURIComponent(str));
    while (i < str.length) {
      const a = str.charCodeAt(i++);
      const b = i < str.length ? str.charCodeAt(i++) : 0;
      const c = i < str.length ? str.charCodeAt(i++) : 0;
      const bitmap = (a << 16) | (b << 8) | c;
      output += chars.charAt((bitmap >> 18) & 63);
      output += chars.charAt((bitmap >> 12) & 63);
      output += i - 2 < str.length ? chars.charAt((bitmap >> 6) & 63) : '=';
      output += i - 1 < str.length ? chars.charAt(bitmap & 63) : '=';
    }
    return output;
  } catch (error) {
    console.error('Base64 encoding hatası:', error);
    throw error;
  }
};

/**
 * Base64 decoding helper
 */
const base64Decode = (str) => {
  try {
    // Web ortamında atob kullan
    if (typeof atob !== 'undefined') {
      return decodeURIComponent(escape(atob(str)));
    }
    // React Native için polyfill
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
    let output = '';
    str = str.replace(/[^A-Za-z0-9\+\/\=]/g, '');
    let i = 0;
    while (i < str.length) {
      const enc1 = chars.indexOf(str.charAt(i++));
      const enc2 = chars.indexOf(str.charAt(i++));
      const enc3 = chars.indexOf(str.charAt(i++));
      const enc4 = chars.indexOf(str.charAt(i++));
      const bitmap = (enc1 << 18) | (enc2 << 12) | (enc3 << 6) | enc4;
      if (enc3 !== 64) output += String.fromCharCode((bitmap >> 16) & 255);
      if (enc4 !== 64) output += String.fromCharCode((bitmap >> 8) & 255);
    }
    return decodeURIComponent(escape(output));
  } catch (error) {
    console.error('Base64 decoding hatası:', error);
    throw error;
  }
};

/**
 * Credentials'ı Base64 ile şifreleyip kaydeder
 * Not: Production'da Keychain/Keystore kullanılmalı
 */
export const saveCredentials = async (email, password) => {
  try {
    const credentials = {
      email,
      password,
      timestamp: Date.now(),
    };
    
    // Base64 encoding ile basit şifreleme
    const credentialsString = JSON.stringify(credentials);
    const encoded = base64Encode(credentialsString);
    
    await AsyncStorage.setItem(CREDENTIALS_KEY, encoded);
    return true;
  } catch (error) {
    console.error('Credentials kaydedilirken hata:', error);
    throw error;
  }
};

/**
 * Kayıtlı credentials'ı getirir
 */
export const getCredentials = async () => {
  try {
    const encoded = await AsyncStorage.getItem(CREDENTIALS_KEY);
    
    if (!encoded) {
      return null;
    }
    
    // Base64 decode
    const credentialsString = base64Decode(encoded);
    const credentials = JSON.parse(credentialsString);
    
    return {
      email: credentials.email,
      password: credentials.password,
    };
  } catch (error) {
    console.error('Credentials alınırken hata:', error);
    return null;
  }
};

/**
 * Credentials'ı siler
 */
export const clearCredentials = async () => {
  try {
    await AsyncStorage.removeItem(CREDENTIALS_KEY);
    return true;
  } catch (error) {
    console.error('Credentials silinirken hata:', error);
    throw error;
  }
};

/**
 * Credentials var mı kontrol eder
 */
export const hasCredentials = async () => {
  try {
    const encoded = await AsyncStorage.getItem(CREDENTIALS_KEY);
    return encoded !== null;
  } catch (error) {
    console.error('Credentials kontrol edilirken hata:', error);
    return false;
  }
};

