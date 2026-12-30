import api from './api';

export const employeeService = {
  getAll: async (params = {}) => {
    const { data } = await api.get('/employees', { params });
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/employees/${id}`);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/employees/${id}`, payload);
    return data;
  },
  updateStatus: async (id, status) => {
    const { data } = await api.patch(`/employees/${id}/status`, { status });
    return data;
  },
  approveOrReject: async (id, action = 'approve', reason = '') => {
    const { data } = await api.patch(`/employees/${id}/approve`, { action, reason });
    return data;
  },
  delete: async (id) => {
    const { data } = await api.delete(`/employees/${id}`);
    return data;
  },
};
