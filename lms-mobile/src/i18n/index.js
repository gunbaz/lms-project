import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as Localization from 'expo-localization';
import AsyncStorage from '@react-native-async-storage/async-storage';

import tr from './locales/tr.json';
import en from './locales/en.json';
import de from './locales/de.json';

const LANGUAGE_KEY = '@app_language';

// Desteklenen diller
const resources = {
  tr: { translation: tr },
  en: { translation: en },
  de: { translation: de },
};

// Cihaz dilini al
const getDeviceLanguage = () => {
  const deviceLocale = Localization.locale;
  const languageCode = deviceLocale.split('-')[0];
  
  // Desteklenen diller: tr, en, de
  if (['tr', 'en', 'de'].includes(languageCode)) {
    return languageCode;
  }
  
  // Varsayılan: Türkçe
  return 'tr';
};

// Kaydedilmiş dili yükle
const loadSavedLanguage = async () => {
  try {
    const savedLanguage = await AsyncStorage.getItem(LANGUAGE_KEY);
    if (savedLanguage && ['tr', 'en', 'de'].includes(savedLanguage)) {
      return savedLanguage;
    }
  } catch (error) {
    console.error('Dil yüklenirken hata:', error);
  }
  return null;
};

// Dil değiştir ve kaydet
export const changeLanguage = async (languageCode) => {
  try {
    if (['tr', 'en', 'de'].includes(languageCode)) {
      await AsyncStorage.setItem(LANGUAGE_KEY, languageCode);
      await i18n.changeLanguage(languageCode);
      return true;
    }
    return false;
  } catch (error) {
    console.error('Dil değiştirilirken hata:', error);
    return false;
  }
};

// i18n yapılandırması
i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: 'tr', // Varsayılan dil (async yükleme için)
    fallbackLng: 'tr',
    compatibilityJSON: 'v3',
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
  });

// Kaydedilmiş dili yükle veya cihaz dilini kullan
loadSavedLanguage().then((savedLang) => {
  const language = savedLang || getDeviceLanguage();
  i18n.changeLanguage(language);
});

export default i18n;

