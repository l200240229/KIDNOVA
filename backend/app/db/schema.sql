-- Reference PostgreSQL 18 DDL for KIDNOVA
-- Domains are intentionally isolated:
--   1) Identity & Health Profile (users, user_profiles, user_consent_settings)
--   2) Oral Film Therapy Support (oral_film_protocols, oral_film_logs)
--   3) Digital Colorimetry (colorimetric_calibrations, colorimetric_analyses)
--   4) Risk Factor Questionnaire (risk_assessments)
--   5) Notifications (notifications)

CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    preferred_language VARCHAR(8) NOT NULL DEFAULT 'id',
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_profiles (
    user_id VARCHAR(36) PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    age INTEGER,
    sex VARCHAR(32),
    has_diabetes BOOLEAN NOT NULL DEFAULT FALSE,
    diabetes_type VARCHAR(40),
    diabetes_duration_years DOUBLE PRECISION,
    has_hypertension BOOLEAN NOT NULL DEFAULT FALSE,
    has_kidney_family_history BOOLEAN NOT NULL DEFAULT FALSE,
    prior_uacr_known BOOLEAN NOT NULL DEFAULT FALSE,
    prior_egfr_known BOOLEAN NOT NULL DEFAULT FALSE,
    encrypted_health_notes TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_consent_settings (
    user_id VARCHAR(36) PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    health_data_consent BOOLEAN NOT NULL DEFAULT TRUE,
    consent_version VARCHAR(32) NOT NULL DEFAULT 'v1.0',
    consent_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    usage_reminder_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    screening_reminder_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    morning_reminder_time VARCHAR(16) NOT NULL DEFAULT '07:00',
    evening_reminder_time VARCHAR(16) NOT NULL DEFAULT '20:00',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS oral_film_protocols (
    id VARCHAR(36) PRIMARY KEY,
    code VARCHAR(64) NOT NULL UNIQUE,
    name_id VARCHAR(200) NOT NULL,
    name_en VARCHAR(200) NOT NULL,
    frequency_per_day INTEGER NOT NULL,
    dissolution_seconds INTEGER NOT NULL,
    post_use_wait_minutes INTEGER NOT NULL,
    schedule_slots JSONB NOT NULL,
    composition_summary_id TEXT NOT NULL,
    composition_summary_en TEXT NOT NULL,
    is_simulation BOOLEAN NOT NULL DEFAULT TRUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS oral_film_logs (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    protocol_id VARCHAR(36) NOT NULL REFERENCES oral_film_protocols(id) ON DELETE RESTRICT,
    slot_key VARCHAR(32) NOT NULL,
    taken_at TIMESTAMPTZ NOT NULL,
    dissolution_confirmed BOOLEAN NOT NULL DEFAULT TRUE,
    status VARCHAR(24) NOT NULL DEFAULT 'completed',
    encrypted_complaint_notes TEXT,
    is_simulation BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_oral_film_logs_user_taken ON oral_film_logs(user_id, taken_at DESC);

CREATE TABLE IF NOT EXISTS colorimetric_calibrations (
    id VARCHAR(36) PRIMARY KEY,
    code VARCHAR(64) NOT NULL UNIQUE,
    name_id VARCHAR(200) NOT NULL,
    name_en VARCHAR(200) NOT NULL,
    baseline_rgb JSONB NOT NULL,
    baseline_hsv JSONB NOT NULL,
    baseline_lab JSONB NOT NULL,
    quality_thresholds JSONB NOT NULL,
    calibration_params JSONB NOT NULL,
    is_simulation BOOLEAN NOT NULL DEFAULT TRUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS colorimetric_analyses (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    calibration_id VARCHAR(36) NOT NULL REFERENCES colorimetric_calibrations(id) ON DELETE RESTRICT,
    captured_at TIMESTAMPTZ NOT NULL,
    source_type VARCHAR(24) NOT NULL DEFAULT 'upload',
    image_format VARCHAR(16) NOT NULL,
    quality_passed BOOLEAN NOT NULL,
    sharpness_score DOUBLE PRECISION NOT NULL,
    lighting_score DOUBLE PRECISION NOT NULL,
    position_score DOUBLE PRECISION NOT NULL,
    film_detected BOOLEAN NOT NULL,
    quality_issues JSONB NOT NULL DEFAULT '[]'::jsonb,
    roi_bbox JSONB NOT NULL,
    rgb_mean JSONB NOT NULL,
    hsv_mean JSONB NOT NULL,
    lab_mean JSONB NOT NULL,
    delta_e_76 DOUBLE PRECISION NOT NULL,
    delta_e_2000 DOUBLE PRECISION NOT NULL,
    intensity_change_pct DOUBLE PRECISION NOT NULL,
    aunp_shift_index DOUBLE PRECISION NOT NULL,
    baseline_comparison JSONB NOT NULL,
    is_simulation BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_colorimetric_user_captured ON colorimetric_analyses(user_id, captured_at DESC);

CREATE TABLE IF NOT EXISTS risk_assessments (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assessed_at TIMESTAMPTZ NOT NULL,
    encrypted_answers TEXT NOT NULL,
    factor_count INTEGER NOT NULL,
    summary_tier VARCHAR(32) NOT NULL,
    recommendations_id JSONB NOT NULL,
    recommendations_en JSONB NOT NULL,
    uacr_egfr_advised BOOLEAN NOT NULL DEFAULT TRUE,
    is_simulation BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_risk_assessments_user_assessed ON risk_assessments(user_id, assessed_at DESC);

CREATE TABLE IF NOT EXISTS notifications (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category VARCHAR(32) NOT NULL,
    title_id VARCHAR(180) NOT NULL,
    title_en VARCHAR(180) NOT NULL,
    message_id TEXT NOT NULL,
    message_en TEXT NOT NULL,
    target_route VARCHAR(64) NOT NULL DEFAULT '/dashboard',
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    is_simulation BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_notifications_user_created ON notifications(user_id, created_at DESC);
