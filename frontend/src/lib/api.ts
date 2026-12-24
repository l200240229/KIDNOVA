import type {
  AuthResponse,
  ColorimetricResult,
  DashboardPayload,
  EducationPayload,
  OralFilmLogItem,
  OralFilmOverview,
  ProgressPayload,
  RiskAssessmentItem,
  ScreeningOverview,
  UserProfileData,
  UserSummary,
} from "./types";

const TOKEN_STORAGE_KEY = "kidnova_token";
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "";

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(init.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (!(init.body instanceof FormData) && !headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const errBody = await response.json();
      if (typeof errBody?.detail === "string") {
        detail = errBody.detail;
      } else if (Array.isArray(errBody?.detail)) {
        detail = errBody.detail.map((d: { msg?: string }) => d.msg).filter(Boolean).join(", ");
      }
    } catch {
      // keep default detail
    }
    throw new ApiError(detail, response.status);
  }

  return response.json() as Promise<T>;
}

export const apiClient = {
  register: (body: {
    email: string;
    password: string;
    full_name: string;
    preferred_language: "id" | "en";
    health_data_consent: boolean;
  }) =>
    apiRequest<AuthResponse>("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  login: (body: { email: string; password: string }) =>
    apiRequest<AuthResponse>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  demoLogin: () =>
    apiRequest<AuthResponse>("/api/v1/auth/demo", {
      method: "POST",
    }),

  me: () => apiRequest<UserSummary>("/api/v1/auth/me"),

  getDashboard: () => apiRequest<DashboardPayload>("/api/v1/dashboard"),

  markNotificationRead: (id: string) =>
    apiRequest<{ id: string; is_read: boolean }>(`/api/v1/dashboard/notifications/${id}/read`, {
      method: "PATCH",
    }),

  getOralFilm: () => apiRequest<OralFilmOverview>("/api/v1/oral-film"),

  createOralFilmLog: (body: {
    slot_key: "morning" | "evening";
    taken_at?: string;
    dissolution_confirmed: boolean;
    status: "completed" | "skipped";
    complaint_notes?: string;
  }) =>
    apiRequest<OralFilmLogItem>("/api/v1/oral-film/logs", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  deleteOralFilmLog: (id: string) =>
    apiRequest<{ status: string; id: string }>(`/api/v1/oral-film/logs/${id}`, {
      method: "DELETE",
    }),

  getScreeningOverview: () => apiRequest<ScreeningOverview>("/api/v1/screening"),

  analyzeScreeningImage: (file: File, sourceType: "camera" | "upload" | "demo_sample") => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("source_type", sourceType);
    return apiRequest<ColorimetricResult>("/api/v1/screening/analyze", {
      method: "POST",
      body: formData,
    });
  },

  runScreeningDemoSample: (
    sampleKind: "valid" | "valid_shifted" | "blurry" | "dark" | "empty" | "offcenter"
  ) =>
    apiRequest<ColorimetricResult>(`/api/v1/screening/demo-sample?sample_kind=${sampleKind}`, {
      method: "POST",
    }),

  getProgress: (params: { start_date?: string; end_date?: string; domain?: string }) => {
    const sp = new URLSearchParams();
    if (params.start_date) sp.set("start_date", params.start_date);
    if (params.end_date) sp.set("end_date", params.end_date);
    if (params.domain) sp.set("domain", params.domain);
    const qs = sp.toString();
    return apiRequest<ProgressPayload>(`/api/v1/progress${qs ? `?${qs}` : ""}`);
  },

  getEducation: () => apiRequest<EducationPayload>("/api/v1/education"),

  getProfile: () => apiRequest<UserProfileData>("/api/v1/profile"),

  updateProfile: (body: Record<string, unknown>) =>
    apiRequest<UserProfileData>("/api/v1/profile", {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  updateSettings: (body: Record<string, unknown>) =>
    apiRequest<UserProfileData>("/api/v1/profile/settings", {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  listRiskAssessments: () => apiRequest<RiskAssessmentItem[]>("/api/v1/profile/risk-assessments"),

  submitRiskAssessment: (body: {
    has_diabetes: boolean;
    diabetes_duration_years: number;
    has_hypertension: boolean;
    has_kidney_family_history: boolean;
    prior_uacr_done: boolean;
    prior_egfr_done: boolean;
    smoking: boolean;
    age_group: "under_35" | "35-44" | "45-59" | "60_plus";
  }) =>
    apiRequest<RiskAssessmentItem>("/api/v1/profile/risk-assessments", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  downloadExport: async (format: "json" | "csv") => {
    const token = getAuthToken();
    const resp = await fetch(`${API_BASE}/api/v1/profile/export?format=${format}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!resp.ok) {
      throw new ApiError("Failed to export data", resp.status);
    }
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kidnova-history.${format}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};
