const express = require('express');
const { body } = require('express-validator');
const {
  checkIn,
  checkOut,
  getMyAttendance,
  getAllAttendance,
  getAttendanceSummary,
} = require('../controllers/attendanceController');
const { protect, adminOnly } = require('../middleware/auth');
const validateRequest = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.post(
  '/check-in',
  [
    body('latitude').optional({ nullable: true }).isFloat({ min: -90, max: 90 }),
    body('longitude').optional({ nullable: true }).isFloat({ min: -180, max: 180 }),
    body('notes').optional().trim().isLength({ max: 250 }),
    validateRequest,
  ],
  checkIn
);

router.post(
  '/check-out',
  [
    body('latitude').optional({ nullable: true }).isFloat({ min: -90, max: 90 }),
    body('longitude').optional({ nullable: true }).isFloat({ min: -180, max: 180 }),
    body('notes').optional().trim().isLength({ max: 250 }),
    validateRequest,
  ],
  checkOut
);

router.get('/my', getMyAttendance);
router.get('/all', adminOnly, getAllAttendance);
router.get('/summary', getAttendanceSummary);

module.exports = router;
