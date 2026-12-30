const crypto = require('crypto');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const Leave = require('../models/Leave');
const generateToken = require('../utils/generateToken');
const generateEmployeeId = require('../utils/generateEmployeeId');
const { formatDateKey } = require('../utils/dateUtils');

// @desc    Register a new employee (status defaults to Pending until admin approves)
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res, next) => {
  try {
    const { name, email, phone, department, designation, password, confirmPassword } = req.body;

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Password and confirm password do not match.',
      });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.',
      });
    }

    const employeeId = await generateEmployeeId();

    const user = await User.create({
      name: name.trim(),
      employeeId,
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      department: department.trim(),
      designation: designation.trim(),
      password,
      role: 'employee',
      status: 'Pending',
      joiningDate: new Date(),
    });

    return res.status(201).json({
      success: true,
      message:
        'Registration submitted successfully! Your account is pending admin approval. You will be able to log in once approved.',
      data: {
        user: {
          _id: user._id,
          name: user.name,
          employeeId: user.employeeId,
          email: user.email,
          phone: user.phone,
          department: user.department,
          designation: user.designation,
          role: user.role,
          status: user.status,
          joiningDate: user.joiningDate,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Authenticate user and return JWT token
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (user.status === 'Pending' && user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message:
          'Your account is awaiting admin approval. Please wait for HR to activate your account.',
      });
    }

    if (user.status === 'Rejected') {
      return res.status(403).json({
        success: false,
        message: user.rejectionReason
          ? `Your registration was rejected: ${user.rejectionReason}`
          : 'Your registration was rejected by admin. Please contact HR.',
      });
    }

    if (user.status === 'Inactive') {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact your administrator.',
      });
    }

    const token = generateToken(user._id, user.role);

    return res.status(200).json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      data: {
        token,
        user: user.toJSON(),
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get currently logged-in user profile + today's snapshot
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res, next) => {
  try {
    const today = formatDateKey();
    const [todayAttendance, pendingLeavesCount] = await Promise.all([
      Attendance.findOne({ employeeId: req.user._id, date: today }),
      Leave.countDocuments({ employeeId: req.user._id, status: 'Pending' }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        user: req.user.toJSON(),
        todayAttendance,
        pendingLeavesCount,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Update logged-in user's permitted profile fields
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, address } = req.body;
    const updates = {};

    if (name !== undefined) updates.name = name.trim();
    if (phone !== undefined) updates.phone = phone.trim();
    if (address !== undefined) updates.address = address.trim();

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Change logged-in user's password
// @route   PATCH /api/auth/change-password
// @access  Private
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password and confirm password do not match.',
      });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.matchPassword(currentPassword);

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    user.password = newPassword;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully.',
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Initiate password reset flow
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user) {
      // Return generic success to prevent email enumeration
      return res.status(200).json({
        success: true,
        message: 'If an account with that email exists, a password reset code has been generated.',
      });
    }

    // Generate a readable 6-digit reset code for mobile usability
    const resetCode = String(crypto.randomInt(100000, 999999));
    const hashedToken = crypto.createHash('sha256').update(resetCode).digest('hex');

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpire = Date.now() + 15 * 60 * 1000; // 15 minutes
    await user.save({ validateBeforeSave: false });

    const responsePayload = {
      success: true,
      message:
        'Password reset code generated (valid for 15 minutes). Configure an email provider (SMTP/SendGrid) in production to email this code.',
    };

    // Only expose code in non-production environments for local testing
    if (process.env.NODE_ENV !== 'production') {
      responsePayload.data = { devResetCode: resetCode, expiresInMinutes: 15 };
    }

    return res.status(200).json(responsePayload);
  } catch (error) {
    return next(error);
  }
};

// @desc    Complete password reset using reset code
// @route   POST /api/auth/reset-password
// @access  Public
const resetPassword = async (req, res, next) => {
  try {
    const { email, resetCode, newPassword } = req.body;
    const hashedToken = crypto.createHash('sha256').update(String(resetCode).trim()).digest('hex');

    const user = await User.findOne({
      email: email.toLowerCase().trim(),
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() },
    }).select('+resetPasswordToken +resetPasswordExpire');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset code. Please request a new one.',
      });
    }

    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Password has been reset successfully. You can now log in.',
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
};
