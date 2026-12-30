const express = require('express');
const { body } = require('express-validator');
const {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const validateRequest = require('../middleware/validate');
const { DEPARTMENTS } = require('../utils/constants');

const router = express.Router();

router.post(
  '/register',
  [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Full name is required')
      .isLength({ min: 2, max: 80 })
      .withMessage('Full name must be between 2 and 80 characters'),
    body('email').trim().isEmail().withMessage('Please enter a valid email address').normalizeEmail(),
    body('phone').trim().notEmpty().withMessage('Phone number is required').isLength({ min: 7, max: 20 }).withMessage('Enter a valid phone number'),
    body('department').trim().isIn(DEPARTMENTS).withMessage('Please select a valid department'),
    body('designation').trim().notEmpty().withMessage('Designation is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    validateRequest,
  ],
  register
);

router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Please enter a valid email address').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
    validateRequest,
  ],
  login
);

router.get('/me', protect, getMe);

router.put(
  '/profile',
  protect,
  [
    body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'),
    body('phone').optional().trim().isLength({ min: 7, max: 20 }).withMessage('Enter a valid phone number'),
    body('address').optional().trim().isLength({ max: 250 }).withMessage('Address too long'),
    validateRequest,
  ],
  updateProfile
);

router.patch(
  '/change-password',
  protect,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
    validateRequest,
  ],
  changePassword
);

router.post(
  '/forgot-password',
  [
    body('email').trim().isEmail().withMessage('Please enter a valid email address').normalizeEmail(),
    validateRequest,
  ],
  forgotPassword
);

router.post(
  '/reset-password',
  [
    body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('resetCode').trim().notEmpty().withMessage('Reset code is required'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
    validateRequest,
  ],
  resetPassword
);

module.exports = router;
