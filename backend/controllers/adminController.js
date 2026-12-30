const User = require('../models/User');
const Attendance = require('../models/Attendance');
const Leave = require('../models/Leave');
const { formatDateKey, getMonthRange } = require('../utils/dateUtils');

// @desc    Get Admin Dashboard live stats
// @route   GET /api/admin/dashboard
// @access  Private (Admin)
const getDashboard = async (req, res, next) => {
  try {
    const now = new Date();
    const todayKey = formatDateKey(now);
    const { startDate, endDate } = getMonthRange(now.getMonth() + 1, now.getFullYear());

    const [
      employees,
      todayAttendanceRecords,
      pendingLeavesCount,
      approvedLeavesToday,
      recentPendingEmployees,
      recentLeaves,
      recentAttendance,
      monthlyAttendanceCount,
    ] = await Promise.all([
      User.find({ role: 'employee' }).select('name employeeId department designation status createdAt email'),
      Attendance.find({ date: todayKey }).populate('employeeId', 'name employeeId department designation'),
      Leave.countDocuments({ status: 'Pending' }),
      Leave.find({
        status: 'Approved',
        startDate: { $lte: now },
        endDate: { $gte: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0) },
      }).select('employeeId'),
      User.find({ role: 'employee', status: 'Pending' })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('name employeeId email department designation phone createdAt'),
      Leave.find({ status: 'Pending' })
        .populate('employeeId', 'name employeeId department designation')
        .sort({ appliedAt: -1 })
        .limit(5),
      Attendance.find({ date: todayKey })
        .populate('employeeId', 'name employeeId department designation')
        .sort({ checkIn: -1 })
        .limit(6),
      Attendance.countDocuments({ date: { $gte: startDate, $lte: endDate } }),
    ]);

    const totalEmployees = employees.length;
    const activeEmployees = employees.filter((e) => e.status === 'Active').length;
    const pendingRegistrations = employees.filter((e) => e.status === 'Pending').length;
    const inactiveEmployees = employees.filter((e) => e.status === 'Inactive').length;

    const presentTodayIds = new Set(
      todayAttendanceRecords
        .filter((r) => r.employeeId && r.status !== 'Absent')
        .map((r) => r.employeeId._id.toString())
    );

    const presentToday = presentTodayIds.size;
    const lateToday = todayAttendanceRecords.filter((r) => r.status === 'Late' || r.isLate).length;
    const halfDayToday = todayAttendanceRecords.filter((r) => r.status === 'Half Day').length;
    const onLeaveToday = new Set(approvedLeavesToday.map((l) => l.employeeId.toString())).size;
    const absentToday = Math.max(0, activeEmployees - presentToday);

    // Department-wise breakdown
    const deptMap = {};
    employees.forEach((emp) => {
      const dept = emp.department || 'Unassigned';
      if (!deptMap[dept]) {
        deptMap[dept] = {
          department: dept,
          total: 0,
          active: 0,
          pending: 0,
          presentToday: 0,
        };
      }
      deptMap[dept].total += 1;
      if (emp.status === 'Active') deptMap[dept].active += 1;
      if (emp.status === 'Pending') deptMap[dept].pending += 1;
      if (presentTodayIds.has(emp._id.toString())) {
        deptMap[dept].presentToday += 1;
      }
    });

    const departmentStats = Object.values(deptMap).sort((a, b) => b.total - a.total);

    return res.status(200).json({
      success: true,
      data: {
        todayKey,
        stats: {
          totalEmployees,
          activeEmployees,
          pendingRegistrations,
          inactiveEmployees,
          presentToday,
          absentToday,
          lateToday,
          halfDayToday,
          onLeaveToday,
          pendingLeaves: pendingLeavesCount,
          attendanceRateToday:
            activeEmployees > 0 ? Math.round((presentToday / activeEmployees) * 100) : 0,
          monthlyAttendanceRecords: monthlyAttendanceCount,
        },
        departmentStats,
        recentPendingEmployees,
        recentLeaves,
        recentAttendance,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get Admin Analytics (7-day attendance trend, leave distribution, dept stats)
// @route   GET /api/admin/analytics
// @access  Private (Admin)
const getAnalytics = async (req, res, next) => {
  try {
    const now = new Date();
    const { startDate, endDate } = getMonthRange(now.getMonth() + 1, now.getFullYear());

    // Build last 7 days keys
    const last7Keys = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      last7Keys.push(formatDateKey(d));
    }

    const [activeEmployeesCount, last7Records, monthlyRecords, leaveAgg] = await Promise.all([
      User.countDocuments({ role: 'employee', status: 'Active' }),
      Attendance.find({ date: { $in: last7Keys } }).select('date status workingHours isLate'),
      Attendance.find({ date: { $gte: startDate, $lte: endDate } }).select('status workingHours isLate'),
      Leave.aggregate([
        {
          $group: {
            _id: '$leaveType',
            count: { $sum: 1 },
            totalDays: { $sum: '$totalDays' },
          },
        },
        { $sort: { count: -1 } },
      ]),
    ]);

    const weeklyTrend = last7Keys.map((dateKey) => {
      const dayRecords = last7Records.filter((r) => r.date === dateKey);
      const present = dayRecords.filter((r) => r.status !== 'Absent').length;
      const late = dayRecords.filter((r) => r.status === 'Late' || r.isLate).length;
      const halfDay = dayRecords.filter((r) => r.status === 'Half Day').length;
      const absent = Math.max(0, activeEmployeesCount - present);
      const dateObj = new Date(`${dateKey}T00:00:00`);
      const label = dateObj.toLocaleDateString('en-US', { weekday: 'short' });

      return {
        date: dateKey,
        label,
        present,
        late,
        halfDay,
        absent,
        rate: activeEmployeesCount > 0 ? Math.round((present / activeEmployeesCount) * 100) : 0,
      };
    });

    const monthlyBreakdown = {
      totalRecords: monthlyRecords.length,
      present: monthlyRecords.filter((r) => r.status === 'Present').length,
      late: monthlyRecords.filter((r) => r.status === 'Late').length,
      halfDay: monthlyRecords.filter((r) => r.status === 'Half Day').length,
      absent: monthlyRecords.filter((r) => r.status === 'Absent').length,
      totalWorkingHours:
        Math.round(monthlyRecords.reduce((sum, r) => sum + (r.workingHours || 0), 0) * 100) / 100,
    };

    const leaveDistribution = leaveAgg.map((item) => ({
      leaveType: item._id,
      count: item.count,
      totalDays: item.totalDays,
    }));

    return res.status(200).json({
      success: true,
      data: {
        activeEmployeesCount,
        weeklyTrend,
        monthlyBreakdown,
        leaveDistribution,
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getDashboard,
  getAnalytics,
};
