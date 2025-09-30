const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();
const { 
  getAllStudents, 
  getStudentById, 
  createStudent, 
  updateStudent, 
  deleteStudent,
  generateQRCode,
  importStudentsFromExcel,
  downloadTemplate,
  generateAttendanceCards
} = require('../controllers/studentController');
const { authenticate, authorize } = require('../middleware/auth');

// Configure multer for file upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../tmp');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'students-import-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  // Accept only Excel files
  if (file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || 
      file.mimetype === 'application/vnd.ms-excel' ||
      path.extname(file.originalname).toLowerCase() === '.xlsx' ||
      path.extname(file.originalname).toLowerCase() === '.xls') {
    cb(null, true);
  } else {
    cb(new Error('File harus berupa file Excel (.xlsx atau .xls)'), false);
  }
};

const upload = multer({ 
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

// Routes for admin only
router.get('/', authenticate, authorize('admin'), getAllStudents);

// Special routes first (to avoid conflicts with :id parameter)
router.get('/template', authenticate, authorize('admin'), downloadTemplate);
router.post('/import', authenticate, authorize('admin'), upload.single('file'), importStudentsFromExcel);
router.get('/attendance-cards', authenticate, authorize('admin'), generateAttendanceCards);

// Individual student routes (must come after special routes)
router.get('/:id', authenticate, authorize('admin'), getStudentById);
router.get('/:id/qrcode', authenticate, authorize('admin'), generateQRCode);
router.put('/:id', authenticate, authorize('admin'), updateStudent);
router.delete('/:id', authenticate, authorize('admin'), deleteStudent);

// Main routes
router.post('/', authenticate, authorize('admin'), createStudent);

module.exports = router;