const mongoose = require('mongoose');
const { LEAVE_TYPES, LEAVE_STATUSES } = require('../utils/constants');

const leaveSchema = new mongoose.Schema(
  {
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Employee reference is required'],
    },
    leaveType: {
      type: String,
      enum: {
        values: LEAVE_TYPES,
        message: 'Invalid leave type',
      },
      required: [true, 'Leave type is required'],
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
    },
    totalDays: {
      type: Number,
      required: true,
      min: [1, 'Leave must be at least 1 day'],
    },
    reason: {
      type: String,
      required: [true, 'Reason is required'],
      trim: true,
      minlength: [5, 'Please provide a reason of at least 5 characters'],
      maxlength: [500, 'Reason cannot exceed 500 characters'],
    },
    status: {
      type: String,
      enum: LEAVE_STATUSES,
      default: 'Pending',
    },
    adminComment: {
      type: String,
      default: '',
      trim: true,
      maxlength: [300, 'Admin comment cannot exceed 300 characters'],
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    appliedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

leaveSchema.index({ employeeId: 1, status: 1 });
leaveSchema.index({ employeeId: 1, startDate: 1, endDate: 1 });
leaveSchema.index({ appliedAt: -1 });

module.exports = mongoose.model('Leave', leaveSchema);
