"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ClipboardCheck, Download, ShieldCheck, UserCheck } from "lucide-react";
import { apiClient } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import type { RiskAssessmentItem, UserProfileData } from "@/lib/types";
import { AppShell } from "@/components/AppShell";
import { NonDiagnosticBanner, SimulationBadge } from "@/components/Badges";

export default function ProfileSettingsPage() {
  const { lang, setLang, t } = useLanguage();
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [assessments, setAssessments] = useState<RiskAssessmentItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [submittingRisk, setSubmittingRisk] = useState(false);

  // Risk assessment questionnaire form
  const [riskForm, setRiskForm] = useState({
    has_diabetes: true,
    diabetes_duration_years: 5,
    has_hypertension: false,
    has_kidney_family_history: false,
    prior_uacr_done: false,
    prior_egfr_done: false,
    smoking: false,
    age_group: "45-59" as "under_35" | "35-44" | "45-59" | "60_plus",
  });

  const loadAll = useCallback(async () => {
    try {
      const [p, r] = await Promise.all([
        apiClient.getProfile(),
        apiClient.listRiskAssessments(),
      ]);
      setProfile(p);
      setAssessments(r);
      setRiskForm((prev) => ({
        ...prev,
        has_diabetes: p.has_diabetes,
        diabetes_duration_years: p.diabetes_duration_years ?? 0,
        has_hypertension: p.has_hypertension,
        has_kidney_family_history: p.has_kidney_family_history,
        prior_uacr_done: p.prior_uacr_known,
        prior_egfr_done: p.prior_egfr_known,
      }));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load profile");
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([apiClient.getProfile(), apiClient.listRiskAssessments()])
      .then(([p, r]) => {
        if (!active) return;
        setProfile(p);
        setAssessments(r);
        setRiskForm((prev) => ({
          ...prev,
          has_diabetes: p.has_diabetes,
          diabetes_duration_years: p.diabetes_duration_years ?? 0,
          has_hypertension: p.has_hypertension,
          has_kidney_family_history: p.has_kidney_family_history,
          prior_uacr_done: p.prior_uacr_known,
          prior_egfr_done: p.prior_egfr_known,
        }));
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load profile");
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSavingProfile(true);
    setError(null);
    setFeedback(null);
    try {
      const updated = await apiClient.updateProfile({
        full_name: profile.full_name,
        preferred_language: profile.preferred_language,
        age: profile.age,
        sex: profile.sex,
        has_diabetes: profile.has_diabetes,
        diabetes_type: profile.diabetes_type,
        diabetes_duration_years: profile.diabetes_duration_years,
        has_hypertension: profile.has_hypertension,
        has_kidney_family_history: profile.has_kidney_family_history,
        prior_uacr_known: profile.prior_uacr_known,
        prior_egfr_known: profile.prior_egfr_known,
        health_notes: profile.health_notes || "",
      });
      await apiClient.updateSettings({
        health_data_consent: profile.health_data_consent,
        usage_reminder_enabled: profile.usage_reminder_enabled,
        screening_reminder_enabled: profile.screening_reminder_enabled,
        morning_reminder_time: profile.morning_reminder_time,
        evening_reminder_time: profile.evening_reminder_time,
      });
      setProfile(updated);
      setLang(updated.preferred_language);
      setFeedback(t.common.savedSuccess);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSubmitRisk = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingRisk(true);
    setError(null);
    setFeedback(null);
    try {
      await apiClient.submitRiskAssessment(riskForm);
      await loadAll();
      setFeedback(
        lang === "id"
          ? "Ringkasan faktor risiko awal telah dibuat (bukan diagnosis)."
          : "Initial risk factor summary generated (non-diagnostic)."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit assessment");
    } finally {
      setSubmittingRisk(false);
    }
  };

  const tierLabel = (tier: string) => {
    if (tier === "low_factors") {
      return lang === "id" ? "Beban Faktor Risiko Rendah" : "Lower Risk Factor Burden";
    }
    if (tier === "moderate_factors") {
      return lang === "id" ? "Beban Faktor Risiko Sedang" : "Moderate Risk Factor Burden";
    }
    return lang === "id" ? "Beberapa Faktor Risiko Teridentifikasi" : "Elevated Risk Factor Burden";
  };

  const latestAssessment = assessments[0] || null;

  return (
    <AppShell
      title={t.nav.profile}
      subtitle={
        lang === "id"
          ? "Profil kesehatan terenkripsi, asesmen faktor risiko awal, persetujuan data, & ekspor riwayat"
          : "Encrypted health profile, initial risk assessment, data consent, & history export"
      }
    >
      {error && (
        <div role="alert" className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]">
          {error}
        </div>
      )}
      {feedback && (
        <div role="status" className="rounded-xl border border-[#6EE7B7] bg-[#ECFDF5] px-4 py-3 text-sm font-medium text-[#065F46]">
          {feedback}
        </div>
      )}

      {!profile ? (
        <div className="h-64 animate-pulse rounded-2xl border border-[#D4E4E3] bg-white" />
      ) : (
        <div className="space-y-6">
          {/* Profile + Account Settings Form */}
          <form onSubmit={handleSaveProfile} className="grid gap-6 lg:grid-cols-2 lg:items-start">
            <section className="rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-[#0B3B3C]" aria-hidden="true" />
                <h2 className="text-lg font-bold text-[#0B3B3C]">
                  {lang === "id" ? "Profil Kesehatan Pengguna" : "User Health Profile"}
                </h2>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="prof-name" className="block text-xs font-semibold text-[#355455]">
                    {t.auth.fullNameLabel}
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    required
                    value={profile.full_name}
                    onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#C6DCDC] px-3 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="prof-age" className="block text-xs font-semibold text-[#355455]">
                    {lang === "id" ? "Usia (tahun)" : "Age (years)"}
                  </label>
                  <input
                    id="prof-age"
                    type="number"
                    min={1}
                    max={120}
                    value={profile.age ?? ""}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        age: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#C6DCDC] px-3 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="prof-sex" className="block text-xs font-semibold text-[#355455]">
                    {lang === "id" ? "Jenis Kelamin" : "Sex"}
                  </label>
                  <select
                    id="prof-sex"
                    value={profile.sex || "prefer_not_to_say"}
                    onChange={(e) => setProfile({ ...profile, sex: e.target.value })}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#C6DCDC] bg-white px-3 text-sm"
                  >
                    <option value="male">{lang === "id" ? "Laki-laki" : "Male"}</option>
                    <option value="female">{lang === "id" ? "Perempuan" : "Female"}</option>
                    <option value="prefer_not_to_say">
                      {lang === "id" ? "Memilih tidak menyebutkan" : "Prefer not to say"}
                    </option>
                  </select>
                </div>
                <div>
                  <label htmlFor="prof-dm-type" className="block text-xs font-semibold text-[#355455]">
                    {lang === "id" ? "Tipe Diabetes" : "Diabetes Type"}
                  </label>
                  <select
                    id="prof-dm-type"
                    value={profile.diabetes_type || "none"}
                    onChange={(e) => setProfile({ ...profile, diabetes_type: e.target.value })}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[#C6DCDC] bg-white px-3 text-sm"
                  >
                    <option value="none">{lang === "id" ? "Tidak ada" : "None"}</option>
                    <option value="prediabetes">Prediabetes</option>
                    <option value="type_2">{lang === "id" ? "Diabetes Tipe 2" : "Type 2 Diabetes"}</option>
                    <option value="type_1">{lang === "id" ? "Diabetes Tipe 1" : "Type 1 Diabetes"}</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-2 text-xs">
                <label className="flex items-center gap-2 rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-3">
                  <input
                    type="checkbox"
                    checked={profile.has_diabetes}
                    onChange={(e) => setProfile({ ...profile, has_diabetes: e.target.checked })}
                    className="h-4 w-4 accent-[#047857]"
                  />
                  <span>{lang === "id" ? "Riwayat Diabetes" : "Diabetes History"}</span>
                </label>
                <label className="flex items-center gap-2 rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-3">
                  <input
                    type="checkbox"
                    checked={profile.has_hypertension}
                    onChange={(e) => setProfile({ ...profile, has_hypertension: e.target.checked })}
                    className="h-4 w-4 accent-[#047857]"
                  />
                  <span>{lang === "id" ? "Riwayat Hipertensi" : "Hypertension History"}</span>
                </label>
                <label className="flex items-center gap-2 rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-3 sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={profile.has_kidney_family_history}
                    onChange={(e) =>
                      setProfile({ ...profile, has_kidney_family_history: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#047857]"
                  />
                  <span>
                    {lang === "id"
                      ? "Riwayat Keluarga Penyakit Ginjal"
                      : "Family History of Kidney Disease"}
                  </span>
                </label>
              </div>

              <div>
                <label htmlFor="prof-notes" className="block text-xs font-semibold text-[#355455]">
                  {lang === "id"
                    ? "Catatan Kesehatan Tambahan (Terenkripsi)"
                    : "Additional Health Notes (Encrypted at Rest)"}
                </label>
                <textarea
                  id="prof-notes"
                  rows={2}
                  value={profile.health_notes || ""}
                  onChange={(e) => setProfile({ ...profile, health_notes: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#C6DCDC] p-3 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="btn-press flex min-h-[46px] w-full items-center justify-center rounded-xl bg-[#0B3B3C] px-4 text-sm font-bold text-white hover:bg-[#082D2E] hover:shadow-md"
              >
                {savingProfile ? t.common.loading : t.common.save}
              </button>
            </section>

            {/* Privacy Consent, Notifications & Export */}
            <section className="rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#047857]" aria-hidden="true" />
                <h2 className="text-lg font-bold text-[#0B3B3C]">
                  {lang === "id"
                    ? "Privasi, Persetujuan Data & Ekspor"
                    : "Privacy Consent, Reminders & Export"}
                </h2>
              </div>

              <label className="flex items-start gap-3 rounded-xl border border-[#D4E4E3] bg-[#F5F9F9] p-3.5 text-xs leading-relaxed text-[#0C2627]">
                <input
                  type="checkbox"
                  checked={profile.health_data_consent}
                  onChange={(e) =>
                    setProfile({ ...profile, health_data_consent: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 accent-[#047857]"
                />
                <span>
                  {lang === "id"
                    ? `Persetujuan Pengelolaan Data Kesehatan (${profile.consent_version}): Mengizinkan penyimpanan terenkripsi catatan oral film, analisis warna, dan faktor risiko.`
                    : `Health Data Consent (${profile.consent_version}): Permits encrypted storage of oral film logs, colorimetric analyses, and risk factor data.`}
                </span>
              </label>

              <div className="grid gap-2.5 sm:grid-cols-2 text-xs">
                <label className="flex items-center gap-2 rounded-xl border border-[#E2ECEB] p-3">
                  <input
                    type="checkbox"
                    checked={profile.usage_reminder_enabled}
                    onChange={(e) =>
                      setProfile({ ...profile, usage_reminder_enabled: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#047857]"
                  />
                  <span>{lang === "id" ? "Notifikasi Oral Film" : "Oral Film Reminders"}</span>
                </label>
                <label className="flex items-center gap-2 rounded-xl border border-[#E2ECEB] p-3">
                  <input
                    type="checkbox"
                    checked={profile.screening_reminder_enabled}
                    onChange={(e) =>
                      setProfile({ ...profile, screening_reminder_enabled: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#047857]"
                  />
                  <span>{lang === "id" ? "Pengingat Skrining" : "Screening Reminders"}</span>
                </label>
              </div>

              <div className="rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#0B3B3C]">
                  {lang === "id" ? "Unduh Riwayat Kesehatan Pribadi" : "Download Personal Health History"}
                </h3>
                <p className="text-xs text-[#355455]">
                  {lang === "id"
                    ? "Unduh data terpisah (penggunaan oral film, analisis warna, dan faktor risiko) untuk ditunjukkan saat konsultasi dokter."
                    : "Export separated domain logs (oral film usage, colorimetry, and risk summaries) to share with your physician."}
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => apiClient.downloadExport("json")}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#047857] px-4 text-xs font-bold text-white hover:bg-[#065F46]"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>Export JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => apiClient.downloadExport("csv")}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#0B3B3C] bg-white px-4 text-xs font-bold text-[#0B3B3C] hover:bg-[#EAF3F2]"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>
            </section>
          </form>

          {/* Initial Risk Assessment Questionnaire */}
          <section className="rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="h-5 w-5 text-[#047857]" aria-hidden="true" />
                <h2 className="text-lg font-bold text-[#0B3B3C]">
                  {lang === "id"
                    ? "Initial Risk Assessment (Kuesioner Faktor Risiko DKD)"
                    : "Initial Risk Assessment (DKD Risk Factor Questionnaire)"}
                </h2>
              </div>
              <span className="rounded-full bg-[#EAF3F2] px-3 py-1 text-xs font-bold text-[#0B3B3C]">
                {t.common.nonDiagnosticBadge}
              </span>
            </div>

            <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
              <form onSubmit={handleSubmitRisk} className="space-y-3">
                <div className="grid gap-2.5 sm:grid-cols-2 text-xs">
                  <label className="flex items-center gap-2 rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-3">
                    <input
                      type="checkbox"
                      checked={riskForm.has_diabetes}
                      onChange={(e) =>
                        setRiskForm({ ...riskForm, has_diabetes: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#047857]"
                    />
                    <span>{lang === "id" ? "Memiliki Diabetes" : "Has Diabetes"}</span>
                  </label>
                  <label className="flex items-center gap-2 rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-3">
                    <input
                      type="checkbox"
                      checked={riskForm.has_hypertension}
                      onChange={(e) =>
                        setRiskForm({ ...riskForm, has_hypertension: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#047857]"
                    />
                    <span>{lang === "id" ? "Memiliki Hipertensi" : "Has Hypertension"}</span>
                  </label>
                  <label className="flex items-center gap-2 rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-3">
                    <input
                      type="checkbox"
                      checked={riskForm.has_kidney_family_history}
                      onChange={(e) =>
                        setRiskForm({
                          ...riskForm,
                          has_kidney_family_history: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#047857]"
                    />
                    <span>
                      {lang === "id" ? "Riwayat Keluarga Ginjal" : "Family Kidney History"}
                    </span>
                  </label>
                  <label className="flex items-center gap-2 rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-3">
                    <input
                      type="checkbox"
                      checked={riskForm.smoking}
                      onChange={(e) => setRiskForm({ ...riskForm, smoking: e.target.checked })}
                      className="h-4 w-4 accent-[#047857]"
                    />
                    <span>{lang === "id" ? "Merokok" : "Current Smoker"}</span>
                  </label>
                  <label className="flex items-center gap-2 rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-3">
                    <input
                      type="checkbox"
                      checked={riskForm.prior_uacr_done}
                      onChange={(e) =>
                        setRiskForm({ ...riskForm, prior_uacr_done: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#047857]"
                    />
                    <span>{lang === "id" ? "Pernah Cek UACR" : "Prior UACR Test Done"}</span>
                  </label>
                  <label className="flex items-center gap-2 rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-3">
                    <input
                      type="checkbox"
                      checked={riskForm.prior_egfr_done}
                      onChange={(e) =>
                        setRiskForm({ ...riskForm, prior_egfr_done: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#047857]"
                    />
                    <span>{lang === "id" ? "Pernah Cek eGFR" : "Prior eGFR Test Done"}</span>
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="risk-dm-dur" className="block text-xs font-semibold text-[#355455]">
                      {lang === "id" ? "Durasi Diabetes (tahun)" : "Diabetes Duration (years)"}
                    </label>
                    <input
                      id="risk-dm-dur"
                      type="number"
                      min={0}
                      max={90}
                      step="0.5"
                      value={riskForm.diabetes_duration_years}
                      onChange={(e) =>
                        setRiskForm({
                          ...riskForm,
                          diabetes_duration_years: Number(e.target.value) || 0,
                        })
                      }
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-[#C6DCDC] px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="risk-age-grp" className="block text-xs font-semibold text-[#355455]">
                      {lang === "id" ? "Kelompok Usia" : "Age Group"}
                    </label>
                    <select
                      id="risk-age-grp"
                      value={riskForm.age_group}
                      onChange={(e) =>
                        setRiskForm({
                          ...riskForm,
                          age_group: e.target.value as "under_35" | "35-44" | "45-59" | "60_plus",
                        })
                      }
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-[#C6DCDC] bg-white px-3 text-sm"
                    >
                      <option value="under_35">&lt; 35</option>
                      <option value="35-44">35 - 44</option>
                      <option value="45-59">45 - 59</option>
                      <option value="60_plus">60+</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submittingRisk}
                  className="btn-press flex min-h-[46px] w-full items-center justify-center rounded-xl bg-[#047857] px-4 text-sm font-bold text-white hover:bg-[#065F46] hover:shadow-md"
                >
                  {submittingRisk
                    ? t.common.loading
                    : lang === "id"
                    ? "Hitung Ringkasan Faktor Risiko"
                    : "Evaluate Risk Factor Summary"}
                </button>
              </form>

              {latestAssessment && (
                <div
                  key={latestAssessment.id}
                  className="animate-panel space-y-3 rounded-2xl border border-[#D4E4E3] bg-[#F5F9F9] p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#0B3B3C]">
                      {tierLabel(latestAssessment.summary_tier)} ({latestAssessment.factor_count}{" "}
                      {lang === "id" ? "Faktor" : "Factors"})
                    </span>
                    {latestAssessment.is_simulation && <SimulationBadge />}
                  </div>

                  <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-[#355455]">
                    {(lang === "id"
                      ? latestAssessment.recommendations_id
                      : latestAssessment.recommendations_en
                    ).map((rec) => (
                      <li key={rec}>{rec}</li>
                    ))}
                  </ul>

                  <NonDiagnosticBanner
                    tone="amber"
                    message={
                      lang === "id"
                        ? latestAssessment.non_diagnostic_notice_id
                        : latestAssessment.non_diagnostic_notice_en
                    }
                  />
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </AppShell>
  );
}
