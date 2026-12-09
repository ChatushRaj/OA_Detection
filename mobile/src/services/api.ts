// API client for the Flask backend, used by every screen.
// Set EXPO_PUBLIC_API_URL to your computer's LAN address when running on a phone,
// e.g. EXPO_PUBLIC_API_URL=http://192.168.1.20:5000 npx expo start
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const DEFAULT_URL = Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';
export const BASE_URL = (process.env.EXPO_PUBLIC_API_URL || DEFAULT_URL).replace(/\/$/, '');

type Json = Record<string, any>;

async function request<T = Json>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await AsyncStorage.getItem('token');
  const headers: Record<string, string> = { ...(init.headers as Record<string, string>) };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (init.body && !(init.body instanceof FormData)) headers['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, { ...init, headers });
  } catch {
    throw new Error(`Cannot reach the server at ${BASE_URL}. Check that the backend is running and EXPO_PUBLIC_API_URL is set.`);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as Json).error || `Request failed (${res.status})`);
  return data as T;
}

const body = (data: unknown) => JSON.stringify(data);

// Auth and profile
export const login = (username: string, password: string) =>
  request<{ token: string; user: any }>('/api/auth/login', { method: 'POST', body: body({ username, password }) });
export const getProfile = () => request<{ user: any }>('/api/profile');
export const updateProfile = (payload: Json) => request('/api/profile', { method: 'PUT', body: body(payload) });

// Patients
export const getPatients = () => request<{ patients: Json[] }>('/api/patients');
export const createPatient = (payload: Json) => request<{ patient: Json }>('/api/patients', { method: 'POST', body: body(payload) });
export const deletePatient = (id: number) => request(`/api/patients/${id}`, { method: 'DELETE' });
export const updatePatient = (id: number, payload: Json) => request(`/api/patients/${id}`, { method: 'PUT', body: body(payload) });

// Scans
export const getScans = (patientId?: number) =>
  request<{ scans: Json[] }>(`/api/scans${patientId ? `?patient_id=${patientId}` : ''}`);
export const getScan = (id: number) => request<{ scan: Json }>(`/api/scans/${id}`);
export const updateScan = (id: number, payload: Json) => request(`/api/scans/${id}`, { method: 'PUT', body: body(payload) });
export const deleteScan = (id: number) => request(`/api/scans/${id}`, { method: 'DELETE' });

/** Upload an X-ray picked with expo-image-picker and get the graded scan back. */
export async function uploadScan(patientId: number, image: { uri: string; name?: string; mimeType?: string }, notes = '') {
  const form = new FormData();
  const name = image.name || `xray_${Date.now()}.jpg`;
  const type = image.mimeType || (name.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg');
  if (Platform.OS === 'web') {
    const blob = await (await fetch(image.uri)).blob();
    form.append('image_file', blob, name);
  } else {
    form.append('image_file', { uri: image.uri, name, type } as any);
  }
  form.append('patient_id', String(patientId));
  if (notes) form.append('notes', notes);
  return request<{ scan: Json; message: string; warning?: string }>('/api/scans/upload', { method: 'POST', body: form });
}

// Admin
export const getUsers = () => request<{ users: Json[] }>('/api/admin/users');
export const createUser = (payload: Json) => request('/api/admin/users', { method: 'POST', body: body(payload) });
export const updateUser = (id: number, payload: Json) => request(`/api/admin/users/${id}`, { method: 'PUT', body: body(payload) });
export const deleteUser = (id: number) => request(`/api/admin/users/${id}`, { method: 'DELETE' });
export const getAuditLogs = (limit = 200) => request<{ logs: Json[] }>(`/api/admin/logs?limit=${limit}`);

// Assistant
export const sendChatMessage = (message: string) =>
  request<{ reply: string }>('/api/chat', { method: 'POST', body: body({ message }) });
