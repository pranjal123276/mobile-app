import api from './api';

export const adminService = {
  getDashboard: async () => {
    const { data } = await api.get('/admin/dashboard');
    return data;
  },
  getAnalytics: async () => {
    const { data } = await api.get('/admin/analytics');
    return data;
  },
};
