const Attendance = require('../models/Attendance');
const Leave = require('../models/Leave');
const User = require('../models/User');
const {
  formatDateKey,
  parseMonthYear,
  getMonthRange,
  countWorkingDaysInMonth,
  isLateCheckIn,
  calculateWorkingHours,
} = require('../utils/dateUtils');

// @desc    Employee Check In
// @route   POST /api/attendance/check-in
// @access  Private
const checkIn = async (req, res, next) => {
  try {
    const now = new Date();
    const today = formatDateKey(now);
    const { latitude, longitude, address, notes } = req.body;

    const existing = await Attendance.findOne({ employeeId: req.user._id, date: today });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'You have already checked in today.',
        data: { attendance: existing },
      });
    }

    const late = isLateCheckIn(now);

    const attendance = await Attendance.create({
      employeeId: req.user._id,
      date: today,
      checkIn: now,
      location: {
        checkIn: {
          latitude: latitude !== undefined && latitude !== null ? Number(latitude) : null,
          longitude: longitude !== undefined && longitude !== null ? Number(longitude) : null,
          address: address || '',
        },
        checkOut: {},
      },
      status: late ? 'Late' : 'Present',
      isLate: late,
      notes: notes || '',
    });

    return res.status(201).json({
      success: true,
      message: late
        ? 'Checked in successfully (marked as Late Arrival).'
        : 'Checked in successfully! Have a productive day.',
      data: { attendance },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Employee Check Out
// @route   POST /api/attendance/check-out
// @access  Private
const checkOut = async (req, res, next) => {
  try {
    const now = new Date();
    const today = formatDateKey(now);
    const { latitude, longitude, address, notes } = req.body;

    const attendance = await Attendance.findOne({ employeeId: req.user._id, date: today });
    if (!attendance || !attendance.checkIn) {
      return res.status(400).json({
        success: false,
        message: 'You must check in before checking out.',
      });
    }

    if (attendance.checkOut) {
      return res.status(409).json({
        success: false,
        message: 'You have already checked out today.',
        data: { attendance },
      });
    }

    const hours = calculateWorkingHours(attendance.checkIn, now);
    const halfDayThreshold = parseFloat(process.env.HALF_DAY_HOURS || '4.5');

    attendance.checkOut = now;
    attendance.workingHours = hours;
    attendance.location.checkOut = {
      latitude: latitude !== undefined && latitude !== null ? Number(latitude) : null,
      longitude: longitude !== undefined && longitude !== null ? Number(longitude) : null,
      address: address || '',
    };

    if (notes) {
      attendance.notes = attendance.notes ? `${attendance.notes} | ${notes}` : notes;
    }

    if (hours < halfDayThreshold) {
      attendance.status = 'Half Day';
    } else if (attendance.isLate) {
      attendance.status = 'Late';
    } else {
      attendance.status = 'Present';
    }

    await attendance.save();

    return res.status(200).json({
      success: true,
      message: `Checked out successfully! Total working hours: ${hours.toFixed(2)} hrs.`,
      data: { attendance },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get logged-in employee's attendance history
// @route   GET /api/attendance/my
// @access  Private
const getMyAttendance = async (req, res, next) => {
  try {
    const { month, year } = parseMonthYear(req.query.month, req.query.year);
    const { startDate, endDate, daysInMonth } = getMonthRange(month, year);
    const today = formatDateKey();

    const [records, todayAttendance] = await Promise.all([
      Attendance.find({
        employeeId: req.user._id,
        date: { $gte: startDate, $lte: endDate },
      }).sort({ date: -1 }),
      Attendance.findOne({ employeeId: req.user._id, date: today }),
    ]);

    const calendarMap = {};
    records.forEach((rec) => {
      calendarMap[rec.date] = {
        _id: rec._id,
        status: rec.status,
        isLate: rec.isLate,
        checkIn: rec.checkIn,
        checkOut: rec.checkOut,
        workingHours: rec.workingHours,
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        month,
        year,
        daysInMonth,
        todayAttendance,
        records,
        calendarMap,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Admin: Get all employees' attendance with filters
// @route   GET /api/attendance/all
// @access  Private (Admin)
const getAllAttendance = async (req, res, next) => {
  try {
    const { date, startDate, endDate, employeeId, department, status, limit = 100 } = req.query;

    const filter = {};
    if (date) {
      filter.date = date;
    } else if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = startDate;
      if (endDate) filter.date.$lte = endDate;
    }

    if (status && status !== 'All') {
      filter.status = status;
    }

    // Filter by department or specific employee
    if (department && department !== 'All') {
      const deptUsers = await User.find({ department }).select('_id');
      const ids = deptUsers.map((u) => u._id);
      if (employeeId) {
        if (!ids.some((id) => id.toString() === employeeId)) {
          return res.status(200).json({
            success: true,
            data: { records: [], summary: { total: 0, present: 0, late: 0, halfDay: 0, absent: 0, totalHours: 0 } },
          });
        }
        filter.employeeId = employeeId;
      } else {
        filter.employeeId = { $in: ids };
      }
    } else if (employeeId && employeeId !== 'All') {
      filter.employeeId = employeeId;
    }

    const records = await Attendance.find(filter)
      .populate('employeeId', 'name employeeId email department designation status')
      .sort({ date: -1, checkIn: -1 })
      .limit(Math.min(500, parseInt(limit, 10) || 100));

    const summary = {
      total: records.length,
      present: records.filter((r) => r.status === 'Present').length,
      late: records.filter((r) => r.status === 'Late').length,
      halfDay: records.filter((r) => r.status === 'Half Day').length,
      absent: records.filter((r) => r.status === 'Absent').length,
      totalHours: Math.round(records.reduce((acc, r) => acc + (r.workingHours || 0), 0) * 100) / 100,
    };

    return res.status(200).json({
      success: true,
      data: { records, summary },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get monthly attendance summary & dashboard metrics
// @route   GET /api/attendance/summary
// @access  Private
const getAttendanceSummary = async (req, res, next) => {
  try {
    const targetUserId =
      req.user.role === 'admin' && req.query.employeeId ? req.query.employeeId : req.user._id;

    const targetUser =
      targetUserId.toString() === req.user._id.toString()
        ? req.user
        : await User.findById(targetUserId);

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found.',
      });
    }

    const now = new Date();
    const { month, year } = parseMonthYear(req.query.month, req.query.year);
    const { startDate, endDate } = getMonthRange(month, year);
    const todayKey = formatDateKey(now);

    const isCurrentMonth = month === now.getMonth() + 1 && year === now.getFullYear();
    const expectedWorkingDays = countWorkingDaysInMonth(month, year, isCurrentMonth ? now : null);

    const [monthlyRecords, todayAttendance, pendingLeaves, approvedLeaves, recentActivity] =
      await Promise.all([
        Attendance.find({
          employeeId: targetUser._id,
          date: { $gte: startDate, $lte: endDate },
        }).sort({ date: -1 }),
        Attendance.findOne({ employeeId: targetUser._id, date: todayKey }),
        Leave.countDocuments({ employeeId: targetUser._id, status: 'Pending' }),
        Leave.find({
          employeeId: targetUser._id,
          status: 'Approved',
          startDate: { $lte: new Date(year, month, 0, 23, 59, 59) },
          endDate: { $gte: new Date(year, month - 1, 1, 0, 0, 0) },
        }),
        Attendance.find({ employeeId: targetUser._id }).sort({ date: -1 }).limit(5),
      ]);

    const presentDays = monthlyRecords.filter((r) => r.status === 'Present').length;
    const lateArrivals = monthlyRecords.filter((r) => r.status === 'Late' || r.isLate).length;
    const halfDays = monthlyRecords.filter((r) => r.status === 'Half Day').length;
    const attendedDays = monthlyRecords.filter((r) => r.status !== 'Absent').length;
    const explicitlyAbsent = monthlyRecords.filter((r) => r.status === 'Absent').length;

    const absentDays = Math.max(explicitlyAbsent, expectedWorkingDays - attendedDays);
    const totalWorkingHours =
      Math.round(monthlyRecords.reduce((sum, r) => sum + (r.workingHours || 0), 0) * 100) / 100;
    const averageHours =
      attendedDays > 0 ? Math.round((totalWorkingHours / attendedDays) * 100) / 100 : 0;

    // Live elapsed working hours for today if checked in but not yet checked out
    let todayWorkingHours = 0;
    if (todayAttendance) {
      if (todayAttendance.checkOut) {
        todayWorkingHours = todayAttendance.workingHours;
      } else if (todayAttendance.checkIn) {
        todayWorkingHours = calculateWorkingHours(todayAttendance.checkIn, now);
      }
    }

    const leaveBalance = targetUser.leaveBalance || {};
    const totalRemainingLeaves =
      (leaveBalance.casual || 0) +
      (leaveBalance.sick || 0) +
      (leaveBalance.paid || 0) +
      (leaveBalance.emergency || 0);

    return res.status(200).json({
      success: true,
      data: {
        month,
        year,
        todayKey,
        todayAttendance,
        todayWorkingHours,
        summary: {
          presentDays: attendedDays,
          onTimeDays: presentDays,
          lateArrivals,
          halfDays,
          absentDays,
          expectedWorkingDays,
          totalWorkingHours,
          averageHours,
          approvedLeaveCount: approvedLeaves.length,
          pendingLeaves,
          totalRemainingLeaves,
          leaveBalance,
        },
        recentActivity,
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  checkIn,
  checkOut,
  getMyAttendance,
  getAllAttendance,
  getAttendanceSummary,
};
