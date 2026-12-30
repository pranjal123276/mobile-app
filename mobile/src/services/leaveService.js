import api from './api';

export const leaveService = {
  apply: async (payload) => {
    const { data } = await api.post('/leaves/apply', payload);
    return data;
  },
  getMyLeaves: async (params = {}) => {
    const { data } = await api.get('/leaves/my', { params });
    return data;
  },
  getAllLeaves: async (params = {}) => {
    const { data } = await api.get('/leaves/all', { params });
    return data;
  },
  approve: async (id, adminComment = '') => {
    const { data } = await api.patch(`/leaves/${id}/approve`, { adminComment });
    return data;
  },
  reject: async (id, adminComment = '') => {
    const { data } = await api.patch(`/leaves/${id}/reject`, { adminComment });
    return data;
  },
};
