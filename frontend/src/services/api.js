const BASE = '/api'

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) }
  if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }
  const res = await fetch(`${BASE}${path}`, { ...options, headers })
  if (res.status === 204) return null

  let data = null
  const contentType = res.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    data = await res.json()
  } else {
    const text = await res.text()
    data = text ? { message: text } : null
  }

  if (!res.ok) {
    const message = data?.error?.message || data?.message || `Yêu cầu thất bại (${res.status}).`
    const err = new Error(message)
    err.status = res.status
    err.code = data?.error?.code
    throw err
  }
  return data
}

export const api = {
  health: () => request('/health'),
  getQuota: () => request('/aps/quota'),
  getApsToken: () => request('/aps/token'),

  listProjects: () => request('/projects'),
  createSample: () => request('/projects/sample', { method: 'POST' }),
  uploadProject: (file, name) => {
    const form = new FormData()
    form.append('file', file)
    if (name) form.append('name', name)
    return request('/projects/upload', { method: 'POST', body: form })
  },
  getProject: (id) => request(`/projects/${encodeURIComponent(id)}`),
  getStatus: (id) => request(`/projects/${encodeURIComponent(id)}/status`),
  retryProject: (id) => request(`/projects/${encodeURIComponent(id)}/retry`, { method: 'POST' }),
  saveDwgInputs: (id, inputs) =>
    request(`/projects/${encodeURIComponent(id)}/dwg-inputs`, {
      method: 'PUT',
      body: JSON.stringify(inputs),
    }),
  saveBaselineSpecs: (id, specs) =>
    request(`/projects/${encodeURIComponent(id)}/baseline-specs`, {
      method: 'PUT',
      body: JSON.stringify(specs),
    }),
  deleteProject: (id) => request(`/projects/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getElements: (id) => request(`/projects/${encodeURIComponent(id)}/elements`),
  getEstimate: (id, scenarioId) => {
    const q = scenarioId && scenarioId !== 'baseline' ? `?scenario_id=${encodeURIComponent(scenarioId)}` : ''
    return request(`/projects/${encodeURIComponent(id)}/estimate${q}`)
  },
  saveOverrides: (id, payload) =>
    request(`/projects/${encodeURIComponent(id)}/overrides`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  listScenarios: (id) => request(`/projects/${encodeURIComponent(id)}/scenarios`),
  createScenario: (id, payload) =>
    request(`/projects/${encodeURIComponent(id)}/scenarios`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateScenario: (id, sid, payload) =>
    request(`/projects/${encodeURIComponent(id)}/scenarios/${encodeURIComponent(sid)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteScenario: (id, sid) =>
    request(`/projects/${encodeURIComponent(id)}/scenarios/${encodeURIComponent(sid)}`, {
      method: 'DELETE',
    }),

  listComments: (id, status = 'all') =>
    request(`/projects/${encodeURIComponent(id)}/comments?status=${encodeURIComponent(status)}`),
  createComment: (id, payload) =>
    request(`/projects/${encodeURIComponent(id)}/comments`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateComment: (id, cid, payload) =>
    request(`/projects/${encodeURIComponent(id)}/comments/${encodeURIComponent(cid)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteComment: (id, cid) =>
    request(`/projects/${encodeURIComponent(id)}/comments/${encodeURIComponent(cid)}`, {
      method: 'DELETE',
    }),

  exportCsvUrl: (id, scenarioId) => {
    const q = scenarioId && scenarioId !== 'baseline' ? `&scenario_id=${encodeURIComponent(scenarioId)}` : ''
    return `${BASE}/projects/${encodeURIComponent(id)}/export?format=csv${q}`
  },
}
