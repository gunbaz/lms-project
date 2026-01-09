import React, { useState, useContext, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { login } from '../services/authService';
import { AuthContext } from '../context/AuthContext';
import { ThemeContext } from '../context/ThemeContext';
import {
  isBiometricSupported,
  isBiometricEnabled,
  authenticate,
  getBiometricType,
} from '../services/biometricService';
import {
  saveCredentials,
  getCredentials,
  hasCredentials,
} from '../services/credentialService';
import Input from '../components/Input';
import Button from '../components/Button';

const LoginScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const { colors } = useContext(ThemeContext);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricType, setBiometricType] = useState('');
  const { login: setAuth } = useContext(AuthContext);

  useEffect(() => {
    checkBiometric();
  }, []);

  const checkBiometric = async () => {
    try {
      const supported = await isBiometricSupported();
      setBiometricSupported(supported);

      if (supported) {
        const enabled = await isBiometricEnabled();
        setBiometricEnabled(enabled);
        const type = await getBiometricType();
        setBiometricType(type);
      }
    } catch (error) {
      console.error('Biyometrik kontrol hatası:', error);
    }
  };

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert(t('common.error'), t('auth.fillAllFields'));
      return;
    }

    setLoading(true);
    try {
      console.log('Login attempt started for:', email);
      console.log('API Base URL:', 'http://172.20.10.8:3000/api');
      
      const { token, user } = await login(email, password);
      
      console.log('Login successful, user:', user?.email);
      
      // Biyometrik aktifse credentials'ı kaydet
      if (biometricEnabled) {
        try {
          await saveCredentials(email, password);
        } catch (credError) {
          console.error('Credentials kaydedilirken hata:', credError);
          // Credentials kaydedilemese bile giriş devam etsin
        }
      }
      
      setAuth(token, user);
    } catch (error) {
      console.error('Login error caught in screen:', error);
      Alert.alert(t('auth.loginError'), String(error));
    } finally {
      setLoading(false);
    }
  };

  // Test API bağlantısı
  const testConnection = async () => {
    try {
      console.log('Testing API connection...');
      const response = await fetch('http://172.20.10.8:3000/api/health');
      const data = await response.json();
      console.log('Health check response:', data);
      Alert.alert('Bağlantı Testi', `Backend'e başarıyla bağlanıldı!\n\nStatus: ${data.status}\nMessage: ${data.message}`);
    } catch (error) {
      console.error('Connection test error:', error);
      Alert.alert('Bağlantı Hatası', `Backend'e bağlanılamadı!\n\nHata: ${error.message}\n\nLütfen:\n1. Backend servisinin çalıştığından emin olun\n2. Telefon ve bilgisayarın aynı Wi-Fi ağında olduğunu kontrol edin\n3. IP adresinin doğru olduğunu kontrol edin (172.20.10.8:3000)`);
    }
  };

  const handleBiometricLogin = async () => {
    try {
      // Önce credentials var mı kontrol et
      const hasCreds = await hasCredentials();
      if (!hasCreds) {
        Alert.alert(
          t('common.error'),
          t('auth.biometricNoCredentials')
        );
        return;
      }

      // Biyometrik doğrulama yap
      const result = await authenticate(t('auth.biometricReason'));

      if (!result.success) {
        Alert.alert(
          t('common.error'),
          result.error || t('auth.biometricFailed')
        );
        return;
      }

      // Credentials'ı al
      const credentials = await getCredentials();
      if (!credentials || !credentials.email || !credentials.password) {
        Alert.alert(
          t('common.error'),
          t('auth.biometricNoCredentials')
        );
        return;
      }

      // Loading göster
      setLoading(true);

      // Otomatik giriş yap
      try {
        const { token, user } = await login(credentials.email, credentials.password);
        setAuth(token, user);
      } catch (loginError) {
        Alert.alert(
          t('auth.loginError'),
          loginError || t('auth.biometricLoginFailed')
        );
      } finally {
        setLoading(false);
      }
    } catch (error) {
      setLoading(false);
      Alert.alert(
        t('common.error'),
        t('auth.biometricFailed')
      );
    }
  };

  const getBiometricButtonText = () => {
    if (biometricType === 'Face ID') {
      return t('auth.loginWithFaceID');
    }
    if (biometricType === 'Touch ID') {
      return t('auth.loginWithTouchID');
    }
    return t('auth.loginWithBiometric');
  };

  const dynamicStyles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      width: '100%',
    },
    title: {
      fontSize: 32,
      fontWeight: 'bold',
      color: colors.text,
      textAlign: 'center',
      marginBottom: 8,
    },
    subtitle: {
      fontSize: 16,
      color: colors.textSecondary,
      textAlign: 'center',
      marginBottom: 32,
    },
    registerLink: {
      flexDirection: 'row',
      justifyContent: 'center',
      marginTop: 20,
    },
    registerText: {
      fontSize: 14,
      color: colors.textSecondary,
    },
    registerLinkText: {
      fontSize: 14,
      color: colors.primary,
      fontWeight: '600',
    },
    biometricButton: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      marginTop: 12,
    },
    biometricButtonText: {
      color: colors.text,
    },
  });

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={dynamicStyles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={dynamicStyles.content}>
          <Text 
            style={dynamicStyles.title}
            accessible={true}
            accessibilityRole="header"
            accessibilityLabel={t('auth.loginTitle')}
          >
            {t('auth.loginTitle')}
          </Text>
          <Text 
            style={dynamicStyles.subtitle}
            accessible={true}
            accessibilityRole="text"
          >
            {t('auth.loginSubtitle')}
          </Text>

          <View style={styles.form}>
            {/* Biyometrik Giriş Butonu */}
            {biometricSupported && biometricEnabled && (
              <Button
                title={getBiometricButtonText()}
                onPress={handleBiometricLogin}
                style={dynamicStyles.biometricButton}
                textStyle={dynamicStyles.biometricButtonText}
                accessibilityLabel={getBiometricButtonText()}
                accessibilityHint={t('auth.biometricReason')}
              />
            )}

            <Input
              label={t('auth.email')}
              value={email}
              onChangeText={setEmail}
              placeholder={t('auth.emailPlaceholder')}
              keyboardType="email-address"
              autoCapitalize="none"
              accessibilityLabel={t('auth.email')}
              accessibilityHint={t('auth.emailPlaceholder')}
            />

            <Input
              label={t('auth.password')}
              value={password}
              onChangeText={setPassword}
              placeholder={t('auth.passwordPlaceholder')}
              secureTextEntry
              accessibilityLabel={t('auth.password')}
              accessibilityHint={t('auth.passwordPlaceholder')}
            />

            <Button
              title={t('auth.login')}
              onPress={handleLogin}
              loading={loading}
              accessibilityLabel={t('auth.login')}
              accessibilityHint={t('auth.loginSubtitle')}
            />

            {/* Test Bağlantısı Butonu - Debug için */}
            <Button
              title="🔍 Backend Bağlantısını Test Et"
              onPress={testConnection}
              style={[dynamicStyles.biometricButton, { marginTop: 12 }]}
              textStyle={dynamicStyles.biometricButtonText}
              accessibilityLabel="Backend bağlantısını test et"
            />

            <View style={dynamicStyles.registerLink}>
              <Text 
                style={dynamicStyles.registerText}
                accessible={true}
                accessibilityRole="text"
              >
                {t('auth.noAccount')}{' '}
              </Text>
              <Text
                style={dynamicStyles.registerLinkText}
                onPress={() => navigation.navigate('Register')}
                accessible={true}
                accessibilityRole="link"
                accessibilityLabel={t('auth.register')}
                accessibilityHint={t('auth.registerSubtitle')}
              >
                {t('auth.register')}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  form: {
    width: '100%',
  },
});

export default LoginScreen;
