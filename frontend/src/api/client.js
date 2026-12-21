const API_PREFIX = '/api/v1';

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function request(path, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' };
  const options = { method, credentials: 'include', headers };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${API_PREFIX}${path}`, options);
  } catch {
    throw new ApiError(
      'Could not reach the PulseWatch API. Check that the backend is running and try again.',
      0,
      'NETWORK_ERROR',
    );
  }

  let payload = null;
  if (response.status !== 204) {
    const text = await response.text();
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = null;
      }
    }
  }

  if (!response.ok) {
    throw new ApiError(
      payload?.error?.message || 'The request could not be completed.',
      response.status,
      payload?.error?.code || 'REQUEST_FAILED',
    );
  }

  return payload;
}

export const authApi = {
  register(credentials) {
    return request('/auth/register', { method: 'POST', body: credentials });
  },
  login(credentials) {
    return request('/auth/login', { method: 'POST', body: credentials });
  },
  logout() {
    return request('/auth/logout', { method: 'POST' });
  },
  me() {
    return request('/auth/me');
  },
};

export const monitorsApi = {
  list() { return request('/monitors'); },
  get(id) { return request(`/monitors/${id}`); },
  create(monitor) { return request('/monitors', { method: 'POST', body: monitor }); },
  update(id, monitor) { return request(`/monitors/${id}`, { method: 'PATCH', body: monitor }); },
  remove(id) { return request(`/monitors/${id}`, { method: 'DELETE' }); },
  check(id) { return request(`/monitors/${id}/check`, { method: 'POST' }); },
  checks(id, limit = 120) { return request(`/monitors/${id}/checks?limit=${limit}`); },
};

export const incidentsApi = {
  list() { return request('/incidents'); },
  update(id, values) { return request(`/incidents/${id}`, { method: 'PATCH', body: values }); },
};

export const alertsApi = {
  list() { return request('/alerts'); },
  create(channel) { return request('/alerts', { method: 'POST', body: channel }); },
  remove(id) { return request(`/alerts/${id}`, { method: 'DELETE' }); },
};

export const statusApi = {
  get(slug) { return request(`/status/${encodeURIComponent(slug)}`); },
};
