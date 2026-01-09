const express = require('express');
const router = express.Router();
const contentController = require('../controllers/contentController');
const { authenticateToken } = require('../middleware/auth');
const { requireRole } = require('../middleware/roleCheck');

// Sections
router.get('/course/:courseId/sections', authenticateToken, contentController.getSectionsByCourse);
router.post('/course/:courseId/sections', authenticateToken, requireRole('admin', 'instructor'), contentController.createSection);
router.put('/sections/:sectionId', authenticateToken, requireRole('admin', 'instructor'), contentController.updateSection);
router.delete('/sections/:sectionId', authenticateToken, requireRole('admin', 'instructor'), contentController.deleteSection);

// Contents
router.get('/sections/:sectionId/contents', authenticateToken, contentController.getContentsBySection);
router.post('/sections/:sectionId/contents', authenticateToken, requireRole('admin', 'instructor'), contentController.createContent);
router.put('/contents/:contentId', authenticateToken, requireRole('admin', 'instructor'), contentController.updateContent);
router.delete('/contents/:contentId', authenticateToken, requireRole('admin', 'instructor'), contentController.deleteContent);

// Notes (Student only)
router.post('/contents/:contentId/notes', authenticateToken, requireRole('student'), contentController.saveNote);
router.get('/contents/:contentId/notes', authenticateToken, requireRole('student'), contentController.getNotesByContent);
router.delete('/notes/:noteId', authenticateToken, requireRole('student'), contentController.deleteNote);

// Downloads (Student only)
router.post('/contents/:contentId/download', authenticateToken, requireRole('student'), contentController.recordDownload);
router.get('/downloads', authenticateToken, requireRole('student'), contentController.getDownloadHistory);

module.exports = router;

