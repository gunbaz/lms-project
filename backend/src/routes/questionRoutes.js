const express = require('express');
const router = express.Router();
const questionController = require('../controllers/questionController');
const { authenticateToken } = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');

// Herkese açık (veya auth gerekli, şimdilik auth middleware'leri var)
router.get('/course/:courseId', authenticateToken, questionController.getQuestionsByCourse); // Derse ait sorular
router.get('/random/:courseId', authenticateToken, questionController.getRandomQuestions); // Rastgele sorular
router.get('/exam/:examId', authenticateToken, questionController.getQuestionsByExam); // Sınava ait sorular (eski/yeni)

// Auth gerekli
router.post('/', authenticateToken, requireRole('instructor', 'admin'), questionController.createQuestion);
router.post('/bulk', authenticateToken, requireRole('instructor', 'admin'), questionController.bulkCreateQuestions);
router.put('/:id', authenticateToken, requireRole('instructor', 'admin'), questionController.updateQuestion);
router.delete('/:id', authenticateToken, requireRole('instructor', 'admin'), questionController.deleteQuestion);

module.exports = router;
