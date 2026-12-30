import api from './api';

export const attendanceService = {
  checkIn: async (payload = {}) => {
    const { data } = await api.post('/attendance/check-in', payload);
    return data;
  },
  checkOut: async (payload = {}) => {
    const { data } = await api.post('/attendance/check-out', payload);
    return data;
  },
  getMyAttendance: async (params = {}) => {
    const { data } = await api.get('/attendance/my', { params });
    return data;
  },
  getAllAttendance: async (params = {}) => {
    const { data } = await api.get('/attendance/all', { params });
    return data;
  },
  getSummary: async (params = {}) => {
    const { data } = await api.get('/attendance/summary', { params });
    return data;
  },
};
