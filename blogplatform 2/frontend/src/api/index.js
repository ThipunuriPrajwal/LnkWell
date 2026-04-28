import axios from 'axios';

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
});

// Attach JWT token to every request
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => Promise.reject(error));

// Handle 401 globally
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

/* ── Auth ── */
export const authAPI = {
  register: (data) => API.post('/auth/register', data),
  login: (data) => API.post('/auth/login', data),
  getMe: () => API.get('/auth/me'),
  updatePassword: (data) => API.put('/auth/updatepassword', data),
};

/* ── Blogs ── */
export const blogAPI = {
  getAll: (params) => API.get('/blogs', { params }),
  getBySlug: (slug) => API.get(`/blogs/${slug}`),
  getTrending: () => API.get('/blogs/trending'),
  getUserBlogs: (userId, params) => API.get(`/blogs/user/${userId}`, { params }),
  create: (data) => API.post('/blogs', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id, data) => API.put(`/blogs/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete: (id) => API.delete(`/blogs/${id}`),
  toggleLike: (id) => API.post(`/blogs/${id}/like`),
};

/* ── Categories ── */
export const categoryAPI = {
  getAll: () => API.get('/categories'),
  getBySlug: (slug) => API.get(`/categories/${slug}`),
  create: (data) => API.post('/categories', data),
  update: (id, data) => API.put(`/categories/${id}`, data),
  delete: (id) => API.delete(`/categories/${id}`),
};

/* ── Comments ── */
export const commentAPI = {
  getByBlog: (blogId) => API.get(`/comments/${blogId}`),
  add: (blogId, data) => API.post(`/comments/${blogId}`, data),
  update: (id, data) => API.put(`/comments/${id}`, data),
  delete: (id) => API.delete(`/comments/${id}`),
  toggleLike: (id) => API.post(`/comments/${id}/like`),
};

/* ── Users ── */
export const userAPI = {
  getProfile: (username) => API.get(`/users/${username}`),
  updateProfile: (data) => API.put('/users/profile', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  toggleSave: (blogId) => API.post(`/users/save/${blogId}`),
  getSaved: () => API.get('/users/me/saved'),
  getAll: (params) => API.get('/users', { params }),
  updateRole: (id, role) => API.put(`/users/${id}/role`, { role }),
  toggleStatus: (id) => API.put(`/users/${id}/toggle-status`),
};

/* ── Admin ── */
export const adminAPI = {
  getStats: () => API.get('/admin/stats'),
  getAuthorRequests: (status = 'pending') => API.get('/admin/author-requests', { params: { status } }),
  approveAuthorRequest: (userId, adminNote) => API.put(`/admin/author-requests/${userId}/approve`, { adminNote }),
  rejectAuthorRequest: (userId, adminNote) => API.put(`/admin/author-requests/${userId}/reject`, { adminNote }),
  submitAuthorRequest: (reason) => API.post('/admin/author-requests/submit', { reason }),
};

export default API;
