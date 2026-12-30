const DEPARTMENTS = [
  'Engineering',
  'Human Resources',
  'Finance',
  'Marketing',
  'Sales',
  'Operations',
  'Design',
  'Customer Support',
  'Management',
];

const USER_ROLES = ['employee', 'admin'];

const USER_STATUSES = ['Pending', 'Active', 'Inactive', 'Rejected'];

const ATTENDANCE_STATUSES = ['Present', 'Absent', 'Half Day', 'Late'];

const LEAVE_TYPES = [
  'Casual Leave',
  'Sick Leave',
  'Paid Leave',
  'Emergency Leave',
  'Unpaid Leave',
];

const LEAVE_STATUSES = ['Pending', 'Approved', 'Rejected'];

const LEAVE_TYPE_TO_BALANCE_KEY = {
  'Casual Leave': 'casual',
  'Sick Leave': 'sick',
  'Paid Leave': 'paid',
  'Emergency Leave': 'emergency',
  'Unpaid Leave': 'unpaid',
};

const DEFAULT_LEAVE_BALANCE = {
  casual: 12,
  sick: 10,
  paid: 15,
  emergency: 5,
  unpaid: 365,
};

module.exports = {
  DEPARTMENTS,
  USER_ROLES,
  USER_STATUSES,
  ATTENDANCE_STATUSES,
  LEAVE_TYPES,
  LEAVE_STATUSES,
  LEAVE_TYPE_TO_BALANCE_KEY,
  DEFAULT_LEAVE_BALANCE,
};
