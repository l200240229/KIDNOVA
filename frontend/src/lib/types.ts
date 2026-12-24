export type Language = "id" | "en";

export interface UserSummary {
  id: string;
  email: string;
  full_name: string;
  preferred_language: Language;
  is_demo: boolean;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: UserSummary;
}

export interface ProtocolSlot {
  slot_key: "morning" | "evening";
  time: string;
  window: string;
  label_id: string;
  label_en: string;
  instruction_id: string;
  instruction_en: string;
}

export interface DashboardPayload {
  user: {
    id: string;
    full_name: string;
    preferred_language: Language;
    is_demo: boolean;
  };
  oral_film_summary: {
    protocol_code: string;
    protocol_name_id: string;
    protocol_name_en: string;
    frequency_per_day: number;
    today_completed_count: number;
    today_completed_slots: string[];
    adherence_7d_pct: number;
    schedule_slots: ProtocolSlot[];
    total_logs: number;
    last_log_at: string | null;
    is_simulation: boolean;
  };
  latest_screening: {
    id: string;
    captured_at: string;
    quality_passed: boolean;
    delta_e_76: number;
    delta_e_2000: number;
    intensity_change_pct: number;
    aunp_shift_index: number;
    rgb_mean: { r: number; g: number; b: number };
    lab_mean: { l: number; a: number; b: number };
    is_simulation: boolean;
  } | null;
  color_trend: Array<{
    id: string;
    captured_at: string;
    delta_e_2000: number;
    intensity_change_pct: number;
    aunp_shift_index: number;
    is_simulation: boolean;
  }>;
  latest_risk_summary: {
    id: string;
    assessed_at: string;
    factor_count: number;
    summary_tier: string;
    uacr_egfr_advised: boolean;
    is_simulation: boolean;
  } | null;
  notifications: Array<{
    id: string;
    category: string;
    title_id: string;
    title_en: string;
    message_id: string;
    message_en: string;
    target_route: string;
    is_read: boolean;
    is_simulation: boolean;
    created_at: string;
  }>;
  recommended_education: Array<{
    slug: string;
    category: string;
    title_id: string;
    title_en: string;
    summary_id: string;
    summary_en: string;
    read_minutes: number;
  }>;
  medical_disclaimer_id: string;
  medical_disclaimer_en: string;
}

export interface OralFilmLogItem {
  id: string;
  protocol_id: string;
  slot_key: "morning" | "evening";
  taken_at: string;
  dissolution_confirmed: boolean;
  status: "completed" | "skipped";
  complaint_notes: string | null;
  is_simulation: boolean;
  created_at: string;
}

export interface OralFilmOverview {
  protocol: {
    id: string;
    code: string;
    name_id: string;
    name_en: string;
    frequency_per_day: number;
    dissolution_seconds: number;
    post_use_wait_minutes: number;
    schedule_slots: ProtocolSlot[];
    composition_summary_id: string;
    composition_summary_en: string;
    is_simulation: boolean;
  };
  today_completed_slots: string[];
  adherence_7d_pct: number;
  logs: OralFilmLogItem[];
  product_science: {
    product_name: string;
    tagline: string;
    formulation: Array<{
      key: string;
      title_id: string;
      title_en: string;
      detail_id: string;
      detail_en: string;
    }>;
    how_to_use_steps: Array<{
      step: number;
      title_id: string;
      title_en: string;
      desc_id: string;
      desc_en: string;
    }>;
  };
  safety_info: {
    warnings_id: string[];
    warnings_en: string[];
  };
  medical_disclaimer_id: string;
  medical_disclaimer_en: string;
}

export interface QualityIssue {
  code: string;
  severity: string;
  message_id: string;
  message_en: string;
}

export interface ColorimetricResult {
  analysis_id: string | null;
  saved_to_history: boolean;
  captured_at: string;
  source_type: string;
  image_format: string;
  quality_passed: boolean;
  sharpness_score: number;
  lighting_score: number;
  position_score: number;
  film_detected: boolean;
  quality_issues: QualityIssue[];
  roi_bbox: {
    x: number;
    y: number;
    width: number;
    height: number;
    image_width: number;
    image_height: number;
    center_offset_ratio?: number;
  } | null;
  annotated_preview_base64: string | null;
  rgb_mean: { r: number; g: number; b: number } | null;
  hsv_mean: { h: number; s: number; v: number } | null;
  lab_mean: { l: number; a: number; b: number } | null;
  delta_e_76: number | null;
  delta_e_2000: number | null;
  intensity_change_pct: number | null;
  aunp_shift_index: number | null;
  baseline_comparison: {
    baseline_rgb: { r: number; g: number; b: number };
    baseline_lab: { l: number; a: number; b: number };
    delta_rgb?: { r: number; g: number; b: number };
    delta_l: number;
    delta_a: number;
    delta_b: number;
  } | null;
  calibration_code: string;
  is_simulation: boolean;
  non_diagnostic_notice_id: string;
  non_diagnostic_notice_en: string;
}

export interface ScreeningOverview {
  calibration: {
    code: string;
    name_id: string;
    name_en: string;
    baseline_rgb: { r: number; g: number; b: number };
    baseline_hsv: { h: number; s: number; v: number };
    baseline_lab: { l: number; a: number; b: number };
    quality_thresholds: Record<string, number>;
    calibration_params: Record<string, string | number>;
    is_simulation: boolean;
  };
  capture_guidelines: Array<{
    key: string;
    title_id: string;
    title_en: string;
    desc_id: string;
    desc_en: string;
  }>;
  history: Array<{
    id: string;
    captured_at: string;
    source_type: string;
    image_format: string;
    quality_passed: boolean;
    sharpness_score: number;
    lighting_score: number;
    position_score: number;
    film_detected: boolean;
    roi_bbox: Record<string, number>;
    rgb_mean: { r: number; g: number; b: number };
    hsv_mean: { h: number; s: number; v: number };
    lab_mean: { l: number; a: number; b: number };
    delta_e_76: number;
    delta_e_2000: number;
    intensity_change_pct: number;
    aunp_shift_index: number;
    baseline_comparison: {
      baseline_rgb: { r: number; g: number; b: number };
      baseline_lab: { l: number; a: number; b: number };
      delta_l: number;
      delta_a: number;
      delta_b: number;
    };
    is_simulation: boolean;
  }>;
  non_diagnostic_notice_id: string;
  non_diagnostic_notice_en: string;
}

export interface ProgressPayload {
  filters: {
    start_date: string | null;
    end_date: string | null;
    domain: string;
  };
  oral_film_logs: Array<{
    id: string;
    domain: "oral_film";
    slot_key: "morning" | "evening";
    taken_at: string;
    dissolution_confirmed: boolean;
    status: "completed" | "skipped";
    complaint_notes: string | null;
    is_simulation: boolean;
  }>;
  oral_film_frequency_series: Array<{
    date: string;
    completed: number;
    skipped: number;
  }>;
  colorimetric_analyses: Array<{
    id: string;
    domain: "colorimetric";
    captured_at: string;
    source_type: string;
    quality_passed: boolean;
    sharpness_score: number;
    lighting_score: number;
    position_score: number;
    rgb_mean: { r: number; g: number; b: number };
    hsv_mean: { h: number; s: number; v: number };
    lab_mean: { l: number; a: number; b: number };
    delta_e_76: number;
    delta_e_2000: number;
    intensity_change_pct: number;
    aunp_shift_index: number;
    baseline_comparison: {
      baseline_rgb: { r: number; g: number; b: number };
      baseline_lab: { l: number; a: number; b: number };
      delta_l: number;
      delta_a: number;
      delta_b: number;
    };
    is_simulation: boolean;
  }>;
  scientific_separation_notice_id: string;
  scientific_separation_notice_en: string;
}

export interface EducationArticle {
  slug: string;
  category: string;
  read_minutes: number;
  title_id: string;
  title_en: string;
  summary_id: string;
  summary_en: string;
  key_points_id: string[];
  key_points_en: string[];
  body_id: string;
  body_en: string;
}

export interface EducationPayload {
  articles: EducationArticle[];
  faqs: Array<{
    id: string;
    question_id: string;
    question_en: string;
    answer_id: string;
    answer_en: string;
  }>;
  medical_disclaimer_id: string;
  medical_disclaimer_en: string;
}

export interface UserProfileData {
  email: string;
  full_name: string;
  preferred_language: Language;
  age: number | null;
  sex: string | null;
  has_diabetes: boolean;
  diabetes_type: string | null;
  diabetes_duration_years: number | null;
  has_hypertension: boolean;
  has_kidney_family_history: boolean;
  prior_uacr_known: boolean;
  prior_egfr_known: boolean;
  health_notes: string | null;
  health_data_consent: boolean;
  consent_version: string;
  consent_updated_at: string | null;
  usage_reminder_enabled: boolean;
  screening_reminder_enabled: boolean;
  morning_reminder_time: string;
  evening_reminder_time: string;
}

export interface RiskAssessmentItem {
  id: string;
  assessed_at: string;
  factor_count: number;
  summary_tier: string;
  answers: Record<string, unknown>;
  recommendations_id: string[];
  recommendations_en: string[];
  uacr_egfr_advised: boolean;
  non_diagnostic_notice_id: string;
  non_diagnostic_notice_en: string;
  is_simulation: boolean;
}
