const express = require('express');
const router = express.Router();
const { 
  generateReport,
  exportToExcel,
  generateWeeklyReport,
  sendWeeklyReportToStudent
} = require('../controllers/reportController');
const { authenticate, authorize } = require('../middleware/auth');

// Protected routes
router.get('/', authenticate, generateReport);
router.get('/excel', authenticate, authorize('admin'), exportToExcel);

// Weekly report routes (admin only)
router.get('/weekly', authenticate, authorize('admin'), generateWeeklyReport);
router.post('/weekly/send-to-student', authenticate, authorize('admin'), sendWeeklyReportToStudent);

module.exports = router;