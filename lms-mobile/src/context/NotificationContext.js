import React, { createContext, useState, useEffect, useRef, useContext } from 'react';
import * as Notifications from 'expo-notifications';
import { AuthContext } from './AuthContext';
import {
  registerForPushNotificationsAsync,
  registerTokenWithBackend,
  unregisterTokenFromBackend,
  getNotificationSettings,
  saveNotificationSettings,
  getNotificationNavigationTarget,
  clearBadgeCount,
  checkNotificationPermission,
} from '../services/notificationService';

export const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const { user, token } = useContext(AuthContext);
  const [expoPushToken, setExpoPushToken] = useState(null);
  const [notification, setNotification] = useState(null);
  const [settings, setSettings] = useState({
    examReminders: true,
    courseUpdates: true,
    announcements: true,
    gradeNotifications: true,
    assignmentNotifications: true,
  });
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [initialized, setInitialized] = useState(false);

  const notificationListener = useRef();
  const responseListener = useRef();
  const navigationRef = useRef();

  // Navigation referansını ayarla
  const setNavigationRef = (ref) => {
    navigationRef.current = ref;
  };

  // Uygulama başladığında bir kez izinleri kontrol et
  useEffect(() => {
    const checkPermissions = async () => {
      const hasPermission = await checkNotificationPermission();
      setPermissionGranted(hasPermission);
    };
    checkPermissions();
  }, []);

  // Kullanıcı giriş yaptığında token al ve kaydet (sadece bir kez)
  useEffect(() => {
    if (user && token && !initialized) {
      initializeNotifications();
      setInitialized(true);
    } else if (!user && !token && initialized) {
      // Kullanıcı çıkış yaptığında
      if (expoPushToken) {
        unregisterTokenFromBackend();
        setExpoPushToken(null);
      }
      setInitialized(false);
    }
  }, [user, token]); // initialized dependency'den çıkarıldı

  // Bildirim listener'larını ayarla
  useEffect(() => {
    // Bildirim geldiğinde (uygulama açıkken)
    notificationListener.current = Notifications.addNotificationReceivedListener((notification) => {
      console.log('Bildirim alındı:', notification);
      setNotification(notification);
    });

    // Kullanıcı bildirime tıkladığında
    responseListener.current = Notifications.addNotificationResponseReceivedListener((response) => {
      console.log('Bildirim yanıtı:', response);
      handleNotificationResponse(response);
    });

    // Ayarları yükle
    loadSettings();

    // Cleanup
    return () => {
      if (notificationListener.current) {
        notificationListener.current.remove();
      }
      if (responseListener.current) {
        responseListener.current.remove();
      }
    };
  }, []);

  // Bildirimleri başlat
  const initializeNotifications = async () => {
    try {
      // Push token al (Expo Go'da null döner, bu normal)
      const pushToken = await registerForPushNotificationsAsync();
      
      // İzin durumunu kontrol et (push token olmasa bile yerel bildirimler için)
      const hasPermission = await checkNotificationPermission();
      setPermissionGranted(hasPermission);
      
      if (pushToken) {
        setExpoPushToken(pushToken);

        // Backend'e kaydet
        if (user?.id) {
          await registerTokenWithBackend(pushToken, user.id);
        }
      }
    } catch (error) {
      console.error('Bildirim başlatma hatası:', error.message);
    }
  };

  // Ayarları yükle
  const loadSettings = async () => {
    const savedSettings = await getNotificationSettings();
    setSettings(savedSettings);
  };

  // Bildirim yanıtını işle (kullanıcı bildirime tıkladığında)
  const handleNotificationResponse = (response) => {
    const target = getNotificationNavigationTarget(response.notification);
    
    // Badge'i temizle
    clearBadgeCount();

    // Navigation
    if (navigationRef.current && target.screen) {
      navigationRef.current.navigate(target.screen, target.params);
    }
  };

  // Ayarları güncelle
  const updateSettings = async (newSettings) => {
    const updatedSettings = { ...settings, ...newSettings };
    setSettings(updatedSettings);
    await saveNotificationSettings(updatedSettings);
    return true;
  };

  // İzin iste
  const requestPermission = async () => {
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      const granted = status === 'granted';
      setPermissionGranted(granted);
      
      if (granted) {
        // Push token almayı dene (Expo Go'da çalışmaz ama yerel bildirimler çalışır)
        const pushToken = await registerForPushNotificationsAsync();
        
        if (pushToken) {
          setExpoPushToken(pushToken);
          if (user?.id) {
            await registerTokenWithBackend(pushToken, user.id);
          }
        }
      }
      
      return granted;
    } catch (error) {
      console.error('İzin isteme hatası:', error.message);
      return false;
    }
  };

  // Son bildirimi temizle
  const clearNotification = () => {
    setNotification(null);
  };

  return (
    <NotificationContext.Provider
      value={{
        expoPushToken,
        notification,
        settings,
        permissionGranted,
        setNavigationRef,
        updateSettings,
        requestPermission,
        clearNotification,
        initializeNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};
