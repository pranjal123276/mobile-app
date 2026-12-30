const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { DEPARTMENTS, USER_ROLES, USER_STATUSES, DEFAULT_LEAVE_BALANCE } = require('../utils/constants');

const leaveBalanceSchema = new mongoose.Schema(
  {
    casual: { type: Number, default: DEFAULT_LEAVE_BALANCE.casual, min: 0 },
    sick: { type: Number, default: DEFAULT_LEAVE_BALANCE.sick, min: 0 },
    paid: { type: Number, default: DEFAULT_LEAVE_BALANCE.paid, min: 0 },
    emergency: { type: Number, default: DEFAULT_LEAVE_BALANCE.emergency, min: 0 },
    unpaid: { type: Number, default: DEFAULT_LEAVE_BALANCE.unpaid, min: 0 },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    employeeId: {
      type: String,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      enum: {
        values: DEPARTMENTS,
        message: 'Invalid department selected',
      },
      trim: true,
    },
    designation: {
      type: String,
      required: [true, 'Designation is required'],
      trim: true,
      maxlength: [80, 'Designation cannot exceed 80 characters'],
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: 'employee',
    },
    joiningDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: USER_STATUSES,
      default: 'Pending',
    },
    avatar: {
      type: String,
      default: '',
    },
    address: {
      type: String,
      default: '',
      trim: true,
      maxlength: [250, 'Address cannot exceed 250 characters'],
    },
    leaveBalance: {
      type: leaveBalanceSchema,
      default: () => ({ ...DEFAULT_LEAVE_BALANCE }),
    },
    rejectionReason: {
      type: String,
      default: '',
      trim: true,
    },
    resetPasswordToken: {
      type: String,
      select: false,
    },
    resetPasswordExpire: {
      type: Date,
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_, ret) => {
        delete ret.password;
        delete ret.resetPasswordToken;
        delete ret.resetPasswordExpire;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.index({ role: 1, status: 1 });
userSchema.index({ department: 1 });
userSchema.index({ name: 'text', email: 'text', employeeId: 'text', designation: 'text' });

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function matchPassword(enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
