const pool = require('../config/db');
const { Expo } = require('expo-server-sdk');

// Expo SDK instance
const expo = new Expo();

/**
 * Push token kaydet veya güncelle
 */
const registerToken = async (req, res) => {
  try {
    const { token, platform, device_name } = req.body;
    const userId = req.user.id;

    if (!token) {
      return res.status(400).json({ error: 'Push token gerekli' });
    }

    // Token formatını kontrol et
    if (!Expo.isExpoPushToken(token)) {
      return res.status(400).json({ error: 'Geçersiz Expo push token' });
    }

    // Mevcut token'ı kontrol et
    const existingToken = await pool.query(
      'SELECT * FROM push_tokens WHERE token = $1',
      [token]
    );

    if (existingToken.rows.length > 0) {
      // Token varsa güncelle
      await pool.query(
        `UPDATE push_tokens 
         SET user_id = $1, platform = $2, device_name = $3, updated_at = CURRENT_TIMESTAMP, is_active = true
         WHERE token = $4`,
        [userId, platform, device_name, token]
      );
    } else {
      // Yeni token ekle
      await pool.query(
        `INSERT INTO push_tokens (user_id, token, platform, device_name)
         VALUES ($1, $2, $3, $4)`,
        [userId, token, platform, device_name]
      );
    }

    res.json({ message: 'Push token kaydedildi', success: true });
  } catch (error) {
    console.error('Push token kayıt hatası:', error);
    res.status(500).json({ error: 'Push token kaydedilemedi' });
  }
};

/**
 * Push token sil
 */
const unregisterToken = async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ error: 'Push token gerekli' });
    }

    await pool.query(
      'UPDATE push_tokens SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE token = $1',
      [token]
    );

    res.json({ message: 'Push token silindi', success: true });
  } catch (error) {
    console.error('Push token silme hatası:', error);
    res.status(500).json({ error: 'Push token silinemedi' });
  }
};

/**
 * Kullanıcının tüm token'larını al
 */
const getUserTokens = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      'SELECT id, platform, device_name, created_at FROM push_tokens WHERE user_id = $1 AND is_active = true',
      [userId]
    );

    res.json({ tokens: result.rows });
  } catch (error) {
    console.error('Token listesi hatası:', error);
    res.status(500).json({ error: 'Token listesi alınamadı' });
  }
};

/**
 * Tek kullanıcıya bildirim gönder
 */
const sendNotificationToUser = async (userId, title, body, data = {}) => {
  try {
    // Kullanıcının aktif token'larını al
    const result = await pool.query(
      'SELECT token FROM push_tokens WHERE user_id = $1 AND is_active = true',
      [userId]
    );

    if (result.rows.length === 0) {
      console.log(`Kullanıcı ${userId} için aktif token bulunamadı`);
      return { success: false, error: 'Token bulunamadı' };
    }

    const messages = [];

    for (const row of result.rows) {
      if (!Expo.isExpoPushToken(row.token)) {
        console.log(`Geçersiz token: ${row.token}`);
        continue;
      }

      messages.push({
        to: row.token,
        sound: 'default',
        title,
        body,
        data,
        priority: 'high',
      });
    }

    if (messages.length === 0) {
      return { success: false, error: 'Gönderilecek mesaj yok' };
    }

    // Mesajları chunk'lara böl
    const chunks = expo.chunkPushNotifications(messages);
    const tickets = [];

    for (const chunk of chunks) {
      try {
        const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
        tickets.push(...ticketChunk);
      } catch (error) {
        console.error('Chunk gönderme hatası:', error);
      }
    }

    // Başarısız token'ları deaktif et
    for (let i = 0; i < tickets.length; i++) {
      if (tickets[i].status === 'error') {
        if (tickets[i].details?.error === 'DeviceNotRegistered') {
          await pool.query(
            'UPDATE push_tokens SET is_active = false WHERE token = $1',
            [messages[i].to]
          );
        }
      }
    }

    return { success: true, tickets };
  } catch (error) {
    console.error('Bildirim gönderme hatası:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Çoklu kullanıcıya bildirim gönder
 */
const sendNotificationToUsers = async (userIds, title, body, data = {}) => {
  const results = [];

  for (const userId of userIds) {
    const result = await sendNotificationToUser(userId, title, body, data);
    results.push({ userId, ...result });
  }

  return results;
};

/**
 * Belirli bir role sahip tüm kullanıcılara bildirim gönder
 */
const sendNotificationToRole = async (role, title, body, data = {}) => {
  try {
    const result = await pool.query(
      `SELECT DISTINCT pt.user_id 
       FROM push_tokens pt
       JOIN users u ON pt.user_id = u.id
       WHERE u.role = $1 AND pt.is_active = true`,
      [role]
    );

    const userIds = result.rows.map(row => row.user_id);
    return await sendNotificationToUsers(userIds, title, body, data);
  } catch (error) {
    console.error('Role bildirim hatası:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Bir derse kayıtlı tüm öğrencilere bildirim gönder
 */
const sendNotificationToCourseStudents = async (courseId, title, body, data = {}) => {
  try {
    const result = await pool.query(
      `SELECT DISTINCT pt.user_id 
       FROM push_tokens pt
       JOIN student_courses sc ON pt.user_id = sc.student_id
       WHERE sc.course_id = $1 AND pt.is_active = true`,
      [courseId]
    );

    const userIds = result.rows.map(row => row.user_id);
    return await sendNotificationToUsers(userIds, title, body, { ...data, courseId });
  } catch (error) {
    console.error('Ders bildirim hatası:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Test bildirimi gönder (Admin için)
 */
const sendTestNotification = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await sendNotificationToUser(
      userId,
      '🧪 Test Bildirimi',
      'Push bildirim sistemi başarıyla çalışıyor!',
      { type: 'test', timestamp: new Date().toISOString() }
    );

    if (result.success) {
      res.json({ message: 'Test bildirimi gönderildi', tickets: result.tickets });
    } else {
      res.status(400).json({ error: result.error });
    }
  } catch (error) {
    console.error('Test bildirimi hatası:', error);
    res.status(500).json({ error: 'Test bildirimi gönderilemedi' });
  }
};

/**
 * Toplu bildirim gönder (Admin için)
 */
const sendBulkNotification = async (req, res) => {
  try {
    const { title, body, data, target_type, target_id } = req.body;

    if (!title || !body) {
      return res.status(400).json({ error: 'Başlık ve içerik gerekli' });
    }

    let result;

    switch (target_type) {
      case 'all':
        // Tüm aktif kullanıcılara gönder
        const allUsers = await pool.query(
          'SELECT DISTINCT user_id FROM push_tokens WHERE is_active = true'
        );
        const allUserIds = allUsers.rows.map(row => row.user_id);
        result = await sendNotificationToUsers(allUserIds, title, body, data || {});
        break;

      case 'role':
        // Belirli role gönder
        if (!target_id) {
          return res.status(400).json({ error: 'Rol belirtilmeli' });
        }
        result = await sendNotificationToRole(target_id, title, body, data || {});
        break;

      case 'course':
        // Ders öğrencilerine gönder
        if (!target_id) {
          return res.status(400).json({ error: 'Ders ID belirtilmeli' });
        }
        result = await sendNotificationToCourseStudents(target_id, title, body, data || {});
        break;

      case 'user':
        // Tek kullanıcıya gönder
        if (!target_id) {
          return res.status(400).json({ error: 'Kullanıcı ID belirtilmeli' });
        }
        result = await sendNotificationToUser(target_id, title, body, data || {});
        break;

      default:
        return res.status(400).json({ error: 'Geçersiz hedef türü' });
    }

    res.json({ message: 'Bildirimler gönderildi', result });
  } catch (error) {
    console.error('Toplu bildirim hatası:', error);
    res.status(500).json({ error: 'Bildirimler gönderilemedi' });
  }
};

/**
 * Bildirim geçmişini kaydet
 */
const logNotification = async (userId, title, body, data, status) => {
  try {
    await pool.query(
      `INSERT INTO notification_logs (user_id, title, body, data, status)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, title, body, JSON.stringify(data), status]
    );
  } catch (error) {
    console.error('Bildirim log hatası:', error);
  }
};

/**
 * Kullanıcının bildirim geçmişini al
 */
const getNotificationHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 50, offset = 0 } = req.query;

    const result = await pool.query(
      `SELECT id, title, body, data, status, created_at
       FROM notification_logs
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    res.json({ notifications: result.rows });
  } catch (error) {
    console.error('Bildirim geçmişi hatası:', error);
    res.status(500).json({ error: 'Bildirim geçmişi alınamadı' });
  }
};

module.exports = {
  registerToken,
  unregisterToken,
  getUserTokens,
  sendNotificationToUser,
  sendNotificationToUsers,
  sendNotificationToRole,
  sendNotificationToCourseStudents,
  sendTestNotification,
  sendBulkNotification,
  getNotificationHistory,
  logNotification,
};

