const express = require('express');
const router = express.Router();
const { 
  getAllSettings,
  getSettingByName,
  updateSetting,
  getAttendanceTimes,
  getSchoolIdentity,
  updateSchoolIdentity
} = require('../controllers/settingController');
const { authenticate, authorize } = require('../middleware/auth');

// All routes are protected and require admin role
// Important: More specific routes should come before generic routes
router.get('/', authenticate, authorize('admin'), getAllSettings);
router.get('/attendance-times', authenticate, getAttendanceTimes);
router.get('/school-identity', authenticate, authorize('admin'), getSchoolIdentity);
router.put('/school-identity', authenticate, authorize('admin'), updateSchoolIdentity);
router.get('/:name', authenticate, authorize('admin'), getSettingByName);
router.put('/:name', authenticate, authorize('admin'), updateSetting);

module.exports = router;