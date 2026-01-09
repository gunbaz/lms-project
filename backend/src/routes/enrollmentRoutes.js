const express = require('express');
const router = express.Router();
const enrollmentController = require('../controllers/enrollmentController');
const { authenticateToken } = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');

// Öğrenci rotaları
router.get('/my', authenticateToken, enrollmentController.getMyEnrollments); // Tüm roller için erişilebilir
router.get('/available-courses', authenticateToken, requireRole('student'), enrollmentController.getAvailableCourses);
router.post('/courses/:courseId/enroll', authenticateToken, requireRole('student'), enrollmentController.requestEnrollment);
router.get('/my-enrollments', authenticateToken, requireRole('student'), enrollmentController.getMyEnrollments);
router.delete('/enrollments/:enrollmentId/cancel', authenticateToken, requireRole('student'), enrollmentController.cancelEnrollment);

// Eğitmen rotaları
router.get('/pending', authenticateToken, requireRole('admin', 'instructor'), enrollmentController.getPendingEnrollments);
router.get('/pending/count', authenticateToken, requireRole('admin', 'instructor'), enrollmentController.getPendingCount);
router.get('/courses/:courseId/enrollments', authenticateToken, requireRole('admin', 'instructor'), enrollmentController.getAllEnrollmentsByCourse);
router.put('/enrollments/:enrollmentId/approve', authenticateToken, requireRole('admin', 'instructor'), enrollmentController.approveEnrollment);
router.put('/enrollments/:enrollmentId/reject', authenticateToken, requireRole('admin', 'instructor'), enrollmentController.rejectEnrollment);
router.delete('/enrollments/:enrollmentId/remove', authenticateToken, requireRole('admin', 'instructor'), enrollmentController.removeStudent);

module.exports = router;

