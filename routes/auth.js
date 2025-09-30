const express = require('express');
const router = express.Router();
const { 
  register, 
  login, 
  getCurrentUser,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  updateCurrentUser
} = require('../controllers/authController');
const { authenticate, authorize } = require('../middleware/auth');

// Public routes
router.post('/register', register);
router.post('/login', login);

// Protected routes
router.get('/me', authenticate, getCurrentUser);
router.put('/me', authenticate, updateCurrentUser);

// Admin routes
router.get('/users', authenticate, authorize('admin'), getAllUsers);
router.get('/users/:id', authenticate, authorize('admin'), getUserById);
router.put('/users/:id', authenticate, authorize('admin'), updateUser);
router.delete('/users/:id', authenticate, authorize('admin'), deleteUser);

module.exports = router;