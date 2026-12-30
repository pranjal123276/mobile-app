const Leave = require('../models/Leave');
const User = require('../models/User');
const { LEAVE_TYPE_TO_BALANCE_KEY } = require('../utils/constants');
const { calculateDaysInclusive, normalizeDayStart, normalizeDayEnd } = require('../utils/dateUtils');

// @desc    Apply for leave
// @route   POST /api/leaves/apply
// @access  Private
const applyLeave = async (req, res, next) => {
  try {
    const { leaveType, startDate, endDate, reason } = req.body;

    const start = normalizeDayStart(startDate);
    const end = normalizeDayEnd(endDate);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide valid start and end dates.',
      });
    }

    if (end < start) {
      return res.status(400).json({
        success: false,
        message: 'End date cannot be earlier than start date.',
      });
    }

    const totalDays = calculateDaysInclusive(start, end);
    if (totalDays < 1) {
      return res.status(400).json({
        success: false,
        message: 'Leave duration must be at least 1 day.',
      });
    }

    // Prevent overlapping Pending or Approved leave applications
    const overlapping = await Leave.findOne({
      employeeId: req.user._id,
      status: { $in: ['Pending', 'Approved'] },
      startDate: { $lte: end },
      endDate: { $gte: start },
    });

    if (overlapping) {
      return res.status(409).json({
        success: false,
        message: 'You already have a pending or approved leave overlapping with these dates.',
      });
    }

    // Verify sufficient leave balance (Unpaid Leave is flexible)
    const balanceKey = LEAVE_TYPE_TO_BALANCE_KEY[leaveType];
    const currentBalance = req.user.leaveBalance?.[balanceKey] ?? 0;

    if (leaveType !== 'Unpaid Leave' && totalDays > currentBalance) {
      return res.status(400).json({
        success: false,
        message: `Insufficient ${leaveType} balance. Available: ${currentBalance} day(s), Requested: ${totalDays} day(s).`,
      });
    }

    const leave = await Leave.create({
      employeeId: req.user._id,
      leaveType,
      startDate: start,
      endDate: end,
      totalDays,
      reason: reason.trim(),
      status: 'Pending',
      appliedAt: new Date(),
    });

    return res.status(201).json({
      success: true,
      message: `Leave application submitted for ${totalDays} day(s).`,
      data: { leave },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get logged-in employee's leave applications and balance
// @route   GET /api/leaves/my
// @access  Private
const getMyLeaves = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = { employeeId: req.user._id };
    if (status && status !== 'All') {
      filter.status = status;
    }

    const [leaves, allMyLeaves, freshUser] = await Promise.all([
      Leave.find(filter)
        .populate('reviewedBy', 'name employeeId')
        .sort({ appliedAt: -1 }),
      Leave.find({ employeeId: req.user._id }).select('status'),
      User.findById(req.user._id).select('leaveBalance'),
    ]);

    const counts = {
      all: allMyLeaves.length,
      pending: allMyLeaves.filter((l) => l.status === 'Pending').length,
      approved: allMyLeaves.filter((l) => l.status === 'Approved').length,
      rejected: allMyLeaves.filter((l) => l.status === 'Rejected').length,
    };

    return res.status(200).json({
      success: true,
      data: {
        leaves,
        leaveBalance: freshUser?.leaveBalance || req.user.leaveBalance,
        counts,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Admin: Get all leave applications with filters
// @route   GET /api/leaves/all
// @access  Private (Admin)
const getAllLeaves = async (req, res, next) => {
  try {
    const { status, employeeId, leaveType, department } = req.query;

    const filter = {};
    if (status && status !== 'All') {
      filter.status = status;
    }
    if (leaveType && leaveType !== 'All') {
      filter.leaveType = leaveType;
    }

    if (department && department !== 'All') {
      const deptUsers = await User.find({ department }).select('_id');
      const ids = deptUsers.map((u) => u._id);
      if (employeeId) {
        if (!ids.some((id) => id.toString() === employeeId)) {
          return res.status(200).json({
            success: true,
            data: { leaves: [], counts: { all: 0, pending: 0, approved: 0, rejected: 0 } },
          });
        }
        filter.employeeId = employeeId;
      } else {
        filter.employeeId = { $in: ids };
      }
    } else if (employeeId && employeeId !== 'All') {
      filter.employeeId = employeeId;
    }

    const [leaves, allStatuses] = await Promise.all([
      Leave.find(filter)
        .populate('employeeId', 'name employeeId email department designation leaveBalance')
        .populate('reviewedBy', 'name employeeId')
        .sort({ appliedAt: -1 }),
      Leave.find({}).select('status'),
    ]);

    const counts = {
      all: allStatuses.length,
      pending: allStatuses.filter((l) => l.status === 'Pending').length,
      approved: allStatuses.filter((l) => l.status === 'Approved').length,
      rejected: allStatuses.filter((l) => l.status === 'Rejected').length,
    };

    return res.status(200).json({
      success: true,
      data: { leaves, counts },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Admin: Approve a leave request and deduct leave balance
// @route   PATCH /api/leaves/:id/approve
// @access  Private (Admin)
const approveLeave = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { adminComment = '' } = req.body;

    const leave = await Leave.findById(id);
    if (!leave) {
      return res.status(404).json({
        success: false,
        message: 'Leave application not found.',
      });
    }

    if (leave.status !== 'Pending') {
      return res.status(400).json({
        success: false,
        message: `Leave application has already been ${leave.status.toLowerCase()}.`,
      });
    }

    const employee = await User.findById(leave.employeeId);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Associated employee not found.',
      });
    }

    const balanceKey = LEAVE_TYPE_TO_BALANCE_KEY[leave.leaveType];
    if (leave.leaveType !== 'Unpaid Leave') {
      const available = employee.leaveBalance?.[balanceKey] ?? 0;
      if (available < leave.totalDays) {
        return res.status(400).json({
          success: false,
          message: `Cannot approve: employee only has ${available} ${leave.leaveType} day(s) remaining.`,
        });
      }
      employee.leaveBalance[balanceKey] = Math.max(0, available - leave.totalDays);
      await employee.save();
    }

    leave.status = 'Approved';
    leave.adminComment = adminComment.trim();
    leave.reviewedBy = req.user._id;
    leave.reviewedAt = new Date();
    await leave.save();

    await leave.populate('employeeId', 'name employeeId email department designation leaveBalance');
    await leave.populate('reviewedBy', 'name employeeId');

    return res.status(200).json({
      success: true,
      message: `Leave approved for ${employee.name}. Leave balance updated automatically.`,
      data: { leave },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Admin: Reject a leave request with reason
// @route   PATCH /api/leaves/:id/reject
// @access  Private (Admin)
const rejectLeave = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { adminComment = '' } = req.body;

    const leave = await Leave.findById(id);
    if (!leave) {
      return res.status(404).json({
        success: false,
        message: 'Leave application not found.',
      });
    }

    if (leave.status !== 'Pending') {
      return res.status(400).json({
        success: false,
        message: `Leave application has already been ${leave.status.toLowerCase()}.`,
      });
    }

    leave.status = 'Rejected';
    leave.adminComment = adminComment.trim() || 'Rejected by administrator.';
    leave.reviewedBy = req.user._id;
    leave.reviewedAt = new Date();
    await leave.save();

    await leave.populate('employeeId', 'name employeeId email department designation');
    await leave.populate('reviewedBy', 'name employeeId');

    return res.status(200).json({
      success: true,
      message: 'Leave request has been rejected.',
      data: { leave },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  applyLeave,
  getMyLeaves,
  getAllLeaves,
  approveLeave,
  rejectLeave,
};
