import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const api = axios.create({ baseURL: BASE_URL })

// Attach JWT token automatically
api.interceptors.request.use((config) => {
  const user = localStorage.getItem('signsense_user')
  if (user) {
    try {
      const { token } = JSON.parse(user)
      if (token) config.headers.Authorization = `Bearer ${token}`
    } catch {}
  }
  return config
})

/* ── Auth ──────────────────────────────────────────────────────────────────── */
export const authAPI = {
  register: (data) => api.post('/api/auth/register', data).then(r => r.data),
  login: (data) => api.post('/api/auth/login', data).then(r => r.data),
  profile: () => api.get('/api/auth/profile').then(r => r.data),
}

/* ── Detection ─────────────────────────────────────────────────────────────── */
export const detectAPI = {
  detectImage: (file) => {
    const form = new FormData()
    form.append('image', file)
    return api.post('/api/detect/image', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then(r => r.data)
  },
}

/* ── History ───────────────────────────────────────────────────────────────── */
export const historyAPI = {
  getHistory: (page = 1) => api.get(`/api/history?page=${page}`).then(r => r.data),
  getPrediction: (id) => api.get(`/api/history/${id}`).then(r => r.data),
  delete: (id) => api.delete(`/api/history/${id}`).then(r => r.data),
}

export default api
