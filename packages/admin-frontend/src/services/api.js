const BASE = '/api'

function headers() {
  const h = { 'Content-Type': 'application/json' }
  const token = localStorage.getItem('adminToken')
  if (token) h['Authorization'] = `Bearer ${token}`
  return h
}

async function request(method, path, body) {
  const opts = { method, headers: headers() }
  if (body) opts.body = JSON.stringify(body)
  const res = await fetch(BASE + path, opts)
  const data = await res.json()
  if (res.status === 401) {
    localStorage.removeItem('adminToken')
    window.location.href = '/admin/login'
    throw new Error('登录已过期，请重新登录')
  }
  if (!res.ok) throw new Error(data.error || data.message || '请求失败')
  return data
}

export const api = {
  login: (username, password) => request('POST', '/auth/login', { username, password }),

  // Dashboard
  getOverview: () => request('GET', '/admin/dashboard/overview'),
  getServiceStats: (period) => request('GET', `/admin/dashboard/service-stats?period=${period}`),
  getHotQuestions: () => request('GET', '/admin/dashboard/hot-questions'),
  getSatisfaction: () => request('GET', '/admin/dashboard/satisfaction'),

  // Knowledge
  getDocs: () => request('GET', '/admin/knowledge/docs'),
  uploadDoc: (formData) => {
    const token = localStorage.getItem('adminToken')
    return fetch(BASE + '/admin/knowledge/docs', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: formData
    }).then(r => r.json())
  },
  deleteDoc: (id) => request('DELETE', `/admin/knowledge/docs/${id}`),
  reindexDoc: (id) => request('POST', `/admin/knowledge/docs/${id}/reindex`),

  // Avatar
  getAvatarConfig: () => request('GET', '/admin/avatar/config'),
  updateAvatarConfig: (key, value) => request('PUT', '/admin/avatar/config', { key, value }),

  // Analytics
  getAnalyticsOverview: () => request('GET', '/admin/analytics/overview'),
  getSentiment: () => request('GET', '/admin/analytics/sentiment'),
  getLogs: (page = 1) => request('GET', `/admin/analytics/logs?page=${page}&limit=50`),

  // Spots
  getSpots: () => request('GET', '/spots'),
  updateSpot: (id, data) => request('PUT', `/admin/spots/${id}`, data),
  deleteSpot: (id) => request('DELETE', `/admin/spots/${id}`)
}
