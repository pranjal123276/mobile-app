const express = require('express');
const { body, param } = require('express-validator');
const {
  applyLeave,
  getMyLeaves,
  getAllLeaves,
  approveLeave,
  rejectLeave,
} = require('../controllers/leaveController');
const { protect, adminOnly } = require('../middleware/auth');
const validateRequest = require('../middleware/validate');
const { LEAVE_TYPES } = require('../utils/constants');

const router = express.Router();

router.use(protect);

router.post(
  '/apply',
  [
    body('leaveType').isIn(LEAVE_TYPES).withMessage('Please select a valid leave type'),
    body('startDate').notEmpty().withMessage('Start date is required').isISO8601().withMessage('Invalid start date'),
    body('endDate').notEmpty().withMessage('End date is required').isISO8601().withMessage('Invalid end date'),
    body('reason')
      .trim()
      .isLength({ min: 5, max: 500 })
      .withMessage('Reason must be between 5 and 500 characters'),
    validateRequest,
  ],
  applyLeave
);

router.get('/my', getMyLeaves);
router.get('/all', adminOnly, getAllLeaves);

router.patch(
  '/:id/approve',
  adminOnly,
  [
    param('id').isMongoId().withMessage('Invalid leave ID'),
    body('adminComment').optional().trim().isLength({ max: 300 }),
    validateRequest,
  ],
  approveLeave
);

router.patch(
  '/:id/reject',
  adminOnly,
  [
    param('id').isMongoId().withMessage('Invalid leave ID'),
    body('adminComment').optional().trim().isLength({ max: 300 }),
    validateRequest,
  ],
  rejectLeave
);

module.exports = router;
