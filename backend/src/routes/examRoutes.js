const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const examController = require('../controllers/examController');
const { authenticateToken } = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');

// Proctoring video upload storage
const proctoringStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads/proctoring'));
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const proctoringUpload = multer({ storage: proctoringStorage });

// Herkese açık
router.get('/', examController.getAllExams);
router.get('/course/:courseId', examController.getExamsByCourse);
router.get('/instructor', authenticateToken, requireRole('admin', 'instructor'), examController.getInstructorExams);
router.get('/student/my-exams', authenticateToken, examController.getStudentExams); // Öğrencinin sınavları
router.get('/:id', examController.getExamById);
router.get('/:id/questions', authenticateToken, examController.getExamQuestions); // Sınavın soruları

// Auth gerekli
router.post('/', authenticateToken, requireRole('admin', 'instructor'), examController.createExam);
router.put('/:id', authenticateToken, examController.updateExam);
router.delete('/:id', authenticateToken, examController.deleteExam);

// Sınav soruları yönetimi
router.post('/:id/questions', authenticateToken, requireRole('admin', 'instructor'), examController.addQuestionToExam);
router.delete('/:id/questions/:questionId', authenticateToken, requireRole('admin', 'instructor'), examController.removeQuestionFromExam);

// SEB violation endpoint
router.post('/:id/violations', authenticateToken, examController.recordViolation);

// Sınav gönderme endpoint
router.post('/:id/submit', authenticateToken, examController.submitExam);

// Sınav sonuçları endpoint
router.get('/:id/results', authenticateToken, examController.getExamResults);

// Öğretmen için sınav sonuçları endpoint'leri
router.get('/:examId/submissions', authenticateToken, requireRole('admin', 'instructor'), examController.getExamSubmissions);
router.get('/:examId/submissions/:submissionId', authenticateToken, requireRole('admin', 'instructor'), examController.getSubmissionDetail);
router.put('/:examId/submissions/:submissionId/grade', authenticateToken, requireRole('admin', 'instructor'), examController.updateSubmissionGrade);

// Proctoring video upload endpoint
router.post('/upload-proctoring-video', authenticateToken, proctoringUpload.single('video'), examController.uploadProctoringVideo);

module.exports = router;

