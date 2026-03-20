/**
 * RouteOptimizer API client
 * All API calls go through this module. Handles auth token, base URL, and errors.
 */

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/v1';

// ── Token storage ──────────────────────────────────────────────────────────────
export function getToken(): string | null {
  return localStorage.getItem('ro_token');
}
export function setToken(token: string) {
  localStorage.setItem('ro_token', token);
}
export function clearToken() {
  localStorage.removeItem('ro_token');
}
export function getSessionId(): string | null {
  return localStorage.getItem('ro_session_id');
}
export function setSessionId(id: string) {
  localStorage.setItem('ro_session_id', id);
}

// ── HTTP helpers ───────────────────────────────────────────────────────────────
async function request<T>(
  method: string, path: string, body?: unknown, auth = true
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error || 'API error'), { code: data.code, details: data.details });
  return data as T;
}

const get  = <T>(path: string, auth = true) => request<T>('GET',    path, undefined, auth);
const post = <T>(path: string, body: unknown, auth = true) => request<T>('POST',   path, body, auth);
const put  = <T>(path: string, body: unknown)  => request<T>('PUT',    path, body);
const patch= <T>(path: string, body: unknown)  => request<T>('PATCH',  path, body);
const del  = <T>(path: string) => request<T>('DELETE', path);

// ── Auth ───────────────────────────────────────────────────────────────────────
export async function fetchDevToken(): Promise<string> {
  const data = await post<{ accessToken: string }>('/auth/token', { clientId: 'routeoptimizer-dev' }, false);
  setToken(data.accessToken);
  return data.accessToken;
}

// ── Sessions ──────────────────────────────────────────────────────────────────
export async function createSession(body: {
  depotAddress: string; depotLat: number; depotLng: number;
  truckCount: number; name?: string;
}): Promise<{ sessionId: string; status: string; createdAt: string }> {
  return post('/sessions', body);
}

export async function getSession(sessionId: string) {
  return get<{ session: any; stops: any[]; trucks: any[]; optimization: any }>(`/sessions/${sessionId}`);
}

export async function updateSession(sessionId: string, body: Partial<{
  name: string; truckCount: number; depotLat: number; depotLng: number; depotAddress: string;
}>) {
  return patch<any>(`/sessions/${sessionId}`, body);
}

// ── Stops ─────────────────────────────────────────────────────────────────────
export async function getStops(sessionId: string, filters?: { truckId?: number; status?: string }) {
  let path = `/sessions/${sessionId}/stops`;
  if (filters) {
    const params = new URLSearchParams();
    if (filters.truckId) params.set('truckId', String(filters.truckId));
    if (filters.status)  params.set('status',  filters.status);
    if (params.toString()) path += `?${params}`;
  }
  return get<{ stops: any[]; total: number }>(path);
}

export async function addStop(sessionId: string, body: {
  address: string; lat?: number; lng?: number; truckId?: number;
}) {
  return post<any>(`/sessions/${sessionId}/stops`, body);
}

export async function updateStop(sessionId: string, stopId: string, body: any) {
  return put<any>(`/sessions/${sessionId}/stops/${stopId}`, body);
}

export async function deleteStop(sessionId: string, stopId: string) {
  return del<void>(`/sessions/${sessionId}/stops/${stopId}`);
}

export async function reorderStops(sessionId: string, stopIds: string[]) {
  return put<{ message: string; updatedCount: number }>(`/sessions/${sessionId}/stops/reorder`, { stopIds });
}

export async function loadSampleStops(sessionId: string) {
  return get<{ stops: any[]; message: string }>(`/sessions/${sessionId}/stops/samples`);
}

// ── Trucks ────────────────────────────────────────────────────────────────────
export async function getTrucks(sessionId: string) {
  return get<{ trucks: any[] }>(`/sessions/${sessionId}/trucks`);
}

// ── Geocoding ─────────────────────────────────────────────────────────────────
export async function geocodeAddress(address: string) {
  return get<{ lat: number; lng: number; formattedAddress: string }>(`/geocode?address=${encodeURIComponent(address)}`);
}

export async function reverseGeocode(lat: number, lng: number) {
  return get<{ address: string; lat: number; lng: number }>(`/reverse-geocode?lat=${lat}&lng=${lng}`);
}

// ── Optimization ──────────────────────────────────────────────────────────────
export async function startOptimization(sessionId: string, body: {
  algorithm: string; truckCount: number; depotLat: number; depotLng: number;
  optimizationGoal: string;
}) {
  return post<{ jobId: string; sessionId: string; status: string; estimatedDurationSeconds: number }>(
    `/sessions/${sessionId}/optimize`, body
  );
}

export async function getOptimizationStatus(sessionId: string) {
  return get<{
    jobId: string; status: string; progressPercent: number; message: string;
    result: { routes: any[]; analytics: any } | null;
  }>(`/sessions/${sessionId}/optimization/status`);
}

export async function getRoutes(sessionId: string) {
  return get<{ routes: any[]; analytics: any; optimizationId: string }>(`/sessions/${sessionId}/routes`);
}

// ── Export & Share ────────────────────────────────────────────────────────────
export async function exportPDF(sessionId: string) {
  const token = getToken();
  const res = await fetch(`${BASE_URL}/sessions/${sessionId}/export/pdf`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ includeMap: true, includeStopDetails: true, includeAnalytics: true }),
  });
  if (!res.ok) throw new Error('PDF export failed');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `routes-${new Date().toISOString().slice(0, 10)}.pdf`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function shareRoute(sessionId: string, expiresInHours = 24) {
  return post<{ shareToken: string; shareUrl: string; expiresAt: string }>(
    `/sessions/${sessionId}/share`, { expiresInHours }
  );
}
