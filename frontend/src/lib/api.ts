import { firebaseStore } from "./firebaseStore";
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
const USE_FASTAPI_MODE = process.env.NEXT_PUBLIC_API_MODE === "fastapi";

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
    USE_FASTAPI_MODE
      ? apiRequest<AuthResponse>("/api/v1/auth/register", {
          method: "POST",
          body: JSON.stringify(body),
        })
      : firebaseStore.register(body),

  login: (body: { email: string; password: string }) =>
    USE_FASTAPI_MODE
      ? apiRequest<AuthResponse>("/api/v1/auth/login", {
          method: "POST",
          body: JSON.stringify(body),
        })
      : firebaseStore.login(body),

  loginWithGoogle: () => {
    if (USE_FASTAPI_MODE) {
      throw new ApiError("Google Sign-In memerlukan Firebase Auth.", 400);
    }
    return firebaseStore.loginWithGoogle();
  },

  demoLogin: () =>
    USE_FASTAPI_MODE
      ? apiRequest<AuthResponse>("/api/v1/auth/demo", { method: "POST" })
      : firebaseStore.demoLogin(),

  logout: async () => {
    setAuthToken(null);
    if (!USE_FASTAPI_MODE) {
      await firebaseStore.logout();
    }
  },

  me: () =>
    USE_FASTAPI_MODE ? apiRequest<UserSummary>("/api/v1/auth/me") : firebaseStore.me(),

  getDashboard: () =>
    USE_FASTAPI_MODE
      ? apiRequest<DashboardPayload>("/api/v1/dashboard")
      : firebaseStore.getDashboard(),

  markNotificationRead: async (id: string) => {
    if (USE_FASTAPI_MODE) {
      return apiRequest<{ id: string; is_read: boolean }>(
        `/api/v1/dashboard/notifications/${id}/read`,
        { method: "PATCH" }
      );
    }
    await firebaseStore.markNotificationRead(id);
    return { id, is_read: true };
  },

  getOralFilm: () =>
    USE_FASTAPI_MODE
      ? apiRequest<OralFilmOverview>("/api/v1/oral-film")
      : firebaseStore.getOralFilmOverview(),

  createOralFilmLog: (body: {
    slot_key: "morning" | "evening";
    taken_at?: string;
    dissolution_confirmed: boolean;
    status: "completed" | "skipped";
    complaint_notes?: string;
  }) =>
    USE_FASTAPI_MODE
      ? apiRequest<OralFilmLogItem>("/api/v1/oral-film/logs", {
          method: "POST",
          body: JSON.stringify(body),
        })
      : firebaseStore.createOralFilmLog(body),

  deleteOralFilmLog: async (id: string) => {
    if (USE_FASTAPI_MODE) {
      return apiRequest<{ status: string; id: string }>(`/api/v1/oral-film/logs/${id}`, {
        method: "DELETE",
      });
    }
    await firebaseStore.deleteOralFilmLog(id);
    return { status: "deleted", id };
  },

  getScreeningOverview: () =>
    USE_FASTAPI_MODE
      ? apiRequest<ScreeningOverview>("/api/v1/screening")
      : firebaseStore.getScreeningOverview(),

  analyzeScreeningImage: (file: File, sourceType: "camera" | "upload" | "demo_sample") => {
    if (!USE_FASTAPI_MODE) {
      return firebaseStore.analyzeScreeningImage(
        file,
        sourceType === "camera" ? "camera" : "upload"
      );
    }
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
    USE_FASTAPI_MODE
      ? apiRequest<ColorimetricResult>(
          `/api/v1/screening/demo-sample?sample_kind=${sampleKind}`,
          { method: "POST" }
        )
      : firebaseStore.runScreeningDemoSample(sampleKind),

  getProgress: (params: { start_date?: string; end_date?: string; domain?: string }) => {
    if (!USE_FASTAPI_MODE) {
      return firebaseStore.getProgress({
        start_date: params.start_date,
        end_date: params.end_date,
        domain: (params.domain as "all" | "oral_film" | "colorimetric") || "all",
      });
    }
    const sp = new URLSearchParams();
    if (params.start_date) sp.set("start_date", params.start_date);
    if (params.end_date) sp.set("end_date", params.end_date);
    if (params.domain) sp.set("domain", params.domain);
    const qs = sp.toString();
    return apiRequest<ProgressPayload>(`/api/v1/progress${qs ? `?${qs}` : ""}`);
  },

  getEducation: () =>
    USE_FASTAPI_MODE
      ? apiRequest<EducationPayload>("/api/v1/education")
      : firebaseStore.getEducation(),

  getProfile: () =>
    USE_FASTAPI_MODE
      ? apiRequest<UserProfileData>("/api/v1/profile")
      : firebaseStore.getProfile(),

  updateProfile: (body: Record<string, unknown>) =>
    USE_FASTAPI_MODE
      ? apiRequest<UserProfileData>("/api/v1/profile", {
          method: "PUT",
          body: JSON.stringify(body),
        })
      : firebaseStore.updateProfile(body),

  updateSettings: (body: Record<string, unknown>) =>
    USE_FASTAPI_MODE
      ? apiRequest<UserProfileData>("/api/v1/profile/settings", {
          method: "PUT",
          body: JSON.stringify(body),
        })
      : firebaseStore.updateSettings(body),

  listRiskAssessments: () =>
    USE_FASTAPI_MODE
      ? apiRequest<RiskAssessmentItem[]>("/api/v1/profile/risk-assessments")
      : firebaseStore.getRiskAssessments(),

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
    USE_FASTAPI_MODE
      ? apiRequest<RiskAssessmentItem>("/api/v1/profile/risk-assessments", {
          method: "POST",
          body: JSON.stringify(body),
        })
      : firebaseStore.createRiskAssessment(body),

  downloadExport: async (format: "json" | "csv") => {
    let blob: Blob;
    if (USE_FASTAPI_MODE) {
      const token = getAuthToken();
      const resp = await fetch(`${API_BASE}/api/v1/profile/export?format=${format}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!resp.ok) {
        throw new ApiError("Failed to export data", resp.status);
      }
      blob = await resp.blob();
    } else {
      blob = await firebaseStore.exportHistoryBlob(format);
    }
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
