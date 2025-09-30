const express = require('express');
const router = express.Router();
const { 
  scanQRCode,
  getAttendanceRecords,
  getAttendanceById,
  correctAttendance,
  deleteAttendance
} = require('../controllers/attendanceController');
const { authenticate, authorize } = require('../middleware/auth');

// Public route for scanning QR code (no authentication required)
router.post('/scan', scanQRCode);

// Protected routes
router.get('/', authenticate, getAttendanceRecords);
router.get('/:id', authenticate, authorize('admin'), getAttendanceById); // Add route to get individual attendance record
router.put('/correct', authenticate, authorize('admin'), correctAttendance);
router.delete('/:id', authenticate, authorize('admin'), deleteAttendance);

module.exports = router;