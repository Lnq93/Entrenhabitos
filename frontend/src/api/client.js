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
export const updateMyProfile = (payload) =>
  apiRequest('/api/auth/me/profile', { method: 'PATCH', body: payload });
export const changeMyPassword = (payload) =>
  apiRequest('/api/auth/me/password', { method: 'PATCH', body: payload });
export const logoutAllSessions = (keepCurrent = true) =>
  apiRequest('/api/auth/me/logout-all', { method: 'POST', body: { keepCurrent } });
export const forgotPassword = (email) =>
  apiRequest('/api/auth/forgot-password', { method: 'POST', body: { email }, token: '' });
export const resetPassword = (payload) =>
  apiRequest('/api/auth/reset-password', { method: 'POST', body: payload, token: '' });
export const verifyEmail = (token) =>
  apiRequest('/api/auth/verify-email', { method: 'POST', body: { token }, token: '' });
export const resendVerification = () =>
  apiRequest('/api/auth/resend-verification', { method: 'POST' });

export const listWebAuthnCredentials = () => apiRequest('/api/auth/webauthn/credentials');
export const getWebAuthnRegisterOptions = () =>
  apiRequest('/api/auth/webauthn/register/options', { method: 'POST', body: {} });
export const verifyWebAuthnRegister = (payload) =>
  apiRequest('/api/auth/webauthn/register/verify', { method: 'POST', body: payload });
export const deleteWebAuthnCredential = (id) =>
  apiRequest(`/api/auth/webauthn/credentials/${id}`, { method: 'DELETE' });
export const getWebAuthnLoginOptions = (email = '') =>
  apiRequest('/api/auth/webauthn/login/options', { method: 'POST', body: email ? { email } : {}, token: '' });
export const verifyWebAuthnLogin = (payload) =>
  apiRequest('/api/auth/webauthn/login/verify', { method: 'POST', body: payload, token: '' });

export const getVapidPublicKey = () => apiRequest('/api/push/vapid-public-key', { token: '' });
export const getPushStatus = () => apiRequest('/api/push/status');
export const subscribePush = (payload) => apiRequest('/api/push/subscribe', { method: 'POST', body: payload });
export const unsubscribePush = (endpoint = '') =>
  apiRequest('/api/push/subscribe', { method: 'DELETE', body: endpoint ? { endpoint } : {} });

export const getStudentSummary = (studentId) => apiRequest(`/api/students/${studentId}/summary`);
export const submitOnboarding = (studentId, answers) =>
  apiRequest(`/api/students/${studentId}/onboarding`, { method: 'POST', body: answers });
export const updateStudentPlan = (studentId, plan) =>
  apiRequest(`/api/students/${studentId}/plan`, { method: 'PUT', body: plan });
export const movePlanToWildcard = (studentId, fromOrdenDia = null) =>
  apiRequest(`/api/students/${studentId}/plan/move-to-wildcard`, {
    method: 'POST',
    body: fromOrdenDia ? { fromOrdenDia } : {}
  });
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
export const getAdminExecutiveReport = () => apiRequest('/api/admin/executive-report');
export const getAdminUsers = () => apiRequest('/api/admin/users');
export const revokeAdminUserSessions = (userId) =>
  apiRequest(`/api/admin/users/${userId}/revoke-sessions`, { method: 'POST', body: {} });
export const assignAdminUserCoach = (userId, coachId) =>
  apiRequest(`/api/admin/users/${userId}/coach`, { method: 'PATCH', body: { coachId } });
export const updateAdminUserStatus = (userId, activo) =>
  apiRequest(`/api/admin/users/${userId}/status`, { method: 'PATCH', body: { activo } });
export async function downloadAdminReport(format = 'json') {
  const token = getStoredToken();
  const res = await fetch(`/api/admin/export-report?format=${encodeURIComponent(format)}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });
  if (!res.ok) {
    throw new Error(`No se pudo descargar el reporte (${res.status})`);
  }
  const text = await res.text();
  return {
    text,
    filename: `entrenhabitos-reporte-${new Date().toISOString().slice(0, 10)}.${format === 'csv' ? 'csv' : 'json'}`
  };
}
