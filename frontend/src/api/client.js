const TOKEN_KEY = 'entrenhabitos_jwt_token';

export function getStoredToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Fallback silencioso si el storage esta bloqueado
  }
}

export class ApiError extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const authToken = token !== undefined ? token : getStoredToken();
  const headers = {};
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const errObj = payload?.error || {};
    throw new ApiError(
      response.status,
      errObj.code || 'HTTP_ERROR',
      errObj.message || `Error HTTP ${response.status}`,
      errObj.details || null
    );
  }
  return payload;
}

export const getHealth = () => apiRequest('/api/health', { token: '' });
export const getCatalogs = () => apiRequest('/api/catalogs', { token: '' });

export const getDemoAccounts = () => apiRequest('/api/auth/demo-accounts', { token: '' });
export const demoLogin = (identifier) =>
  apiRequest('/api/auth/demo-login', { method: 'POST', body: { identifier }, token: '' });
export const login = (credentials) =>
  apiRequest('/api/auth/login', { method: 'POST', body: credentials, token: '' });
export const register = (data) =>
  apiRequest('/api/auth/register', { method: 'POST', body: data, token: '' });
export const getMe = () => apiRequest('/api/auth/me');

export const getStudentSummary = (studentId) => apiRequest(`/api/students/${studentId}/summary`);
export const submitOnboarding = (studentId, answers) =>
  apiRequest(`/api/students/${studentId}/onboarding`, { method: 'POST', body: answers });
export const updateStudentPlan = (studentId, plan) =>
  apiRequest(`/api/students/${studentId}/plan`, { method: 'PUT', body: plan });
export const submitCheckIn = (studentId, checkIn) =>
  apiRequest(`/api/students/${studentId}/checkins`, { method: 'POST', body: checkIn });
export const sendInterventionFeedback = (studentId, appliedId, feedback) =>
  apiRequest(`/api/students/${studentId}/interventions/${appliedId}/feedback`, {
    method: 'POST',
    body: { feedback }
  });
export const markPrescriptionRead = (studentId, prescriptionId) =>
  apiRequest(`/api/students/${studentId}/prescriptions/${prescriptionId}/read`, { method: 'PATCH' });
export const scheduleInterview = (studentId, data) =>
  apiRequest(`/api/students/${studentId}/interviews`, { method: 'POST', body: data });

export const getCoachDashboard = () => apiRequest('/api/coach/dashboard');
export const searchCoachStudents = ({ q = '', risk = '' } = {}) => {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (risk) params.set('risk', risk);
  const qs = params.toString();
  return apiRequest(`/api/coach/students${qs ? `?${qs}` : ''}`);
};
export const getStudentDossier = (studentId) =>
  apiRequest(`/api/coach/students/${studentId}/dossier`);
export const createCoachPrescription = (studentId, payload) =>
  apiRequest(`/api/coach/students/${studentId}/prescriptions`, { method: 'POST', body: payload });
export const getCoachInterviews = () => apiRequest('/api/coach/interviews');
export const updateCoachInterview = (interviewId, payload) =>
  apiRequest(`/api/coach/interviews/${interviewId}`, { method: 'PATCH', body: payload });

export const getLegalDocuments = () => apiRequest('/api/legal/documents', { token: '' });
export const submitArrepentimiento = (payload) =>
  apiRequest('/api/legal/arrepentimiento', { method: 'POST', body: payload, token: '' });
export const getMyPrivacy = () => apiRequest('/api/legal/my-privacy');
export const updatePrivacyPreferences = (payload) =>
  apiRequest('/api/legal/my-privacy/preferences', { method: 'PATCH', body: payload });
export const exportMyData = () => apiRequest('/api/legal/my-data/export');
export const rectifyMyProfile = (payload) =>
  apiRequest('/api/legal/my-data/rectify', { method: 'PATCH', body: payload });
export const deleteMyAccount = (confirmacion) =>
  apiRequest('/api/legal/my-account', { method: 'DELETE', body: { confirmacion } });

export const getAdminTelemetry = () => apiRequest('/api/admin/telemetry');
export const getAdminSecurityLogs = ({ statusMin = '', codigoEvento = '', limit = 60 } = {}) => {
  const params = new URLSearchParams();
  if (statusMin) params.set('statusMin', String(statusMin));
  if (codigoEvento) params.set('codigoEvento', codigoEvento);
  if (limit) params.set('limit', String(limit));
  const qs = params.toString();
  return apiRequest(`/api/admin/security-logs${qs ? `?${qs}` : ''}`);
};
export const getAdminLegalAudit = (limit = 60) =>
  apiRequest(`/api/admin/legal-audit?limit=${encodeURIComponent(String(limit))}`);
export const updateAdminLegalRequest = (requestId, payload) =>
  apiRequest(`/api/admin/legal-requests/${requestId}`, { method: 'PATCH', body: payload });
export const changeAdminPassword = (payload) =>
  apiRequest('/api/admin/me/password', { method: 'PATCH', body: payload });
