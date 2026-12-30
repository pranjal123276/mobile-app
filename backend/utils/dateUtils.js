/**
 * Date & attendance calculation helpers.
 * Uses local server timezone consistently for YYYY-MM-DD keys.
 */
const formatDateKey = (date = new Date()) => {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const parseMonthYear = (month, year) => {
  const now = new Date();
  const m = month ? parseInt(month, 10) : now.getMonth() + 1;
  const y = year ? parseInt(year, 10) : now.getFullYear();
  if (Number.isNaN(m) || m < 1 || m > 12) return { month: now.getMonth() + 1, year: y };
  if (Number.isNaN(y) || y < 2000 || y > 2100) return { month: m, year: now.getFullYear() };
  return { month: m, year: y };
};

const getMonthRange = (month, year) => {
  const mm = String(month).padStart(2, '0');
  const daysInMonth = new Date(year, month, 0).getDate();
  const startDate = `${year}-${mm}-01`;
  const endDate = `${year}-${mm}-${String(daysInMonth).padStart(2, '0')}`;
  return { startDate, endDate, daysInMonth };
};

const countWorkingDaysInMonth = (month, year, upToDate = null) => {
  const daysInMonth = new Date(year, month, 0).getDate();
  const limitDate = upToDate ? new Date(upToDate) : null;
  let workingDays = 0;

  for (let day = 1; day <= daysInMonth; day += 1) {
    const current = new Date(year, month - 1, day);
    if (limitDate && current > limitDate) break;
    const dow = current.getDay(); // 0 = Sun, 6 = Sat
    if (dow !== 0 && dow !== 6) {
      workingDays += 1;
    }
  }
  return workingDays;
};

const isLateCheckIn = (checkInDate = new Date()) => {
  const startStr = process.env.WORK_START_TIME || '09:30';
  const grace = parseInt(process.env.LATE_GRACE_MINUTES || '15', 10);
  const [startHour, startMinute] = startStr.split(':').map((n) => parseInt(n, 10));

  const threshold = new Date(checkInDate);
  threshold.setHours(startHour || 9, (startMinute || 30) + (Number.isNaN(grace) ? 15 : grace), 0, 0);

  return checkInDate > threshold;
};

const calculateWorkingHours = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return 0;
  const diffMs = new Date(checkOut).getTime() - new Date(checkIn).getTime();
  if (diffMs <= 0) return 0;
  const hours = diffMs / (1000 * 60 * 60);
  return Math.round(hours * 100) / 100;
};

const calculateDaysInclusive = (startDate, endDate) => {
  const s = new Date(startDate);
  const e = new Date(endDate);
  s.setHours(0, 0, 0, 0);
  e.setHours(0, 0, 0, 0);
  const diff = e.getTime() - s.getTime();
  if (diff < 0) return 0;
  return Math.floor(diff / (1000 * 60 * 60 * 24)) + 1;
};

const normalizeDayStart = (dateInput) => {
  const d = new Date(dateInput);
  d.setHours(0, 0, 0, 0);
  return d;
};

const normalizeDayEnd = (dateInput) => {
  const d = new Date(dateInput);
  d.setHours(23, 59, 59, 999);
  return d;
};

module.exports = {
  formatDateKey,
  parseMonthYear,
  getMonthRange,
  countWorkingDaysInMonth,
  isLateCheckIn,
  calculateWorkingHours,
  calculateDaysInclusive,
  normalizeDayStart,
  normalizeDayEnd,
};
