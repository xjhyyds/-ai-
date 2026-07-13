const BASE = '/api'

function headers() {
  const h = { 'Content-Type': 'application/json' }
  const token = localStorage.getItem('token')
  if (token) h['Authorization'] = `Bearer ${token}`
  return h
}

async function request(method, path, body) {
  const opts = { method, headers: headers() }
  if (body) opts.body = JSON.stringify(body)
  const res = await fetch(BASE + path, opts)
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || '请求失败')
  return data
}

export const api = {
  // Auth
  register: (username, password) => request('POST', '/auth/register', { username, password }),
  login: (username, password) => request('POST', '/auth/login', { username, password }),
  getMe: () => request('GET', '/auth/me'),
  updatePreferences: (preferences) => request('PATCH', '/auth/me/preferences', { preferences }),

  // Spots
  getSpots: (params) => {
    const q = new URLSearchParams(params || {}).toString()
    return request('GET', `/spots${q ? '?' + q : ''}`)
  },
  getSpot: (id) => request('GET', `/spots/${id}`),

  // Routes
  getRoutes: (type) => request('GET', '/routes' + (type ? `?type=${type}` : '')),
  getRoute: (id) => request('GET', `/routes/${id}`),

  // Chat
  getSessions: () => request('GET', '/chat/sessions'),
  getSession: (id) => request('GET', `/chat/sessions/${id}`),
  createSession: () => request('POST', '/chat/sessions'),
  deleteSession: (id) => request('DELETE', `/chat/sessions/${id}`),
  quickQuestions: () => request('GET', '/quick-questions'),

  // Feedback
  submitFeedback: (data) => request('POST', '/feedback', data),

  // Recommendations
  getRecommendations: () => request('GET', '/recommend'),

  // TTS
  synthesizeTTS: (text, options) => request('POST', '/tts/synthesize', { text, ...options })
}

// SSE chat stream
export function chatStream(message, sessionId, inputType = 'text') {
  const token = localStorage.getItem('token')
  return fetch(BASE + '/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ message, sessionId, inputType })
  })
}
