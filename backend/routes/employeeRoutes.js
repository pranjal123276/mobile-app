const express = require('express');
const { body, param } = require('express-validator');
const {
  getEmployees,
  getEmployeeById,
  updateEmployee,
  updateEmployeeStatus,
  approveEmployee,
  deleteEmployee,
} = require('../controllers/employeeController');
const { protect, adminOnly } = require('../middleware/auth');
const validateRequest = require('../middleware/validate');
const { DEPARTMENTS, USER_STATUSES } = require('../utils/constants');

const router = express.Router();

router.use(protect);

router.get('/', adminOnly, getEmployees);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid employee ID'), validateRequest],
  getEmployeeById
);

router.put(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid employee ID'),
    body('name').optional().trim().isLength({ min: 2, max: 80 }),
    body('phone').optional().trim().isLength({ min: 7, max: 20 }),
    body('department').optional().isIn(DEPARTMENTS).withMessage('Invalid department'),
    body('status').optional().isIn(USER_STATUSES).withMessage('Invalid status'),
    validateRequest,
  ],
  updateEmployee
);

router.patch(
  '/:id/status',
  adminOnly,
  [
    param('id').isMongoId().withMessage('Invalid employee ID'),
    body('status').isIn(USER_STATUSES).withMessage('Invalid employee status'),
    validateRequest,
  ],
  updateEmployeeStatus
);

router.patch(
  '/:id/approve',
  adminOnly,
  [
    param('id').isMongoId().withMessage('Invalid employee ID'),
    body('action').optional().isIn(['approve', 'reject']).withMessage('Action must be approve or reject'),
    validateRequest,
  ],
  approveEmployee
);

router.delete(
  '/:id',
  adminOnly,
  [param('id').isMongoId().withMessage('Invalid employee ID'), validateRequest],
  deleteEmployee
);

module.exports = router;
