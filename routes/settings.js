const express = require('express');
const router = express.Router();
const { 
  getAllSettings,
  getSettingByName,
  updateSetting,
  getAttendanceTimes
} = require('../controllers/settingController');
const { authenticate, authorize } = require('../middleware/auth');

// All routes are protected and require admin role
router.get('/', authenticate, authorize('admin'), getAllSettings);
router.get('/attendance-times', authenticate, getAttendanceTimes);
router.get('/:name', authenticate, authorize('admin'), getSettingByName);
router.put('/:name', authenticate, authorize('admin'), updateSetting);

module.exports = router;