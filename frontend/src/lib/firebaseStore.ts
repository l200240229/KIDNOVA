import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as updateFirebaseAuthProfile,
  type User as FirebaseUser,
} from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { getFirebaseAuth, getFirebaseDb, googleProvider } from "./firebase";
import {
  CAPTURE_GUIDELINES,
  DEFAULT_CALIBRATION,
  DEFAULT_PROTOCOL,
  EDUCATION_ARTICLES,
  EDUCATION_FAQS,
  evaluateRiskAssessment,
  MEDICAL_DISCLAIMER_EN,
  MEDICAL_DISCLAIMER_ID,
  NON_DIAGNOSTIC_NOTICE_EN,
  NON_DIAGNOSTIC_NOTICE_ID,
  PRODUCT_SCIENCE,
  SAFETY_INFO,
} from "./staticData";
import type {
  AuthResponse,
  ColorimetricResult,
  DashboardPayload,
  EducationPayload,
  Language,
  OralFilmLogItem,
  OralFilmOverview,
  ProgressPayload,
  RiskAssessmentItem,
  ScreeningOverview,
  UserProfileData,
  UserSummary,
} from "./types";

const DEMO_EMAIL = "demo@kidnova.health";
const DEMO_PASSWORD = "DemoKidnova!2026";
const DEMO_FULL_NAME = "Budi Santoso (Demo)";

interface ProfileMap {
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
}

interface SettingsMap {
  health_data_consent: boolean;
  consent_version: string;
  consent_updated_at: string | null;
  usage_reminder_enabled: boolean;
  screening_reminder_enabled: boolean;
  morning_reminder_time: string;
  evening_reminder_time: string;
}

interface FirestoreUserDoc {
  email: string;
  full_name: string;
  preferred_language: Language;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  profile: ProfileMap;
  settings: SettingsMap;
}

function nowIso(): string {
  return new Date().toISOString();
}

function defaultProfileMap(isDemo: boolean): ProfileMap {
  if (isDemo) {
    return {
      age: 54,
      sex: "male",
      has_diabetes: true,
      diabetes_type: "Type 2",
      diabetes_duration_years: 7,
      has_hypertension: true,
      has_kidney_family_history: false,
      prior_uacr_known: false,
      prior_egfr_known: false,
      health_notes: "Akun simulasi demonstrasi KIDNOVA.",
    };
  }
  return {
    age: null,
    sex: null,
    has_diabetes: false,
    diabetes_type: null,
    diabetes_duration_years: null,
    has_hypertension: false,
    has_kidney_family_history: false,
    prior_uacr_known: false,
    prior_egfr_known: false,
    health_notes: null,
  };
}

function defaultSettingsMap(consent = true): SettingsMap {
  return {
    health_data_consent: consent,
    consent_version: "v1.0",
    consent_updated_at: nowIso(),
    usage_reminder_enabled: true,
    screening_reminder_enabled: true,
    morning_reminder_time: "07:00",
    evening_reminder_time: "20:00",
  };
}

async function waitForCurrentUser(): Promise<FirebaseUser> {
  const auth = getFirebaseAuth();
  if (auth.currentUser) return auth.currentUser;
  return new Promise((resolve, reject) => {
    const unsub = onAuthStateChanged(
      auth,
      (u) => {
        unsub();
        if (u) resolve(u);
        else reject(new Error("Sesi login telah berakhir. Silakan masuk kembali."));
      },
      (err) => {
        unsub();
        reject(err);
      }
    );
  });
}

function toUserSummary(uid: string, data: FirestoreUserDoc): UserSummary {
  return {
    id: uid,
    email: data.email,
    full_name: data.full_name,
    preferred_language: data.preferred_language,
    is_demo: data.is_demo,
    created_at: data.created_at,
  };
}

function toUserProfileData(data: FirestoreUserDoc): UserProfileData {
  return {
    email: data.email,
    full_name: data.full_name,
    preferred_language: data.preferred_language,
    age: data.profile.age ?? null,
    sex: data.profile.sex ?? null,
    has_diabetes: Boolean(data.profile.has_diabetes),
    diabetes_type: data.profile.diabetes_type ?? null,
    diabetes_duration_years: data.profile.diabetes_duration_years ?? null,
    has_hypertension: Boolean(data.profile.has_hypertension),
    has_kidney_family_history: Boolean(data.profile.has_kidney_family_history),
    prior_uacr_known: Boolean(data.profile.prior_uacr_known),
    prior_egfr_known: Boolean(data.profile.prior_egfr_known),
    health_notes: data.profile.health_notes ?? null,
    health_data_consent: Boolean(data.settings.health_data_consent),
    consent_version: data.settings.consent_version || "v1.0",
    consent_updated_at: data.settings.consent_updated_at ?? null,
    usage_reminder_enabled: Boolean(data.settings.usage_reminder_enabled),
    screening_reminder_enabled: Boolean(data.settings.screening_reminder_enabled),
    morning_reminder_time: data.settings.morning_reminder_time || "07:00",
    evening_reminder_time: data.settings.evening_reminder_time || "20:00",
  };
}

/**
 * Ensures `users/{uid}` exists WITHOUT ever overwriting an existing user document.
 */
async function ensureUserDoc(
  fbUser: FirebaseUser,
  options?: {
    fullName?: string;
    preferredLanguage?: Language;
    healthDataConsent?: boolean;
    isDemo?: boolean;
  }
): Promise<FirestoreUserDoc> {
  const db = getFirebaseDb();
  const userRef = doc(db, "users", fbUser.uid);
  const snap = await getDoc(userRef);

  if (snap.exists()) {
    return snap.data() as FirestoreUserDoc;
  }

  const email = (fbUser.email || `${fbUser.uid}@kidnova.local`).slice(0, 160);
  const fallbackName = email.split("@")[0] || "Pengguna KIDNOVA";
  const fullName = (options?.fullName || fbUser.displayName || fallbackName).trim().slice(0, 120);
  const isDemo = options?.isDemo ?? email.toLowerCase() === DEMO_EMAIL;
  const created = nowIso();

  const initialDoc: FirestoreUserDoc = {
    email,
    full_name: fullName || "Pengguna KIDNOVA",
    preferred_language: options?.preferredLanguage || "id",
    is_demo: isDemo,
    created_at: created,
    updated_at: created,
    profile: defaultProfileMap(isDemo),
    settings: defaultSettingsMap(options?.healthDataConsent ?? true),
  };

  await setDoc(userRef, initialDoc);

  if (isDemo) {
    await seedDemoDataIfEmpty(fbUser.uid);
  } else {
    await addDoc(collection(db, "users", fbUser.uid, "notifications"), {
      category: "checkup",
      title_id: "Lengkapi Profil & Asesmen Risiko Awal",
      title_en: "Complete Profile & Initial Risk Assessment",
      message_id:
        "Isi kuesioner faktor risiko DKD awal dan periksa jadwal protokol oral film Anda.",
      message_en:
        "Complete the initial DKD risk factor questionnaire and review your oral film protocol schedule.",
      target_route: "/profile",
      is_read: false,
      is_simulation: false,
      created_at: created,
    });
  }

  return initialDoc;
}

/**
 * Seeds demo history ONLY when demo subcollections are completely empty.
 * Never touches real user accounts.
 */
async function seedDemoDataIfEmpty(uid: string): Promise<void> {
  const db = getFirebaseDb();
  const logsRef = collection(db, "users", uid, "oral_film_logs");
  const colRef = collection(db, "users", uid, "colorimetric_analyses");

  const [logsSnap, colSnap] = await Promise.all([
    getDocs(query(logsRef, limit(1))),
    getDocs(query(colRef, limit(1))),
  ]);

  if (logsSnap.empty) {
    const today = new Date();
    for (let dayOffset = 10; dayOffset >= 1; dayOffset -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - dayOffset);
      const dateStr = d.toISOString().slice(0, 10);

      await addDoc(logsRef, {
        protocol_id: DEFAULT_PROTOCOL.code,
        slot_key: "morning",
        taken_at: `${dateStr}T07:10:00.000Z`,
        dissolution_confirmed: true,
        status: "completed",
        complaint_notes:
          dayOffset === 3
            ? "Rasa herbal ringan, larut nyaman dalam ~60 detik."
            : null,
        is_simulation: true,
        created_at: nowIso(),
      });

      const isSkippedEvening = dayOffset === 4;
      await addDoc(logsRef, {
        protocol_id: DEFAULT_PROTOCOL.code,
        slot_key: "evening",
        taken_at: `${dateStr}T20:15:00.000Z`,
        dissolution_confirmed: !isSkippedEvening,
        status: isSkippedEvening ? "skipped" : "completed",
        complaint_notes: isSkippedEvening ? "Terlewat karena jadwal kerja malam." : null,
        is_simulation: true,
        created_at: nowIso(),
      });
    }
  }

  if (colSnap.empty) {
    const samples = [
      { daysAgo: 11, deltaE: 3.6, pct: 7.4, rgb: { r: 206, g: 171, b: 92 }, lab: { l: 71.8, a: 4.5, b: 44.2 } },
      { daysAgo: 8, deltaE: 7.1, pct: 14.2, rgb: { r: 201, g: 165, b: 96 }, lab: { l: 69.7, a: 5.4, b: 40.3 } },
      { daysAgo: 5, deltaE: 10.9, pct: 21.5, rgb: { r: 196, g: 159, b: 102 }, lab: { l: 67.4, a: 6.1, b: 36.8 } },
      { daysAgo: 2, deltaE: 14.2, pct: 27.6, rgb: { r: 191, g: 154, b: 107 }, lab: { l: 65.4, a: 6.8, b: 33.4 } },
      { daysAgo: 0, deltaE: 16.4, pct: 31.8, rgb: { r: 189, g: 149, b: 109 }, lab: { l: 64.0, a: 7.2, b: 31.2 } },
    ];
    const today = new Date();
    for (const s of samples) {
      const d = new Date(today);
      d.setDate(today.getDate() - s.daysAgo);
      await addDoc(colRef, {
        captured_at: d.toISOString(),
        source_type: "demo_sample",
        image_format: "PNG",
        quality_passed: true,
        sharpness_score: 142.5,
        lighting_score: 94.0,
        position_score: 96.2,
        film_detected: true,
        delta_e_76: Number((s.deltaE * 1.12).toFixed(2)),
        delta_e_2000: s.deltaE,
        intensity_change_pct: s.pct,
        aunp_shift_index: Number((s.pct * 0.85).toFixed(2)),
        calibration_code: DEFAULT_CALIBRATION.code,
        rgb_mean: s.rgb,
        hsv_mean: { h: 38.2, s: 44.5, v: 75.4 },
        lab_mean: s.lab,
        roi_bbox: { x: 180, y: 145, width: 280, height: 190, image_width: 640, image_height: 480 },
        baseline_comparison: {
          baseline_rgb: DEFAULT_CALIBRATION.baseline_rgb,
          baseline_lab: DEFAULT_CALIBRATION.baseline_lab,
          delta_l: Number((s.lab.l - DEFAULT_CALIBRATION.baseline_lab.l).toFixed(2)),
          delta_a: Number((s.lab.a - DEFAULT_CALIBRATION.baseline_lab.a).toFixed(2)),
          delta_b: Number((s.lab.b - DEFAULT_CALIBRATION.baseline_lab.b).toFixed(2)),
        },
        annotated_preview_base64: null,
        is_simulation: true,
      });
    }

    const riskRef = collection(db, "users", uid, "risk_assessments");
    const riskSnap = await getDocs(query(riskRef, limit(1)));
    if (riskSnap.empty) {
      const answers = {
        has_diabetes: true,
        diabetes_duration_years: 7,
        has_hypertension: true,
        has_kidney_family_history: false,
        prior_uacr_done: false,
        prior_egfr_done: false,
        smoking: false,
        age_group: "45-59",
      };
      const evalRes = evaluateRiskAssessment({
        diabetes_history: true,
        diabetes_duration_years: 7,
        hypertension: true,
        family_kidney_history: false,
        prior_kidney_check: false,
        smoking_history: false,
        high_blood_sugar_uncontrolled: false,
      });
      await addDoc(riskRef, {
        assessed_at: nowIso(),
        answers,
        ...evalRes,
        is_simulation: true,
      });
    }
  }
}

async function fetchOralFilmLogs(uid: string): Promise<OralFilmLogItem[]> {
  const db = getFirebaseDb();
  const q = query(collection(db, "users", uid, "oral_film_logs"), orderBy("taken_at", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const raw = d.data();
    return {
      id: d.id,
      protocol_id: String(raw.protocol_id || DEFAULT_PROTOCOL.code),
      slot_key: (raw.slot_key === "evening" ? "evening" : "morning") as "morning" | "evening",
      taken_at: String(raw.taken_at),
      dissolution_confirmed: Boolean(raw.dissolution_confirmed),
      status: (raw.status === "skipped" ? "skipped" : "completed") as "completed" | "skipped",
      complaint_notes: raw.complaint_notes ? String(raw.complaint_notes) : null,
      is_simulation: Boolean(raw.is_simulation),
      created_at: String(raw.created_at || raw.taken_at),
    };
  });
}

async function fetchColorimetricHistory(
  uid: string
): Promise<ScreeningOverview["history"]> {
  const db = getFirebaseDb();
  const q = query(
    collection(db, "users", uid, "colorimetric_analyses"),
    orderBy("captured_at", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const raw = d.data();
    const lab = (raw.lab_mean as { l: number; a: number; b: number }) || { l: 0, a: 0, b: 0 };
    const bcRaw = raw.baseline_comparison as
      | ScreeningOverview["history"][number]["baseline_comparison"]
      | undefined;
    return {
      id: d.id,
      captured_at: String(raw.captured_at),
      source_type: String(raw.source_type || "upload"),
      image_format: String(raw.image_format || "PNG"),
      quality_passed: Boolean(raw.quality_passed),
      sharpness_score: Number(raw.sharpness_score || 0),
      lighting_score: Number(raw.lighting_score || 0),
      position_score: Number(raw.position_score || 0),
      film_detected: Boolean(raw.film_detected),
      roi_bbox: (raw.roi_bbox as Record<string, number>) || {},
      rgb_mean: (raw.rgb_mean as { r: number; g: number; b: number }) || { r: 0, g: 0, b: 0 },
      hsv_mean: (raw.hsv_mean as { h: number; s: number; v: number }) || { h: 0, s: 0, v: 0 },
      lab_mean: lab,
      delta_e_76: Number(raw.delta_e_76 || 0),
      delta_e_2000: Number(raw.delta_e_2000 || 0),
      intensity_change_pct: Number(raw.intensity_change_pct || 0),
      aunp_shift_index: Number(raw.aunp_shift_index || 0),
      baseline_comparison: bcRaw?.baseline_rgb
        ? bcRaw
        : {
            baseline_rgb: DEFAULT_CALIBRATION.baseline_rgb,
            baseline_lab: DEFAULT_CALIBRATION.baseline_lab,
            delta_l: Number((lab.l - DEFAULT_CALIBRATION.baseline_lab.l).toFixed(2)),
            delta_a: Number((lab.a - DEFAULT_CALIBRATION.baseline_lab.a).toFixed(2)),
            delta_b: Number((lab.b - DEFAULT_CALIBRATION.baseline_lab.b).toFixed(2)),
          },
      is_simulation: Boolean(raw.is_simulation ?? true),
    };
  });
}

async function fetchRiskAssessments(uid: string): Promise<RiskAssessmentItem[]> {
  const db = getFirebaseDb();
  const q = query(
    collection(db, "users", uid, "risk_assessments"),
    orderBy("assessed_at", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const raw = d.data();
    return {
      id: d.id,
      assessed_at: String(raw.assessed_at),
      factor_count: Number(raw.factor_count || 0),
      summary_tier: String(raw.summary_tier || "Baseline Monitoring"),
      answers: (raw.answers as Record<string, unknown>) || {},
      recommendations_id: Array.isArray(raw.recommendations_id)
        ? raw.recommendations_id.map(String)
        : [],
      recommendations_en: Array.isArray(raw.recommendations_en)
        ? raw.recommendations_en.map(String)
        : [],
      uacr_egfr_advised: Boolean(raw.uacr_egfr_advised),
      non_diagnostic_notice_id: NON_DIAGNOSTIC_NOTICE_ID,
      non_diagnostic_notice_en: NON_DIAGNOSTIC_NOTICE_EN,
      is_simulation: Boolean(raw.is_simulation),
    };
  });
}

async function fetchNotifications(uid: string): Promise<DashboardPayload["notifications"]> {
  const db = getFirebaseDb();
  const snap = await getDocs(collection(db, "users", uid, "notifications"));
  return snap.docs.map((d) => {
    const raw = d.data();
    return {
      id: d.id,
      category: String(raw.category || "checkup"),
      title_id: String(raw.title_id || ""),
      title_en: String(raw.title_en || ""),
      message_id: String(raw.message_id || ""),
      message_en: String(raw.message_en || ""),
      target_route: String(raw.target_route || "/profile"),
      is_read: Boolean(raw.is_read),
      is_simulation: Boolean(raw.is_simulation),
      created_at: String(raw.created_at || nowIso()),
    };
  });
}

function buildAdherenceSeries(
  logs: OralFilmLogItem[]
): Array<{ date: string; completed: number; skipped: number }> {
  const byDate = new Map<string, { completed: number; skipped: number }>();
  for (const log of logs) {
    const date = log.taken_at.slice(0, 10);
    const entry = byDate.get(date) || { completed: 0, skipped: 0 };
    if (log.status === "completed") entry.completed += 1;
    else entry.skipped += 1;
    byDate.set(date, entry);
  }
  return Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, counts]) => ({ date, ...counts }));
}

export const firebaseStore = {
  async register(payload: {
    email: string;
    password: string;
    full_name: string;
    preferred_language: Language;
    health_data_consent: boolean;
  }): Promise<AuthResponse> {
    const auth = getFirebaseAuth();
    const cred = await createUserWithEmailAndPassword(auth, payload.email, payload.password);
    await updateFirebaseAuthProfile(cred.user, { displayName: payload.full_name });
    const userDoc = await ensureUserDoc(cred.user, {
      fullName: payload.full_name,
      preferredLanguage: payload.preferred_language,
      healthDataConsent: payload.health_data_consent,
      isDemo: false,
    });
    const token = await cred.user.getIdToken();
    return {
      access_token: token,
      token_type: "bearer",
      user: toUserSummary(cred.user.uid, userDoc),
    };
  },

  async login(payload: { email: string; password: string }): Promise<AuthResponse> {
    const auth = getFirebaseAuth();
    const cred = await signInWithEmailAndPassword(auth, payload.email, payload.password);
    const userDoc = await ensureUserDoc(cred.user);
    const token = await cred.user.getIdToken();
    return {
      access_token: token,
      token_type: "bearer",
      user: toUserSummary(cred.user.uid, userDoc),
    };
  },

  async loginWithGoogle(): Promise<AuthResponse> {
    const auth = getFirebaseAuth();
    const cred = await signInWithPopup(auth, googleProvider);
    const userDoc = await ensureUserDoc(cred.user);
    const token = await cred.user.getIdToken();
    return {
      access_token: token,
      token_type: "bearer",
      user: toUserSummary(cred.user.uid, userDoc),
    };
  },

  async demoLogin(): Promise<AuthResponse> {
    const auth = getFirebaseAuth();
    let fbUser: FirebaseUser;
    try {
      const cred = await signInWithEmailAndPassword(auth, DEMO_EMAIL, DEMO_PASSWORD);
      fbUser = cred.user;
    } catch {
      const cred = await createUserWithEmailAndPassword(auth, DEMO_EMAIL, DEMO_PASSWORD);
      await updateFirebaseAuthProfile(cred.user, { displayName: DEMO_FULL_NAME });
      fbUser = cred.user;
    }
    const userDoc = await ensureUserDoc(fbUser, {
      fullName: DEMO_FULL_NAME,
      preferredLanguage: "id",
      isDemo: true,
    });
    const token = await fbUser.getIdToken();
    return {
      access_token: token,
      token_type: "bearer",
      user: toUserSummary(fbUser.uid, userDoc),
    };
  },

  async logout(): Promise<void> {
    const auth = getFirebaseAuth();
    await signOut(auth);
  },

  async me(): Promise<UserSummary> {
    const fbUser = await waitForCurrentUser();
    const userDoc = await ensureUserDoc(fbUser);
    return toUserSummary(fbUser.uid, userDoc);
  },

  async getDashboard(): Promise<DashboardPayload> {
    const fbUser = await waitForCurrentUser();
    const [userDoc, logs, analyses, risks, notifications] = await Promise.all([
      ensureUserDoc(fbUser),
      fetchOralFilmLogs(fbUser.uid),
      fetchColorimetricHistory(fbUser.uid),
      fetchRiskAssessments(fbUser.uid),
      fetchNotifications(fbUser.uid),
    ]);

    const todayStr = nowIso().slice(0, 10);
    const todayCompletedSlots = Array.from(
      new Set(
        logs
          .filter((l) => l.status === "completed" && l.taken_at.slice(0, 10) === todayStr)
          .map((l) => l.slot_key)
      )
    );

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const completed7d = logs.filter(
      (l) => l.status === "completed" && new Date(l.taken_at) >= sevenDaysAgo
    ).length;
    const adherence7d = Number(
      Math.min(100, (completed7d / (DEFAULT_PROTOCOL.frequency_per_day * 7)) * 100).toFixed(1)
    );

    const latest = analyses[0] || null;
    const latestRisk = risks[0] || null;

    return {
      user: {
        id: fbUser.uid,
        full_name: userDoc.full_name,
        preferred_language: userDoc.preferred_language,
        is_demo: userDoc.is_demo,
      },
      oral_film_summary: {
        protocol_code: DEFAULT_PROTOCOL.code,
        protocol_name_id: DEFAULT_PROTOCOL.name_id,
        protocol_name_en: DEFAULT_PROTOCOL.name_en,
        frequency_per_day: DEFAULT_PROTOCOL.frequency_per_day,
        today_completed_slots: todayCompletedSlots,
        today_completed_count: todayCompletedSlots.length,
        adherence_7d_pct: adherence7d,
        schedule_slots: DEFAULT_PROTOCOL.schedule_slots,
        total_logs: logs.length,
        last_log_at: logs[0]?.taken_at ?? null,
        is_simulation: true,
      },
      latest_screening: latest
        ? {
            id: latest.id,
            captured_at: latest.captured_at,
            quality_passed: latest.quality_passed,
            delta_e_76: latest.delta_e_76,
            delta_e_2000: latest.delta_e_2000,
            intensity_change_pct: latest.intensity_change_pct,
            aunp_shift_index: latest.aunp_shift_index,
            rgb_mean: latest.rgb_mean,
            lab_mean: latest.lab_mean,
            is_simulation: latest.is_simulation,
          }
        : null,
      color_trend: [...analyses]
        .slice(0, 10)
        .reverse()
        .map((a) => ({
          id: a.id,
          captured_at: a.captured_at,
          delta_e_2000: a.delta_e_2000,
          intensity_change_pct: a.intensity_change_pct,
          aunp_shift_index: a.aunp_shift_index,
          is_simulation: a.is_simulation,
        })),
      latest_risk_summary: latestRisk
        ? {
            id: latestRisk.id,
            assessed_at: latestRisk.assessed_at,
            factor_count: latestRisk.factor_count,
            summary_tier: latestRisk.summary_tier,
            uacr_egfr_advised: latestRisk.uacr_egfr_advised,
            is_simulation: latestRisk.is_simulation,
          }
        : null,
      notifications,
      recommended_education: EDUCATION_ARTICLES.slice(0, 3).map((a) => ({
        slug: a.slug,
        category: a.category,
        read_minutes: a.read_minutes,
        title_id: a.title_id,
        title_en: a.title_en,
        summary_id: a.summary_id,
        summary_en: a.summary_en,
      })),
      medical_disclaimer_id: MEDICAL_DISCLAIMER_ID,
      medical_disclaimer_en: MEDICAL_DISCLAIMER_EN,
    };
  },

  async getOralFilmOverview(): Promise<OralFilmOverview> {
    const fbUser = await waitForCurrentUser();
    const logs = await fetchOralFilmLogs(fbUser.uid);
    const todayStr = nowIso().slice(0, 10);
    const todayCompletedSlots = Array.from(
      new Set(
        logs
          .filter((l) => l.status === "completed" && l.taken_at.slice(0, 10) === todayStr)
          .map((l) => l.slot_key)
      )
    );
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const completed7d = logs.filter(
      (l) => l.status === "completed" && new Date(l.taken_at) >= sevenDaysAgo
    ).length;
    const adherence7d = Number(
      Math.min(100, (completed7d / (DEFAULT_PROTOCOL.frequency_per_day * 7)) * 100).toFixed(1)
    );

    return {
      protocol: DEFAULT_PROTOCOL,
      product_science: PRODUCT_SCIENCE,
      safety_info: SAFETY_INFO,
      today_completed_slots: todayCompletedSlots,
      adherence_7d_pct: adherence7d,
      logs,
      medical_disclaimer_id: MEDICAL_DISCLAIMER_ID,
      medical_disclaimer_en: MEDICAL_DISCLAIMER_EN,
    };
  },

  async createOralFilmLog(payload: {
    slot_key: "morning" | "evening";
    taken_at?: string;
    dissolution_confirmed: boolean;
    status: "completed" | "skipped";
    complaint_notes?: string;
  }): Promise<OralFilmLogItem> {
    const fbUser = await waitForCurrentUser();
    const userDoc = await ensureUserDoc(fbUser);
    const db = getFirebaseDb();
    const takenAt = payload.taken_at || nowIso();
    const createdAt = nowIso();
    const notes = payload.complaint_notes ? payload.complaint_notes.slice(0, 1000) : null;

    const docRef = await addDoc(collection(db, "users", fbUser.uid, "oral_film_logs"), {
      protocol_id: DEFAULT_PROTOCOL.code,
      slot_key: payload.slot_key,
      taken_at: takenAt,
      dissolution_confirmed: payload.dissolution_confirmed,
      status: payload.status,
      complaint_notes: notes,
      is_simulation: userDoc.is_demo,
      created_at: createdAt,
    });

    return {
      id: docRef.id,
      protocol_id: DEFAULT_PROTOCOL.code,
      slot_key: payload.slot_key,
      taken_at: takenAt,
      dissolution_confirmed: payload.dissolution_confirmed,
      status: payload.status,
      complaint_notes: notes,
      is_simulation: userDoc.is_demo,
      created_at: createdAt,
    };
  },

  async deleteOralFilmLog(logId: string): Promise<void> {
    const fbUser = await waitForCurrentUser();
    const db = getFirebaseDb();
    await deleteDoc(doc(db, "users", fbUser.uid, "oral_film_logs", logId));
  },

  async getScreeningOverview(): Promise<ScreeningOverview> {
    const fbUser = await waitForCurrentUser();
    const history = await fetchColorimetricHistory(fbUser.uid);
    return {
      calibration: DEFAULT_CALIBRATION,
      capture_guidelines: CAPTURE_GUIDELINES,
      history,
      non_diagnostic_notice_id: NON_DIAGNOSTIC_NOTICE_ID,
      non_diagnostic_notice_en: NON_DIAGNOSTIC_NOTICE_EN,
    };
  },

  async analyzeScreeningImage(
    file: File,
    sourceType: "camera" | "upload"
  ): Promise<ColorimetricResult> {
    const fbUser = await waitForCurrentUser();
    const formData = new FormData();
    formData.append("file", file);
    formData.append("source_type", sourceType);

    const res = await fetch("/api/v1/screening/opencv-analyze", {
      method: "POST",
      body: formData,
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.detail || `OpenCV analysis error (${res.status})`);
    }
    const result = (await res.json()) as ColorimetricResult;

    if (result.quality_passed) {
      const db = getFirebaseDb();
      const safePreview =
        result.annotated_preview_base64 && result.annotated_preview_base64.length <= 220000
          ? result.annotated_preview_base64
          : null;
      const savedDoc = await addDoc(
        collection(db, "users", fbUser.uid, "colorimetric_analyses"),
        {
          captured_at: result.captured_at,
          source_type: result.source_type,
          image_format: result.image_format,
          quality_passed: true,
          sharpness_score: result.sharpness_score,
          lighting_score: result.lighting_score,
          position_score: result.position_score,
          film_detected: result.film_detected,
          delta_e_76: result.delta_e_76 ?? 0,
          delta_e_2000: result.delta_e_2000 ?? 0,
          intensity_change_pct: result.intensity_change_pct ?? 0,
          aunp_shift_index: result.aunp_shift_index ?? 0,
          calibration_code: result.calibration_code,
          rgb_mean: result.rgb_mean,
          hsv_mean: result.hsv_mean,
          lab_mean: result.lab_mean,
          roi_bbox: result.roi_bbox,
          baseline_comparison: result.baseline_comparison,
          annotated_preview_base64: safePreview,
          is_simulation: true,
        }
      );
      return { ...result, analysis_id: savedDoc.id, saved_to_history: true };
    }

    return result;
  },

  async runScreeningDemoSample(
    sampleKind: "valid" | "valid_shifted" | "blurry" | "dark" | "empty" | "offcenter"
  ): Promise<ColorimetricResult> {
    const fbUser = await waitForCurrentUser();
    const res = await fetch(
      `/api/v1/screening/opencv-demo-sample?sample_kind=${encodeURIComponent(sampleKind)}`,
      { method: "POST" }
    );
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.detail || `OpenCV demo sample error (${res.status})`);
    }
    const result = (await res.json()) as ColorimetricResult;

    if (result.quality_passed) {
      const db = getFirebaseDb();
      const safePreview =
        result.annotated_preview_base64 && result.annotated_preview_base64.length <= 220000
          ? result.annotated_preview_base64
          : null;
      const savedDoc = await addDoc(
        collection(db, "users", fbUser.uid, "colorimetric_analyses"),
        {
          captured_at: result.captured_at,
          source_type: result.source_type,
          image_format: result.image_format,
          quality_passed: true,
          sharpness_score: result.sharpness_score,
          lighting_score: result.lighting_score,
          position_score: result.position_score,
          film_detected: result.film_detected,
          delta_e_76: result.delta_e_76 ?? 0,
          delta_e_2000: result.delta_e_2000 ?? 0,
          intensity_change_pct: result.intensity_change_pct ?? 0,
          aunp_shift_index: result.aunp_shift_index ?? 0,
          calibration_code: result.calibration_code,
          rgb_mean: result.rgb_mean,
          hsv_mean: result.hsv_mean,
          lab_mean: result.lab_mean,
          roi_bbox: result.roi_bbox,
          baseline_comparison: result.baseline_comparison,
          annotated_preview_base64: safePreview,
          is_simulation: true,
        }
      );
      return { ...result, analysis_id: savedDoc.id, saved_to_history: true };
    }

    return result;
  },

  async getProgress(params?: {
    start_date?: string;
    end_date?: string;
    domain?: "all" | "oral_film" | "colorimetric";
  }): Promise<ProgressPayload> {
    const fbUser = await waitForCurrentUser();
    const [allLogs, allColor] = await Promise.all([
      fetchOralFilmLogs(fbUser.uid),
      fetchColorimetricHistory(fbUser.uid),
    ]);

    const start = params?.start_date || null;
    const end = params?.end_date || null;
    const domain = params?.domain || "all";

    const filteredLogs =
      domain === "colorimetric"
        ? []
        : allLogs
            .filter((l) => {
              const d = l.taken_at.slice(0, 10);
              if (start && d < start) return false;
              if (end && d > end) return false;
              return true;
            })
            .map((l) => ({
              id: l.id,
              domain: "oral_film" as const,
              slot_key: l.slot_key,
              taken_at: l.taken_at,
              dissolution_confirmed: l.dissolution_confirmed,
              status: l.status,
              complaint_notes: l.complaint_notes,
              is_simulation: l.is_simulation,
            }));

    const filteredColor =
      domain === "oral_film"
        ? []
        : allColor
            .filter((c) => {
              const d = c.captured_at.slice(0, 10);
              if (start && d < start) return false;
              if (end && d > end) return false;
              return true;
            })
            .map((c) => ({
              id: c.id,
              domain: "colorimetric" as const,
              captured_at: c.captured_at,
              source_type: c.source_type,
              quality_passed: c.quality_passed,
              sharpness_score: c.sharpness_score,
              lighting_score: c.lighting_score,
              position_score: c.position_score,
              rgb_mean: c.rgb_mean,
              hsv_mean: c.hsv_mean,
              lab_mean: c.lab_mean,
              delta_e_76: c.delta_e_76,
              delta_e_2000: c.delta_e_2000,
              intensity_change_pct: c.intensity_change_pct,
              aunp_shift_index: c.aunp_shift_index,
              baseline_comparison: c.baseline_comparison,
              is_simulation: c.is_simulation,
            }));

    const rawFilteredLogsForSeries =
      domain === "colorimetric"
        ? []
        : allLogs.filter((l) => {
            const d = l.taken_at.slice(0, 10);
            if (start && d < start) return false;
            if (end && d > end) return false;
            return true;
          });

    return {
      filters: {
        start_date: start,
        end_date: end,
        domain,
      },
      oral_film_logs: filteredLogs,
      oral_film_frequency_series: buildAdherenceSeries(rawFilteredLogsForSeries),
      colorimetric_analyses: filteredColor,
      scientific_separation_notice_id:
        "Pemantauan terpisah: Data kepatuhan penggunaan oral film dan data respons kolorimetri ditampilkan secara independen. Perubahan intensitas warna tidak menunjukkan keberhasilan terapi atau perbaikan fungsi ginjal tanpa bukti klinis.",
      scientific_separation_notice_en:
        "Separated monitoring: Oral film adherence logs and colorimetric responses are tracked independently. Color intensity changes do NOT indicate therapy efficacy or kidney function improvement without clinical validation.",
    };
  },

  async getEducation(): Promise<EducationPayload> {
    return {
      articles: EDUCATION_ARTICLES,
      faqs: EDUCATION_FAQS,
      medical_disclaimer_id:
        "Konten edukasi ini ditujukan untuk literasi kesehatan masyarakat dan pengenalan sains produk, bukan pengganti konsultasi medis profesional.",
      medical_disclaimer_en:
        "This educational content is intended for health literacy and product science overview, not a substitute for professional medical advice.",
    };
  },

  async getProfile(): Promise<UserProfileData> {
    const fbUser = await waitForCurrentUser();
    const userDoc = await ensureUserDoc(fbUser);
    return toUserProfileData(userDoc);
  },

  async updateProfile(payload: Record<string, unknown>): Promise<UserProfileData> {
    const fbUser = await waitForCurrentUser();
    const userDoc = await ensureUserDoc(fbUser);
    const db = getFirebaseDb();
    const userRef = doc(db, "users", fbUser.uid);

    const nextFullName =
      typeof payload.full_name === "string" && payload.full_name.trim()
        ? payload.full_name.trim().slice(0, 120)
        : userDoc.full_name;
    const nextLang: Language =
      payload.preferred_language === "en" || payload.preferred_language === "id"
        ? payload.preferred_language
        : userDoc.preferred_language;

    const nextProfile: ProfileMap = {
      age: "age" in payload ? (payload.age as number | null) : userDoc.profile.age,
      sex: "sex" in payload ? (payload.sex as string | null) : userDoc.profile.sex,
      has_diabetes:
        "has_diabetes" in payload ? Boolean(payload.has_diabetes) : userDoc.profile.has_diabetes,
      diabetes_type:
        "diabetes_type" in payload
          ? (payload.diabetes_type as string | null)
          : userDoc.profile.diabetes_type,
      diabetes_duration_years:
        "diabetes_duration_years" in payload
          ? (payload.diabetes_duration_years as number | null)
          : userDoc.profile.diabetes_duration_years,
      has_hypertension:
        "has_hypertension" in payload
          ? Boolean(payload.has_hypertension)
          : userDoc.profile.has_hypertension,
      has_kidney_family_history:
        "has_kidney_family_history" in payload
          ? Boolean(payload.has_kidney_family_history)
          : userDoc.profile.has_kidney_family_history,
      prior_uacr_known:
        "prior_uacr_known" in payload
          ? Boolean(payload.prior_uacr_known)
          : userDoc.profile.prior_uacr_known,
      prior_egfr_known:
        "prior_egfr_known" in payload
          ? Boolean(payload.prior_egfr_known)
          : userDoc.profile.prior_egfr_known,
      health_notes:
        "health_notes" in payload
          ? (payload.health_notes as string | null)
          : userDoc.profile.health_notes,
    };

    const updatedAt = nowIso();
    await updateDoc(userRef, {
      full_name: nextFullName,
      preferred_language: nextLang,
      updated_at: updatedAt,
      profile: nextProfile,
    });

    const updatedDoc: FirestoreUserDoc = {
      ...userDoc,
      full_name: nextFullName,
      preferred_language: nextLang,
      updated_at: updatedAt,
      profile: nextProfile,
    };

    return toUserProfileData(updatedDoc);
  },

  async updateSettings(payload: Record<string, unknown>): Promise<UserProfileData> {
    const fbUser = await waitForCurrentUser();
    const userDoc = await ensureUserDoc(fbUser);
    const db = getFirebaseDb();
    const userRef = doc(db, "users", fbUser.uid);

    const updatedAt = nowIso();
    const nextSettings: SettingsMap = {
      health_data_consent:
        "health_data_consent" in payload
          ? Boolean(payload.health_data_consent)
          : userDoc.settings.health_data_consent,
      consent_version: userDoc.settings.consent_version || "v1.0",
      consent_updated_at:
        "health_data_consent" in payload ? updatedAt : userDoc.settings.consent_updated_at,
      usage_reminder_enabled:
        "usage_reminder_enabled" in payload
          ? Boolean(payload.usage_reminder_enabled)
          : userDoc.settings.usage_reminder_enabled,
      screening_reminder_enabled:
        "screening_reminder_enabled" in payload
          ? Boolean(payload.screening_reminder_enabled)
          : userDoc.settings.screening_reminder_enabled,
      morning_reminder_time:
        "morning_reminder_time" in payload
          ? String(payload.morning_reminder_time)
          : userDoc.settings.morning_reminder_time,
      evening_reminder_time:
        "evening_reminder_time" in payload
          ? String(payload.evening_reminder_time)
          : userDoc.settings.evening_reminder_time,
    };

    await updateDoc(userRef, {
      updated_at: updatedAt,
      settings: nextSettings,
    });

    const updatedDoc: FirestoreUserDoc = {
      ...userDoc,
      updated_at: updatedAt,
      settings: nextSettings,
    };

    return toUserProfileData(updatedDoc);
  },

  async getRiskAssessments(): Promise<RiskAssessmentItem[]> {
    const fbUser = await waitForCurrentUser();
    return fetchRiskAssessments(fbUser.uid);
  },

  async createRiskAssessment(payload: {
    has_diabetes: boolean;
    diabetes_duration_years: number;
    has_hypertension: boolean;
    has_kidney_family_history: boolean;
    prior_uacr_done: boolean;
    prior_egfr_done: boolean;
    smoking: boolean;
    age_group: "under_35" | "35-44" | "45-59" | "60_plus";
  }): Promise<RiskAssessmentItem> {
    const fbUser = await waitForCurrentUser();
    const userDoc = await ensureUserDoc(fbUser);
    const db = getFirebaseDb();
    const evaluated = evaluateRiskAssessment({
      diabetes_history: payload.has_diabetes,
      diabetes_duration_years: payload.diabetes_duration_years,
      hypertension: payload.has_hypertension,
      family_kidney_history: payload.has_kidney_family_history,
      prior_kidney_check: payload.prior_uacr_done || payload.prior_egfr_done,
      smoking_history: payload.smoking,
      high_blood_sugar_uncontrolled: payload.age_group === "60_plus",
    });
    const assessedAt = nowIso();

    const docRef = await addDoc(collection(db, "users", fbUser.uid, "risk_assessments"), {
      assessed_at: assessedAt,
      answers: payload,
      risk_factors: evaluated.risk_factors,
      factor_count: evaluated.factor_count,
      summary_tier: evaluated.summary_tier,
      summary_id: evaluated.summary_id,
      summary_en: evaluated.summary_en,
      recommendations_id: evaluated.recommendations_id,
      recommendations_en: evaluated.recommendations_en,
      uacr_egfr_advised: evaluated.uacr_egfr_advised,
      is_simulation: userDoc.is_demo,
    });

    return {
      id: docRef.id,
      assessed_at: assessedAt,
      factor_count: evaluated.factor_count,
      summary_tier: evaluated.summary_tier,
      answers: payload,
      recommendations_id: evaluated.recommendations_id,
      recommendations_en: evaluated.recommendations_en,
      uacr_egfr_advised: evaluated.uacr_egfr_advised,
      non_diagnostic_notice_id: NON_DIAGNOSTIC_NOTICE_ID,
      non_diagnostic_notice_en: NON_DIAGNOSTIC_NOTICE_EN,
      is_simulation: userDoc.is_demo,
    };
  },

  async markNotificationRead(id: string): Promise<void> {
    const fbUser = await waitForCurrentUser();
    const db = getFirebaseDb();
    await updateDoc(doc(db, "users", fbUser.uid, "notifications", id), { is_read: true });
  },

  async exportHistoryBlob(format: "json" | "csv"): Promise<Blob> {
    const fbUser = await waitForCurrentUser();
    const [userDoc, logs, analyses, risks] = await Promise.all([
      ensureUserDoc(fbUser),
      fetchOralFilmLogs(fbUser.uid),
      fetchColorimetricHistory(fbUser.uid),
      fetchRiskAssessments(fbUser.uid),
    ]);

    if (format === "json") {
      const bundle = {
        exported_at: nowIso(),
        user: toUserSummary(fbUser.uid, userDoc),
        profile: userDoc.profile,
        oral_film_logs: logs,
        colorimetric_analyses: analyses,
        risk_assessments: risks,
      };
      return new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
    }

    const lines = [
      "domain,timestamp,primary_metric,secondary_metric,status_or_notes",
      ...logs.map(
        (l) =>
          `oral_film,${l.taken_at},${l.slot_key},${l.status},"${(l.complaint_notes || "").replace(/"/g, '""')}"`
      ),
      ...analyses.map(
        (a) =>
          `colorimetric,${a.captured_at},deltaE=${a.delta_e_2000},intensity_pct=${a.intensity_change_pct},"RGB(${a.rgb_mean.r},${a.rgb_mean.g},${a.rgb_mean.b})"`
      ),
      ...risks.map(
        (r) =>
          `risk_assessment,${r.assessed_at},factors=${r.factor_count},${r.summary_tier},uacr_egfr_advised=${r.uacr_egfr_advised}`
      ),
    ];
    return new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
  },
};
