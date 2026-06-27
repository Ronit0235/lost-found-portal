import axios from 'axios';

const api = axios.create({ baseURL: '/api', withCredentials: true });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register:    (data) => api.post('/auth/register', data),
  login:       (data) => api.post('/auth/login', data),
  getMe:       ()     => api.get('/auth/me'),
  updateProfile:(data)=> api.put('/auth/profile', data),
  getUserById: (id)   => api.get(`/auth/user/${id}`),
};

export const itemsAPI = {
  getAll:       (params) => api.get('/items', { params }),
  getOne:       (id)     => api.get(`/items/${id}`),
  getMy:        ()       => api.get('/items/my'),
  getMatches:   (id)     => api.get(`/items/${id}/matches`),
  create:       (fd)     => api.post('/items', fd, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update:       (id, fd) => api.put(`/items/${id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } }),
  updateStatus: (id, status) => api.patch(`/items/${id}/status`, { status }),
  delete:       (id)     => api.delete(`/items/${id}`),
};

export const claimsAPI = {
  create:       (data)       => api.post('/claims', data),
  getMy:        ()           => api.get('/claims/my'),
  getForItem:   (itemId)     => api.get(`/claims/item/${itemId}`),
  updateStatus: (id, status) => api.put(`/claims/${id}`, { status }),
  getAll:       ()           => api.get('/claims'),
};

export const messagesAPI = {
  getConversations: ()       => api.get('/messages/conversations'),
  getMessages:   (userId)    => api.get(`/messages/${userId}`),
  send:          (data)      => api.post('/messages', data),
  getUnreadCount:()          => api.get('/messages/unread'),
};

export const usersAPI = {
  getAll:       ()    => api.get('/users'),
  getStats:     ()    => api.get('/users/stats'),
  toggleStatus: (id)  => api.put(`/users/${id}/toggle`),
  delete:       (id)  => api.delete(`/users/${id}`),
};

export const analyticsAPI = {
  get: () => api.get('/analytics'),
};

export default api;
