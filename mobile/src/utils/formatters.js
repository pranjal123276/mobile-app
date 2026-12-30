import { COLORS } from '../constants/theme';

export const formatTime = (dateInput) => {
  if (!dateInput) return '--:--';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

export const formatDate = (dateInput, options = {}) => {
  if (!dateInput) return '—';
  const d = typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)
    ? new Date(`${dateInput}T00:00:00`)
    : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...options,
  });
};

export const formatDateShort = (dateInput) => {
  if (!dateInput) return '—';
  const d = typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)
    ? new Date(`${dateInput}T00:00:00`)
    : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
};

export const toDateKey = (dateInput = new Date()) => {
  const d = new Date(dateInput);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const formatHours = (hours) => {
  const num = Number(hours) || 0;
  if (num <= 0) return '0h 00m';
  const h = Math.floor(num);
  const m = Math.round((num - h) * 60);
  return `${h}h ${String(m).padStart(2, '0')}m`;
};

export const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
};

export const calculateDaysInclusive = (startStr, endStr) => {
  if (!startStr || !endStr) return 0;
  const s = new Date(`${startStr}T00:00:00`);
  const e = new Date(`${endStr}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return 0;
  return Math.floor((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1;
};

export const getStatusTheme = (status) => {
  switch (status) {
    case 'Active':
    case 'Present':
    case 'Approved':
      return { bg: COLORS.successSoft, text: COLORS.successDark, dot: COLORS.success };
    case 'Pending':
    case 'Late':
      return { bg: COLORS.warningSoft, text: COLORS.warningDark, dot: COLORS.warning };
    case 'Half Day':
      return { bg: COLORS.infoSoft, text: COLORS.infoDark, dot: COLORS.info };
    case 'Inactive':
    case 'Absent':
    case 'Rejected':
      return { bg: COLORS.dangerSoft, text: COLORS.dangerDark, dot: COLORS.danger };
    default:
      return { bg: COLORS.surfaceAlt, text: COLORS.textSecondary, dot: COLORS.textMuted };
  }
};

export const getApiErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.code === 'ECONNABORTED') {
    return 'Request timed out. Please check your backend server connection.';
  }
  if (error?.message === 'Network Error') {
    return 'Unable to reach the server. Check your backend URL and network connection.';
  }
  return error?.message || fallback;
};
