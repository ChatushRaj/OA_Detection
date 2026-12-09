// Typed client for the Flask backend (backend/app.py and routes_*.py).
// The token from /api/auth/login is kept in localStorage under "oa_token" by AuthContext.

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").replace(/\/$/, "");

// ── Types (mirror the to_dict() methods in backend/database.py) ──

export interface UserData {
  id: number;
  username: string;
  role: "doctor" | "patient" | "admin";
  full_name: string;
  email: string;
  created_at?: string | null;
}

export interface PatientData {
  id: number;
  user_id: number | null;
  name: string;
  age: number | null;
  gender: string | null;
  phone: string | null;
  doctor_id: number | null;
  doctor_name: string | null;
  created_at: string | null;
  scan_count: number;
  username?: string | null;
  credentials?: { username: string; password: string };
}

export interface Suggestions {
  summary?: string;
  recommendations?: string[];
  lifestyle?: string;
  urgency?: "Low" | "Moderate" | "High" | "Urgent" | string;
}

export interface ScanData {
  id: number;
  patient_id: number;
  patient_name: string | null;
  image_path: string;
  predicted_class: string;
  confidence: number | null;
  grade_index: number | null;
  all_probabilities: Record<string, number>;
  suggestions: Suggestions;
  notes: string | null;
  uploaded_by: number | null;
  uploader_name: string | null;
  created_at: string | null;
}

export interface PredictionResponse {
  predicted_class: string;
  confidence: number;
  grade_index: number;
  all_probabilities: Record<string, number>;
  suggestions: Suggestions;
  warning?: string;
}

export interface AuditLogData {
  id: number;
  user_id: number | null;
  user_name: string;
  action: string;
  resource: string | null;
  details: Record<string, unknown>;
  ip_address: string | null;
  timestamp: string | null;
}

export interface StatsData {
  total_users: number;
  total_doctors: number;
  total_patients: number;
  total_patient_records: number;
  total_scans: number;
  total_logs: number;
}

// ── Low-level request helper ──

function getToken(): string | null {
  try {
    return typeof window === "undefined" ? null : localStorage.getItem("oa_token");
  } catch {
    return null;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, headers });
  } catch {
    throw new Error(`Cannot reach the medical server at ${API_URL}. Please ensure the backend is running.`);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("oa_token");
      localStorage.removeItem("oa_user");
    }
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

const json = (body: unknown) => JSON.stringify(body);

// ── Prediction (no stored record) ──

export function predictImage(file: File): Promise<PredictionResponse> {
  const form = new FormData();
  form.append("image_file", file);
  return request<PredictionResponse>("/predict", { method: "POST", body: form });
}

// ── Patients ──

export const getPatients = () => request<{ patients: PatientData[] }>("/api/patients");

export const createPatient = (payload: Partial<PatientData>) =>
  request<{ patient: PatientData; message: string }>("/api/patients", { method: "POST", body: json(payload) });

export const updatePatient = (id: number, payload: Partial<PatientData>) =>
  request<{ patient: PatientData; message: string }>(`/api/patients/${id}`, { method: "PUT", body: json(payload) });

export const deletePatient = (id: number) =>
  request<{ message: string }>(`/api/patients/${id}`, { method: "DELETE" });

// ── Scans ──

export function getScans(patientId?: number) {
  const q = patientId ? `?patient_id=${patientId}` : "";
  return request<{ scans: ScanData[] }>(`/api/scans${q}`);
}

export function uploadScan(patientId: number, file: File, notes = "") {
  const form = new FormData();
  form.append("image_file", file);
  form.append("patient_id", String(patientId));
  if (notes) form.append("notes", notes);
  return request<{ scan: ScanData; message: string; warning?: string }>("/api/scans/upload", { method: "POST", body: form });
}

export const updateScan = (id: number, payload: { notes?: string }) =>
  request<{ scan: ScanData; message: string }>(`/api/scans/${id}`, { method: "PUT", body: json(payload) });

export const deleteScan = (id: number) => request<{ message: string }>(`/api/scans/${id}`, { method: "DELETE" });

export function getScanImageUrl(id: number): string {
  return `${API_URL}/api/scans/${id}/image?token=${encodeURIComponent(getToken() || "")}`;
}

/** Download scans as CSV via the backend /api/scans/export endpoint. */
export async function exportScans(patientId?: number, scanIds: number[] = []): Promise<void> {
  const params = new URLSearchParams();
  if (patientId) params.set("patient_id", String(patientId));
  if (scanIds.length) params.set("scan_ids", scanIds.join(","));
  const res = await fetch(`${API_URL}/api/scans/export?${params}`, {
    headers: { Authorization: `Bearer ${getToken() || ""}` },
  });
  if (!res.ok) throw new Error("Export failed");
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `oa_scans_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Build a PDF report of the given scans in the browser. */
export async function exportScansPdf(scans: ScanData[], title = "Scan Report"): Promise<void> {
  if (!scans.length) return;
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text(title.replace(/_/g, " "), 14, 18);
  doc.setFontSize(9);
  doc.setTextColor(110);
  doc.text(`Knee OA severity grading (EfficientNetV2-S + MSCCM) - generated ${new Date().toLocaleString()}`, 14, 25);
  autoTable(doc, {
    startY: 31,
    head: [["Scan", "Patient", "Date", "KL grade", "Confidence", "Notes"]],
    body: scans.map((s) => [
      `#${s.id}`,
      s.patient_name || "-",
      s.created_at ? new Date(s.created_at).toLocaleDateString() : "-",
      s.predicted_class,
      s.confidence != null ? `${(s.confidence * 100).toFixed(1)}%` : "-",
      s.notes || "",
    ]),
    styles: { fontSize: 9 },
    headStyles: { fillColor: [37, 99, 235] },
  });
  doc.setFontSize(8);
  doc.text("Decision support only. Findings must be confirmed by a qualified clinician.", 14, doc.internal.pageSize.getHeight() - 10);
  doc.save(`${title.replace(/\s+/g, "_")}.pdf`);
}

// ── Admin ──

export const getUsers = () => request<{ users: UserData[] }>("/api/admin/users");

export const createUser = (payload: { username: string; password: string; role: string; full_name: string; email?: string }) =>
  request<{ user: UserData; message: string }>("/api/admin/users", { method: "POST", body: json(payload) });

export const getAuditLogs = (limit = 100) => request<{ logs: AuditLogData[] }>(`/api/admin/logs?limit=${limit}`);

export const getStats = () => request<{ stats: StatsData }>("/api/admin/stats");

// ── Profile and chatbot ──

export const getProfile = () => request<{ user: UserData }>("/api/profile");

export const updateProfile = (payload: Record<string, string>) =>
  request<{ user: UserData; token: string; message: string }>("/api/profile", { method: "PUT", body: json(payload) });

export const sendChatMessage = (message: string) =>
  request<{ reply: string }>("/api/chat", { method: "POST", body: json({ message }) });
