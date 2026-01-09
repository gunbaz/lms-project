const express = require('express');
const router = express.Router();
const courseController = require('../controllers/courseController');
const { authenticateToken } = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');

// Herkese açık
router.get('/', courseController.getAllCourses);

// Instructor'ın kendi dersleri - /:id'den önce olmalı
router.get('/instructor', authenticateToken, requireRole('admin', 'instructor'), courseController.getInstructorCourses);

// Instructor dashboard istatistikleri
router.get('/instructor/stats', authenticateToken, requireRole('admin', 'instructor'), courseController.getInstructorStats);

router.get('/:id', courseController.getCourseById);

// Auth gerekli
router.post('/', authenticateToken, requireRole('admin', 'instructor'), courseController.createCourse);
router.put('/:id', authenticateToken, courseController.updateCourse);
router.delete('/:id', authenticateToken, courseController.deleteCourse);

module.exports = router;


