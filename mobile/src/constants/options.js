export const DEPARTMENTS = [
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

export const LEAVE_TYPES = [
  'Casual Leave',
  'Sick Leave',
  'Paid Leave',
  'Emergency Leave',
  'Unpaid Leave',
];

export const LEAVE_TYPE_META = {
  'Casual Leave': { key: 'casual', short: 'CL', color: '#2563EB', bg: '#EFF6FF' },
  'Sick Leave': { key: 'sick', short: 'SL', color: '#EF4444', bg: '#FEF2F2' },
  'Paid Leave': { key: 'paid', short: 'PL', color: '#10B981', bg: '#ECFDF5' },
  'Emergency Leave': { key: 'emergency', short: 'EL', color: '#F59E0B', bg: '#FFFBEB' },
  'Unpaid Leave': { key: 'unpaid', short: 'UL', color: '#64748B', bg: '#F1F5F9' },
};

export const EMPLOYEE_STATUS_OPTIONS = ['All', 'Active', 'Pending', 'Inactive', 'Rejected'];
export const LEAVE_STATUS_OPTIONS = ['All', 'Pending', 'Approved', 'Rejected'];
export const ATTENDANCE_STATUS_OPTIONS = ['All', 'Present', 'Late', 'Half Day', 'Absent'];

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
