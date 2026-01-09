import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  TouchableOpacity,
  Switch,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { changeLanguage } from '../i18n';
import { ThemeContext } from '../context/ThemeContext';
import { NotificationContext } from '../context/NotificationContext';
import {
  isBiometricSupported,
  isBiometricEnabled,
  setBiometricEnabled,
} from '../services/biometricService';
import { clearCredentials } from '../services/credentialService';
import {
  sendLocalNotification,
  checkNotificationPermission,
} from '../services/notificationService';

const SettingsScreen = ({ navigation }) => {
  const { t, i18n } = useTranslation();
  const { isDarkMode, toggleTheme, colors } = useContext(ThemeContext);
  const { 
    settings: notificationSettings, 
    updateSettings: updateNotificationSettings,
    permissionGranted,
    requestPermission,
  } = useContext(NotificationContext);
  
  const [selectedLanguage, setSelectedLanguage] = useState(i18n.language);
  const [biometricEnabled, setBiometricEnabledState] = useState(false);
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);

  useEffect(() => {
    loadBiometricSettings();
  }, []);

  const loadBiometricSettings = async () => {
    try {
      const supported = await isBiometricSupported();
      setBiometricSupported(supported);
      
      if (supported) {
        const enabled = await isBiometricEnabled();
        setBiometricEnabledState(enabled);
      }
    } catch (error) {
      console.error('Biyometrik ayarları yüklenirken hata:', error);
    }
  };

  const languages = [
    { code: 'tr', label: t('settings.turkish') },
    { code: 'en', label: t('settings.english') },
    { code: 'de', label: t('settings.german') },
  ];

  const handleLanguageChange = async (languageCode) => {
    try {
      const success = await changeLanguage(languageCode);
      if (success) {
        setSelectedLanguage(languageCode);
        Alert.alert(
          t('settings.languageChanged'),
          '',
          [{ text: t('common.ok') }]
        );
      }
    } catch (error) {
      Alert.alert(
        t('common.error'),
        t('settings.languageChangeError')
      );
    }
  };

  const handleBiometricToggle = async (value) => {
    try {
      await setBiometricEnabled(value);
      setBiometricEnabledState(value);
      
      // Biyometrik kapatılırsa credentials'ı da sil
      if (!value) {
        try {
          await clearCredentials();
        } catch (credError) {
          console.error('Credentials silinirken hata:', credError);
        }
      }
    } catch (error) {
      Alert.alert(
        t('common.error'),
        t('settings.biometricToggleError')
      );
    }
  };

  const handleNotificationSettingToggle = async (key, value) => {
    await updateNotificationSettings({ [key]: value });
  };

  const handleEnableNotifications = async () => {
    const granted = await requestPermission();
    if (!granted) {
      Alert.alert(
        t('common.info'),
        t('settings.notificationPermissionDenied'),
        [{ text: t('common.ok') }]
      );
    }
  };

  const handleSendTestNotification = async () => {
    if (!permissionGranted) {
      Alert.alert(
        t('common.info'),
        t('settings.notificationPermissionDenied'),
        [{ text: t('common.ok') }]
      );
      return;
    }

    try {
      setSendingTest(true);
      await sendLocalNotification(
        '🧪 Test Bildirimi',
        'Push bildirim sistemi başarıyla çalışıyor!',
        { type: 'test' }
      );
      Alert.alert(
        t('common.success'),
        t('settings.testNotificationSent'),
        [{ text: t('common.ok') }]
      );
    } catch (error) {
      Alert.alert(t('common.error'), error.message);
    } finally {
      setSendingTest(false);
    }
  };

  const dynamicStyles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scrollContent: {
      padding: 20,
    },
    section: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 16,
      marginBottom: 20,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: colors.text,
      marginBottom: 16,
    },
    settingRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    settingRowLast: {
      borderBottomWidth: 0,
    },
    settingLabel: {
      fontSize: 16,
      color: colors.text,
      flex: 1,
    },
    settingDescription: {
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 2,
    },
    languageButtons: {
      gap: 12,
    },
    languageButton: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      paddingVertical: 14,
      paddingHorizontal: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    languageButtonSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    languageButtonText: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.text,
    },
    languageButtonTextSelected: {
      color: '#fff',
    },
    enableButton: {
      backgroundColor: colors.primary,
      borderRadius: 8,
      paddingVertical: 12,
      paddingHorizontal: 20,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 8,
    },
    enableButtonText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '600',
    },
    testButton: {
      backgroundColor: colors.success || '#34C759',
      borderRadius: 8,
      paddingVertical: 12,
      paddingHorizontal: 20,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 16,
      flexDirection: 'row',
    },
    testButtonDisabled: {
      backgroundColor: colors.border,
    },
    testButtonText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '600',
      marginLeft: 8,
    },
    permissionStatus: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 8,
      paddingHorizontal: 12,
      backgroundColor: permissionGranted ? '#34C75920' : '#FF3B3020',
      borderRadius: 8,
      marginBottom: 16,
    },
    permissionStatusText: {
      fontSize: 14,
      color: permissionGranted ? '#34C759' : '#FF3B30',
      marginLeft: 8,
    },
  });

  return (
    <ScrollView style={dynamicStyles.container} contentContainerStyle={dynamicStyles.scrollContent}>
      {/* Dil Seçimi */}
      <View style={dynamicStyles.section}>
        <Text style={dynamicStyles.sectionTitle}>{t('settings.language')}</Text>
        <View style={dynamicStyles.languageButtons}>
          {languages.map((lang) => {
            const isSelected = selectedLanguage === lang.code;
            return (
              <TouchableOpacity
                key={lang.code}
                style={[
                  dynamicStyles.languageButton,
                  isSelected && dynamicStyles.languageButtonSelected,
                ]}
                onPress={() => handleLanguageChange(lang.code)}
              >
                <Text
                  style={[
                    dynamicStyles.languageButtonText,
                    isSelected && dynamicStyles.languageButtonTextSelected,
                  ]}
                >
                  {lang.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Dark Mode */}
      <View style={dynamicStyles.section}>
        <Text style={dynamicStyles.sectionTitle}>{t('settings.appearance')}</Text>
        <View style={[dynamicStyles.settingRow, dynamicStyles.settingRowLast]}>
          <Text style={dynamicStyles.settingLabel}>{t('settings.darkMode')}</Text>
          <Switch
            value={isDarkMode}
            onValueChange={toggleTheme}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={isDarkMode ? '#fff' : '#f4f3f4'}
          />
        </View>
      </View>

      {/* Bildirim Ayarları */}
      <View style={dynamicStyles.section}>
        <Text style={dynamicStyles.sectionTitle}>{t('settings.notifications')}</Text>
        
        {/* İzin durumu */}
        <View style={dynamicStyles.permissionStatus}>
          <Text style={{ fontSize: 16 }}>{permissionGranted ? '✅' : '❌'}</Text>
          <Text style={dynamicStyles.permissionStatusText}>
            {permissionGranted 
              ? t('settings.notificationPermission') + ': ✓'
              : t('settings.notificationPermissionDenied')
            }
          </Text>
        </View>

        {!permissionGranted && (
          <TouchableOpacity
            style={dynamicStyles.enableButton}
            onPress={handleEnableNotifications}
          >
            <Text style={dynamicStyles.enableButtonText}>
              {t('settings.enableNotifications')}
            </Text>
          </TouchableOpacity>
        )}

        {permissionGranted && (
          <>
            <View style={dynamicStyles.settingRow}>
              <View style={{ flex: 1 }}>
                <Text style={dynamicStyles.settingLabel}>{t('settings.examReminders')}</Text>
              </View>
              <Switch
                value={notificationSettings.examReminders}
                onValueChange={(value) => handleNotificationSettingToggle('examReminders', value)}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={notificationSettings.examReminders ? '#fff' : '#f4f3f4'}
              />
            </View>

            <View style={dynamicStyles.settingRow}>
              <View style={{ flex: 1 }}>
                <Text style={dynamicStyles.settingLabel}>{t('settings.courseUpdates')}</Text>
              </View>
              <Switch
                value={notificationSettings.courseUpdates}
                onValueChange={(value) => handleNotificationSettingToggle('courseUpdates', value)}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={notificationSettings.courseUpdates ? '#fff' : '#f4f3f4'}
              />
            </View>

            <View style={dynamicStyles.settingRow}>
              <View style={{ flex: 1 }}>
                <Text style={dynamicStyles.settingLabel}>{t('settings.announcements')}</Text>
              </View>
              <Switch
                value={notificationSettings.announcements}
                onValueChange={(value) => handleNotificationSettingToggle('announcements', value)}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={notificationSettings.announcements ? '#fff' : '#f4f3f4'}
              />
            </View>

            <View style={[dynamicStyles.settingRow, dynamicStyles.settingRowLast]}>
              <View style={{ flex: 1 }}>
                <Text style={dynamicStyles.settingLabel}>{t('settings.gradeNotifications')}</Text>
              </View>
              <Switch
                value={notificationSettings.gradeNotifications}
                onValueChange={(value) => handleNotificationSettingToggle('gradeNotifications', value)}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={notificationSettings.gradeNotifications ? '#fff' : '#f4f3f4'}
              />
            </View>

            <TouchableOpacity
              style={[
                dynamicStyles.testButton,
                sendingTest && dynamicStyles.testButtonDisabled,
              ]}
              onPress={handleSendTestNotification}
              disabled={sendingTest}
            >
              {sendingTest ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={{ fontSize: 16 }}>🔔</Text>
              )}
              <Text style={dynamicStyles.testButtonText}>
                {t('settings.testNotification')}
              </Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* Biyometrik Giriş */}
      {biometricSupported && (
        <View style={dynamicStyles.section}>
          <Text style={dynamicStyles.sectionTitle}>{t('settings.security')}</Text>
          <View style={[dynamicStyles.settingRow, dynamicStyles.settingRowLast]}>
            <Text style={dynamicStyles.settingLabel}>{t('settings.biometricLogin')}</Text>
            <Switch
              value={biometricEnabled}
              onValueChange={handleBiometricToggle}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={biometricEnabled ? '#fff' : '#f4f3f4'}
            />
          </View>
        </View>
      )}
    </ScrollView>
  );
};

export default SettingsScreen;
