import * as LocalAuthentication from 'expo-local-authentication';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BIOMETRIC_ENABLED_KEY = '@biometric_enabled';

/**
 * Cihazın biyometrik kimlik doğrulamayı destekleyip desteklemediğini kontrol et
 * @returns {Promise<boolean>}
 */
export const isBiometricSupported = async () => {
  try {
    const compatible = await LocalAuthentication.hasHardwareAsync();
    if (!compatible) {
      return false;
    }

    const enrolled = await LocalAuthentication.isEnrolledAsync();
    return enrolled;
  } catch (error) {
    console.error('Biyometrik destek kontrolü hatası:', error);
    return false;
  }
};

/**
 * Biyometrik kimlik doğrulama yap
 * @param {string} reason - Kullanıcıya gösterilecek neden
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export const authenticate = async (reason = 'Kimlik doğrulama gerekli') => {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: reason,
      cancelLabel: 'İptal',
      disableDeviceFallback: false,
    });

    return {
      success: result.success,
      error: result.success ? null : 'Biyometrik doğrulama başarısız',
    };
  } catch (error) {
    console.error('Biyometrik doğrulama hatası:', error);
    return {
      success: false,
      error: 'Biyometrik doğrulama sırasında bir hata oluştu',
    };
  }
};

/**
 * Biyometrik türünü al (Face ID, Touch ID, vb.)
 * @returns {Promise<string>}
 */
export const getBiometricType = async () => {
  try {
    const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
    
    if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
      return 'Face ID';
    }
    if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
      return 'Touch ID';
    }
    if (types.includes(LocalAuthentication.AuthenticationType.IRIS)) {
      return 'Iris';
    }
    
    return 'Biometric';
  } catch (error) {
    console.error('Biyometrik türü alınırken hata:', error);
    return 'Biometric';
  }
};

/**
 * Biyometrik girişin aktif olup olmadığını kontrol et
 * @returns {Promise<boolean>}
 */
export const isBiometricEnabled = async () => {
  try {
    const enabled = await AsyncStorage.getItem(BIOMETRIC_ENABLED_KEY);
    return enabled === 'true';
  } catch (error) {
    console.error('Biyometrik ayarı kontrol edilirken hata:', error);
    return false;
  }
};

/**
 * Biyometrik girişi aktif/pasif yap
 * @param {boolean} enabled
 */
export const setBiometricEnabled = async (enabled) => {
  try {
    await AsyncStorage.setItem(BIOMETRIC_ENABLED_KEY, enabled ? 'true' : 'false');
  } catch (error) {
    console.error('Biyometrik ayarı kaydedilirken hata:', error);
    throw error;
  }
};

