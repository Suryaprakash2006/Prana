const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';

async function request(path, { method = 'GET', body, headers = {}, ...opts } = {}) {
  const serializedBody =
    body === undefined
      ? undefined
      : typeof body === 'string'
        ? body
        : JSON.stringify(body);

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      ...(serializedBody !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers
    },
    credentials: 'include',
    ...opts,
    body: serializedBody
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
  loginAdmin: (d) => request('/api/auth/login/admin', { method: 'POST', body: d }),
  updateProfile: (payload) =>
    request('/api/auth/profile', {
      method: 'PATCH',
      body: payload
    }),
  updatePassword: (payload) =>
    request('/api/auth/password', {
      method: 'PATCH',
      body: payload
    }),

};

/** Admin: Hospital verification endpoints */
export const adminAPI = {
  listHospitals: () => request('/api/hospitals'),
  listPendingHospitals: () => request('/api/hospitals/pending'),
  getHospital: (hospitalId) => request(`/api/hospitals/${hospitalId}`),
  verifyHospital: (hospitalId, verificationStatus) =>
    request(`/api/hospitals/${hospitalId}/verify`, {
      method: 'PATCH',
      body: { verificationStatus }
    })
};

/** Hospital: Doctor verification endpoints */
export const hospitalAPI = {
  listDoctorRequests: () => request('/api/doctors/requests'),
  verifyDoctor: (docId, verificationStatus) =>
    request(`/api/doctors/${docId}/verify`, {
      method: 'PATCH',
      body: { verificationStatus }
    }),
  listDoctors: () => request('/api/doctors/list'),
  revokeDoctor: (docId) => request(`/api/doctors/${docId}/revoke`, { method: 'DELETE' })
};

/** Doctor: Hospital application endpoints */
export const doctorAPI = {
  listVerifiedHospitals: () => request('/api/hospitals/verified'),
  submitVerificationRequest: (hospitalId) =>
    request('/api/doctors/request-verification', { method: 'POST', body: { hospitalId } })
};

/** Public/Authenticated: Nearby hospitals */
export const nearbyAPI = {
  findNearbyHospitals: (lat, lon, radiusKm) => {
    const params = new URLSearchParams({ lat: String(lat), lon: String(lon) });
    if (radiusKm) params.set('radiusKm', String(radiusKm));
    return request(`/api/hospitals/nearby?${params.toString()}`);
  }
};

/** Patients: Emergency summary endpoints */
export const patientsAPI = {
  getEmergencySummary: (patientId) =>
    request(`/api/patients/${encodeURIComponent(patientId)}/emergency-summary`),
  updateEmergencySummary: (patientId, payload) =>
    request(`/api/patients/${encodeURIComponent(patientId)}/emergency-summary`, {
      method: 'PUT',
      body: payload
    })
};

/** Stage 3: Consents */
export const consentsAPI = {
  list: () => request('/api/consents'),
  grant: (d) => request('/api/consents', { method: 'POST', body: d }),
  request: (d) => request('/api/consents', { method: 'POST', body: d }), // doctor requests consent
  approve: (id) => request(`/api/consents/${id}/approve`, { method: 'PATCH' }),
  revoke: (id) => request(`/api/consents/${id}/revoke`, { method: 'PATCH' })
};

/** Stage 3: Medical Records */
export const recordsAPI = {
  list: () => request('/api/records'),
  get: (id) => request(`/api/records/${id}`),
  create: (d) => request('/api/records', { method: 'POST', body: d }),
  update: (id, d) => request(`/api/records/${id}`, { method: 'PATCH', body: d }),
  uploadImages: async (patientId, files) => {
    const formData = new FormData();
    formData.append('patientId', patientId);
    files.forEach((f) => formData.append('files', f));

    const res = await fetch(`${API_BASE}/api/records/uploads`, {
      method: 'POST',
      credentials: 'include',
      body: formData
    });

    let data = null;
    if ((res.headers.get('content-type') || '').includes('application/json')) {
      data = await res.json();
    }
    if (!res.ok) {
      const err = new Error(data?.error || `Upload failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

};

/** Stage 3: Appointments */
export const appointmentsAPI = {
  list: () => request('/api/appointments'),
  create: (d) => request('/api/appointments', { method: 'POST', body: d }),
  updateStatus: (id, status) =>
    request(`/api/appointments/${id}/status`, { method: 'PATCH', body: { status } })
};

/** Stage 3: Audit Logs */
export const auditAPI = {
  list: () => request('/api/audit')
};