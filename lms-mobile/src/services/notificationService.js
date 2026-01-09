import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from './api';

const PUSH_TOKEN_KEY = '@push_token';
const NOTIFICATION_SETTINGS_KEY = '@notification_settings';

/**
 * Expo Go'da mı çalışıyor kontrol et
 * Expo Go'da push token alınamaz (SDK 53+)
 */
const isRunningInExpoGo = () => {
  return Constants.appOwnership === 'expo' || Constants.executionEnvironment === 'storeClient';
};

// Bildirim davranışını ayarla
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

/**
 * Push token al (FCM/APNS)
 * NOT: Expo Go SDK 53+ push bildirimleri desteklemiyor
 * Development build gerekli
 * @returns {Promise<string|null>}
 */
export const registerForPushNotificationsAsync = async () => {
  let token = null;

  // Fiziksel cihaz kontrolü
  if (!Device.isDevice) {
    console.log('Push bildirimleri fiziksel cihazda çalışır');
    return null;
  }

  // Android için kanal oluştur (yerel bildirimler için de gerekli)
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Varsayılan',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
      sound: 'default',
    });

    // Sınav bildirimleri için özel kanal
    await Notifications.setNotificationChannelAsync('exams', {
      name: 'Sınav Bildirimleri',
      description: 'Sınav hatırlatmaları ve sonuç bildirimleri',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 500, 250, 500],
      lightColor: '#007AFF',
      sound: 'default',
    });

    // Ders bildirimleri için özel kanal
    await Notifications.setNotificationChannelAsync('courses', {
      name: 'Ders Bildirimleri',
      description: 'Yeni ders içerikleri ve duyurular',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: 'default',
    });

    // Ödev bildirimleri için özel kanal
    await Notifications.setNotificationChannelAsync('assignments', {
      name: 'Ödev Bildirimleri',
      description: 'Yeni ödev ve teslim tarihi hatırlatmaları',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#4CAF50',
      sound: 'default',
    });
  }

  // Mevcut izin durumunu kontrol et
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  // İzin yoksa iste
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.log('Bildirim izni verilmedi');
    return null;
  }

  // Expo Go'da push token alınamaz (SDK 53+)
  // Yerel bildirimler yine de çalışır
  if (isRunningInExpoGo()) {
    console.log('Expo Go tespit edildi - Push token alınmayacak (SDK 53+ kısıtlaması)');
    console.log('Yerel bildirimler aktif, push bildirimleri için development build gerekli');
    return null;
  }

  try {
    // Development build için Expo push token al
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    
    if (!projectId) {
      console.log('ProjectId bulunamadı - Push bildirimleri devre dışı');
      return null;
    }

    const pushTokenResponse = await Notifications.getExpoPushTokenAsync({ projectId });
    
    token = pushTokenResponse.data;
    console.log('Push token alındı:', token);

    // Token'ı yerel depolamaya kaydet
    await AsyncStorage.setItem(PUSH_TOKEN_KEY, token);

    return token;
  } catch (error) {
    console.error('Push token alınırken hata:', error.message);
    return null;
  }
};

/**
 * Push token'ı backend'e kaydet
 * @param {string} token - Push token
 * @param {string} userId - Kullanıcı ID
 * @returns {Promise<boolean>}
 */
export const registerTokenWithBackend = async (token, userId) => {
  if (!token || !userId) {
    return false;
  }

  try {
    await api.post('/push-tokens', {
      token,
      platform: Platform.OS,
      device_name: Device.deviceName || 'Unknown Device',
    });
    
    console.log('Push token backend\'e kaydedildi');
    return true;
  } catch (error) {
    console.error('Push token kaydedilemedi:', error);
    return false;
  }
};

/**
 * Push token'ı backend'den sil
 * @returns {Promise<boolean>}
 */
export const unregisterTokenFromBackend = async () => {
  try {
    const token = await AsyncStorage.getItem(PUSH_TOKEN_KEY);
    
    if (token) {
      await api.delete('/push-tokens', {
        data: { token }
      });
      await AsyncStorage.removeItem(PUSH_TOKEN_KEY);
      console.log('Push token silindi');
    }
    
    return true;
  } catch (error) {
    console.error('Push token silinirken hata:', error);
    return false;
  }
};

/**
 * Kayıtlı push token'ı al
 * @returns {Promise<string|null>}
 */
export const getSavedPushToken = async () => {
  try {
    return await AsyncStorage.getItem(PUSH_TOKEN_KEY);
  } catch (error) {
    console.error('Kayıtlı token alınırken hata:', error);
    return null;
  }
};

/**
 * Yerel bildirim gönder
 * @param {string} title - Bildirim başlığı
 * @param {string} body - Bildirim içeriği
 * @param {object} data - Ek veri
 * @param {string} channelId - Android kanal ID
 */
export const sendLocalNotification = async (title, body, data = {}, channelId = 'default') => {
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data,
      sound: 'default',
    },
    trigger: null, // Hemen gönder
  });
};

/**
 * Zamanlanmış bildirim oluştur
 * @param {string} title - Bildirim başlığı
 * @param {string} body - Bildirim içeriği
 * @param {Date} triggerDate - Tetikleme tarihi
 * @param {object} data - Ek veri
 * @param {string} identifier - Benzersiz tanımlayıcı
 * @returns {Promise<string>} - Bildirim ID
 */
export const scheduleNotification = async (title, body, triggerDate, data = {}, identifier = null) => {
  const trigger = new Date(triggerDate);
  
  // Geçmiş tarih kontrolü
  if (trigger <= new Date()) {
    console.log('Geçmiş tarih için bildirim zamanlanamaz');
    return null;
  }

  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data,
      sound: 'default',
    },
    trigger,
    identifier,
  });

  console.log('Bildirim zamanlandı:', notificationId);
  return notificationId;
};

/**
 * Sınav hatırlatma bildirimi zamanla
 * @param {string} examTitle - Sınav başlığı
 * @param {Date} examDate - Sınav tarihi
 * @param {string} examId - Sınav ID
 * @param {number} minutesBefore - Kaç dakika önce hatırlatılsın
 */
export const scheduleExamReminder = async (examTitle, examDate, examId, minutesBefore = 60) => {
  const reminderDate = new Date(examDate);
  reminderDate.setMinutes(reminderDate.getMinutes() - minutesBefore);

  return await scheduleNotification(
    '📝 Sınav Hatırlatması',
    `"${examTitle}" sınavınız ${minutesBefore} dakika sonra başlayacak!`,
    reminderDate,
    { type: 'exam_reminder', examId },
    `exam_${examId}`
  );
};

/**
 * Yeni ödev bildirimi gönder
 * @param {string} assignmentTitle - Ödev başlığı
 * @param {string} courseName - Ders adı
 * @param {Date} dueDate - Son teslim tarihi
 */
export const sendNewAssignmentNotification = async (assignmentTitle, courseName, dueDate) => {
  const dueDateStr = new Date(dueDate).toLocaleDateString('tr-TR');
  
  await sendLocalNotification(
    '📚 Yeni Ödev',
    `"${courseName}" dersine "${assignmentTitle}" ödevi eklendi. Son tarih: ${dueDateStr}`,
    { type: 'new_assignment', courseName },
    'courses'
  );
};

/**
 * Ödev son teslim tarihi yaklaşma bildirimi zamanla
 * @param {string} assignmentTitle - Ödev başlığı
 * @param {string} courseName - Ders adı
 * @param {Date} dueDate - Son teslim tarihi
 * @param {string} assignmentId - Ödev ID
 * @param {number} hoursBefore - Kaç saat önce hatırlatılsın
 */
export const scheduleAssignmentReminder = async (assignmentTitle, courseName, dueDate, assignmentId, hoursBefore = 24) => {
  const reminderDate = new Date(dueDate);
  reminderDate.setHours(reminderDate.getHours() - hoursBefore);

  // Geçmiş tarih kontrolü
  if (reminderDate <= new Date()) {
    console.log('Hatırlatma tarihi geçmiş, bildirim zamanlanmadı');
    return null;
  }

  return await scheduleNotification(
    '⏰ Ödev Hatırlatması',
    `"${assignmentTitle}" ödevinin teslim tarihi ${hoursBefore} saat sonra dolacak!`,
    reminderDate,
    { type: 'assignment_reminder', assignmentId, courseName },
    `assignment_${assignmentId}`
  );
};

/**
 * Ödev hatırlatma bildirimini iptal et
 * @param {string} assignmentId - Ödev ID
 */
export const cancelAssignmentReminder = async (assignmentId) => {
  try {
    await Notifications.cancelScheduledNotificationAsync(`assignment_${assignmentId}`);
    console.log('Ödev hatırlatması iptal edildi:', assignmentId);
  } catch (error) {
    console.error('Ödev hatırlatması iptal edilirken hata:', error);
  }
};

/**
 * Zamanlanmış bildirimi iptal et
 * @param {string} notificationId - Bildirim ID
 */
export const cancelScheduledNotification = async (notificationId) => {
  await Notifications.cancelScheduledNotificationAsync(notificationId);
  console.log('Bildirim iptal edildi:', notificationId);
};

/**
 * Tüm zamanlanmış bildirimleri iptal et
 */
export const cancelAllScheduledNotifications = async () => {
  await Notifications.cancelAllScheduledNotificationsAsync();
  console.log('Tüm zamanlanmış bildirimler iptal edildi');
};

/**
 * Zamanlanmış bildirimleri listele
 * @returns {Promise<Array>}
 */
export const getScheduledNotifications = async () => {
  return await Notifications.getAllScheduledNotificationsAsync();
};

/**
 * Badge sayısını ayarla
 * @param {number} count - Badge sayısı
 */
export const setBadgeCount = async (count) => {
  await Notifications.setBadgeCountAsync(count);
};

/**
 * Badge sayısını sıfırla
 */
export const clearBadgeCount = async () => {
  await Notifications.setBadgeCountAsync(0);
};

/**
 * Bildirim ayarlarını kaydet
 * @param {object} settings - Ayarlar objesi
 */
export const saveNotificationSettings = async (settings) => {
  try {
    await AsyncStorage.setItem(NOTIFICATION_SETTINGS_KEY, JSON.stringify(settings));
    return true;
  } catch (error) {
    console.error('Bildirim ayarları kaydedilemedi:', error);
    return false;
  }
};

/**
 * Bildirim ayarlarını al
 * @returns {Promise<object>}
 */
export const getNotificationSettings = async () => {
  try {
    const settings = await AsyncStorage.getItem(NOTIFICATION_SETTINGS_KEY);
    return settings ? JSON.parse(settings) : {
      examReminders: true,
      courseUpdates: true,
      announcements: true,
      gradeNotifications: true,
      assignmentNotifications: true,
    };
  } catch (error) {
    console.error('Bildirim ayarları alınamadı:', error);
    return {
      examReminders: true,
      courseUpdates: true,
      announcements: true,
      gradeNotifications: true,
      assignmentNotifications: true,
    };
  }
};

/**
 * Bildirim izin durumunu kontrol et
 * @returns {Promise<boolean>}
 */
export const checkNotificationPermission = async () => {
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted';
};

/**
 * Bildirimin hangi ekrana yönlendirileceğini belirle
 * @param {object} notification - Bildirim objesi
 * @returns {object} - Navigation params
 */
export const getNotificationNavigationTarget = (notification) => {
  const data = notification?.request?.content?.data || notification?.data;

  if (!data || !data.type) {
    return { screen: 'Home' };
  }

  switch (data.type) {
    case 'exam_reminder':
    case 'exam_result':
      return { 
        screen: 'StudentExams', 
        params: { examId: data.examId } 
      };
    
    case 'course_update':
    case 'new_content':
      return { 
        screen: 'StudentCourses', 
        params: { courseId: data.courseId } 
      };
    
    case 'grade_update':
      return { 
        screen: 'StudentGrades', 
        params: { courseId: data.courseId } 
      };
    
    case 'announcement':
      return { 
        screen: 'Announcements', 
        params: { announcementId: data.announcementId } 
      };
    
    case 'new_assignment':
    case 'assignment_reminder':
      return { 
        screen: 'StudentCourses', 
        params: { courseName: data.courseName } 
      };
    
    default:
      return { screen: 'Home' };
  }
};

