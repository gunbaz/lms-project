const express = require('express');
const router = express.Router();
const opticalResultController = require('../controllers/opticalResultController');
const { authenticateToken } = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');

// Auth gerekli
router.post('/', authenticateToken, opticalResultController.submitResult);
router.get('/exam/:examId', authenticateToken, requireRole('admin', 'instructor'), opticalResultController.getResultsByExam);
router.get('/student/:studentId', authenticateToken, opticalResultController.getResultsByStudent);
router.get('/:id', authenticateToken, opticalResultController.getResultById);

module.exports = router;

