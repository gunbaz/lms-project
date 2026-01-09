const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');
const {
  registerToken,
  unregisterToken,
  getUserTokens,
  sendTestNotification,
  sendBulkNotification,
  getNotificationHistory,
} = require('../controllers/pushNotificationController');

// Push token işlemleri (auth gerekli)
router.post('/', authenticateToken, registerToken);
router.delete('/', authenticateToken, unregisterToken);
router.get('/my-tokens', authenticateToken, getUserTokens);

// Test bildirimi (auth gerekli)
router.post('/test', authenticateToken, sendTestNotification);

// Bildirim geçmişi (auth gerekli)
router.get('/history', authenticateToken, getNotificationHistory);

// Admin işlemleri
router.post('/send', authenticateToken, requireRole('admin', 'instructor'), sendBulkNotification);

module.exports = router;

