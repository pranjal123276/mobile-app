const User = require('../models/User');
const Attendance = require('../models/Attendance');
const Leave = require('../models/Leave');
const { formatDateKey, getMonthRange } = require('../utils/dateUtils');

// @desc    Get all employees with search & filtering
// @route   GET /api/employees
// @access  Private (Admin)
const getEmployees = async (req, res, next) => {
  try {
    const { search, department, status, role, page = 1, limit = 50 } = req.query;

    const filter = {};
    if (role && ['employee', 'admin'].includes(role)) {
      filter.role = role;
    } else {
      filter.role = 'employee';
    }
    if (department && department !== 'All') {
      filter.department = department;
    }
    if (status && status !== 'All') {
      filter.status = status;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { name: regex },
        { email: regex },
        { employeeId: regex },
        { designation: regex },
        { phone: regex },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [employees, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      User.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        employees,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get single employee details with attendance & leave summary
// @route   GET /api/employees/:id
// @access  Private (Admin or Self)
const getEmployeeById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (req.user.role !== 'admin' && req.user._id.toString() !== id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own profile.',
      });
    }

    const employee = await User.findById(id);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found.',
      });
    }

    const now = new Date();
    const { startDate, endDate } = getMonthRange(now.getMonth() + 1, now.getFullYear());
    const todayKey = formatDateKey(now);

    const [recentAttendance, monthlyAttendance, recentLeaves, todayAttendance] = await Promise.all([
      Attendance.find({ employeeId: employee._id }).sort({ date: -1 }).limit(10),
      Attendance.find({ employeeId: employee._id, date: { $gte: startDate, $lte: endDate } }),
      Leave.find({ employeeId: employee._id }).sort({ appliedAt: -1 }).limit(10),
      Attendance.findOne({ employeeId: employee._id, date: todayKey }),
    ]);

    const monthlySummary = {
      present: monthlyAttendance.filter((a) => a.status === 'Present').length,
      late: monthlyAttendance.filter((a) => a.status === 'Late' || a.isLate).length,
      halfDay: monthlyAttendance.filter((a) => a.status === 'Half Day').length,
      totalHours: Math.round(monthlyAttendance.reduce((sum, a) => sum + (a.workingHours || 0), 0) * 100) / 100,
    };

    return res.status(200).json({
      success: true,
      data: {
        employee,
        todayAttendance,
        monthlySummary,
        recentAttendance,
        recentLeaves,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Update employee details
// @route   PUT /api/employees/:id
// @access  Private (Admin or Self for permitted fields)
const updateEmployee = async (req, res, next) => {
  try {
    const { id } = req.params;
    const isAdmin = req.user.role === 'admin';
    const isSelf = req.user._id.toString() === id;

    if (!isAdmin && !isSelf) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to update this employee.',
      });
    }

    const employee = await User.findById(id);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found.',
      });
    }

    const permittedFields = isAdmin
      ? ['name', 'phone', 'department', 'designation', 'address', 'joiningDate', 'status', 'leaveBalance']
      : ['name', 'phone', 'address'];

    permittedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        if (field === 'leaveBalance' && typeof req.body.leaveBalance === 'object') {
          employee.leaveBalance = {
            ...employee.leaveBalance.toObject(),
            ...req.body.leaveBalance,
          };
        } else {
          employee[field] = req.body[field];
        }
      }
    });

    await employee.save();

    return res.status(200).json({
      success: true,
      message: 'Employee details updated successfully.',
      data: { employee },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Activate or deactivate employee
// @route   PATCH /api/employees/:id/status
// @access  Private (Admin)
const updateEmployeeStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (req.user._id.toString() === id && status === 'Inactive') {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own admin account.',
      });
    }

    const employee = await User.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true }
    );

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: `Employee status updated to ${status}.`,
      data: { employee },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Approve or reject a pending employee registration
// @route   PATCH /api/employees/:id/approve
// @access  Private (Admin)
const approveEmployee = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { action = 'approve', reason = '' } = req.body;

    const employee = await User.findById(id);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found.',
      });
    }

    if (action === 'reject') {
      employee.status = 'Rejected';
      employee.rejectionReason = reason.trim();
      await employee.save();
      return res.status(200).json({
        success: true,
        message: `${employee.name}'s registration has been rejected.`,
        data: { employee },
      });
    }

    employee.status = 'Active';
    employee.rejectionReason = '';
    if (!employee.joiningDate) {
      employee.joiningDate = new Date();
    }
    await employee.save();

    return res.status(200).json({
      success: true,
      message: `${employee.name}'s registration has been approved!`,
      data: { employee },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Delete an employee and their associated records
// @route   DELETE /api/employees/:id
// @access  Private (Admin)
const deleteEmployee = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (req.user._id.toString() === id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account.',
      });
    }

    const employee = await User.findById(id);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found.',
      });
    }

    await Promise.all([
      Attendance.deleteMany({ employeeId: employee._id }),
      Leave.deleteMany({ employeeId: employee._id }),
      User.findByIdAndDelete(employee._id),
    ]);

    return res.status(200).json({
      success: true,
      message: `${employee.name} and associated records have been deleted.`,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getEmployees,
  getEmployeeById,
  updateEmployee,
  updateEmployeeStatus,
  approveEmployee,
  deleteEmployee,
};
