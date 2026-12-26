const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';

async function request(path, { method = 'GET', body, headers = {}, ...opts } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    credentials: 'include',
    ...opts,
    body: body ? JSON.stringify(body) : undefined
  });

  let data = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await res.json();
  }

  if (!res.ok) {
    const err = new Error(data && data.error ? data.error : `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const authAPI = {
  me: () => request('/api/auth/me'),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  registerPatient: (d) => request('/api/auth/register/patient', { method: 'POST', body: d }),
  registerDoctor: (d) => request('/api/auth/register/doctor', { method: 'POST', body: d }),
  registerHospital: (d) => request('/api/auth/register/hospital', { method: 'POST', body: d }),
  loginPatient: (d) => request('/api/auth/login/patient', { method: 'POST', body: d }),
  loginDoctor: (d) => request('/api/auth/login/doctor', { method: 'POST', body: d }),
  loginHospital: (d) => request('/api/auth/login/hospital', { method: 'POST', body: d }),
  loginAdmin: (d) => request('/api/auth/login/admin', { method: 'POST', body: d })
};
