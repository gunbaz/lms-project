const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');
const {
  getDashboard,
  getCourses,
  getExams,
  getGrades,
  getProfile
} = require('../controllers/studentController');

// Tüm route'lar auth ve student rolü gerektirir
router.use(authenticateToken);
router.use(requireRole('student'));

// Dashboard
router.get('/dashboard', getDashboard);

// Kayıtlı dersler
router.get('/courses', getCourses);

// Sınavlar ve notlar
router.get('/exams', getExams);

// Not defteri / Transkript
router.get('/grades', getGrades);

// Profil
router.get('/profile', getProfile);

module.exports = router;

