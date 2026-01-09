const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const courseWeekController = require('../controllers/courseWeekController');
const weekContentController = require('../controllers/weekContentController');
const assignmentController = require('../controllers/assignmentController');
const { authenticateToken } = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');

// Upload klasörlerini oluştur
const uploadsDir = path.join(__dirname, '..', 'uploads');
const pdfsDir = path.join(uploadsDir, 'pdfs');
const submissionsDir = path.join(uploadsDir, 'submissions');

[uploadsDir, pdfsDir, submissionsDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Multer yapılandırması - PDF için
const pdfUpload = multer({
  dest: pdfsDir,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Sadece PDF dosyaları yüklenebilir'), false);
    }
  },
});

// Multer yapılandırması - Video için
const videosDir = path.join(uploadsDir, 'videos');
if (!fs.existsSync(videosDir)) {
  fs.mkdirSync(videosDir, { recursive: true });
}

// Video için custom storage - uzantılı dosya kaydetmek için
const videoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, videosDir);
  },
  filename: (req, file, cb) => {
    // Benzersiz isim + orijinal uzantı
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname) || '.mp4';
    cb(null, uniqueSuffix + ext);
  }
});

const videoUpload = multer({
  storage: videoStorage,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB
  },
  fileFilter: (req, file, cb) => {
    const allowedMimeTypes = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm'];
    if (allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Sadece MP4, MOV, AVI, WEBM formatları desteklenir'), false);
    }
  },
});

// Ödev teslimi için custom storage - uzantılı dosya kaydetmek için
const submissionStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, submissionsDir);
  },
  filename: (req, file, cb) => {
    // Benzersiz isim + orijinal uzantı
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname) || '.pdf';
    cb(null, uniqueSuffix + ext);
  }
});

// Multer yapılandırması - Ödev teslimi için (PDF ve ZIP destekli)
const submissionUpload = multer({
  storage: submissionStorage,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20MB
  },
  fileFilter: (req, file, cb) => {
    const allowedMimeTypes = [
      'application/pdf',
      'application/zip',
      'application/x-zip-compressed'
    ];
    if (allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Sadece PDF ve ZIP dosyaları yüklenebilir'), false);
    }
  },
});

// Haftalar
router.get('/courses/:courseId/weeks', authenticateToken, courseWeekController.getWeeksByCourse);
router.post('/courses/:courseId/weeks/init', authenticateToken, requireRole('admin', 'instructor'), courseWeekController.createWeeksForCourse);

// İçerikler
router.get('/weeks/:weekId/contents', authenticateToken, weekContentController.getContentsByWeek);
router.post('/weeks/:weekId/contents/pdf', authenticateToken, requireRole('admin', 'instructor'), pdfUpload.single('pdf'), weekContentController.addPDF);
router.post('/weeks/:weekId/contents/video', authenticateToken, requireRole('admin', 'instructor'), videoUpload.single('video'), weekContentController.addVideo);
router.post('/weeks/:weekId/contents/youtube', authenticateToken, requireRole('admin', 'instructor'), weekContentController.addYouTube);
router.delete('/contents/:contentId', authenticateToken, requireRole('admin', 'instructor'), weekContentController.deleteContent);

// Ödevler
router.get('/weeks/:weekId/assignments', authenticateToken, assignmentController.getAssignmentsByWeek);
router.post('/weeks/:weekId/assignments', authenticateToken, requireRole('admin', 'instructor'), assignmentController.createAssignment);
router.delete('/assignments/:assignmentId', authenticateToken, requireRole('admin', 'instructor'), assignmentController.deleteAssignment);

// Ödev teslimleri
router.post('/assignments/:assignmentId/submit', authenticateToken, requireRole('student'), submissionUpload.single('file'), assignmentController.submitAssignment);
router.get('/assignments/:assignmentId/submissions', authenticateToken, requireRole('admin', 'instructor'), assignmentController.getSubmissions);
router.get('/assignments/:assignmentId/my-submission', authenticateToken, requireRole('student'), assignmentController.getMySubmission);

module.exports = router;

