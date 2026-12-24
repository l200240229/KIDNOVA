"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bell,
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  FlaskConical,
  Info,
  Pill,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { apiClient } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import type { OralFilmOverview, UserProfileData } from "@/lib/types";
import { AppShell } from "@/components/AppShell";
import { NonDiagnosticBanner, SimulationBadge } from "@/components/Badges";
import { OralFilmPouchIllustration } from "@/components/MedicalIllustrations";

export default function MyOralFilmPage() {
  const { lang, t } = useLanguage();
  const [overview, setOverview] = useState<OralFilmOverview | null>(null);
  const [profileSettings, setProfileSettings] = useState<UserProfileData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Journal form state
  const [slotKey, setSlotKey] = useState<"morning" | "evening">("morning");
  const [takenDateTime, setTakenDateTime] = useState(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  });
  const [dissolutionConfirmed, setDissolutionConfirmed] = useState(true);
  const [logStatus, setLogStatus] = useState<"completed" | "skipped">("completed");
  const [complaintNotes, setComplaintNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Calendar month navigation
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [ov, prof] = await Promise.all([apiClient.getOralFilm(), apiClient.getProfile()]);
      setOverview(ov);
      setProfileSettings(prof);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load My Oral Film data");
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([apiClient.getOralFilm(), apiClient.getProfile()])
      .then(([ov, prof]) => {
        if (!active) return;
        setOverview(ov);
        setProfileSettings(prof);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load My Oral Film data");
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreateLog = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      const isoTaken = takenDateTime ? new Date(takenDateTime).toISOString() : undefined;
      await apiClient.createOralFilmLog({
        slot_key: slotKey,
        taken_at: isoTaken,
        dissolution_confirmed: dissolutionConfirmed,
        status: logStatus,
        complaint_notes: complaintNotes.trim() || undefined,
      });
      setComplaintNotes("");
      setFeedback(
        lang === "id"
          ? "Catatan penggunaan oral film berhasil disimpan."
          : "Oral film usage entry saved."
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save log");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteLog = async (logId: string) => {
    try {
      await apiClient.deleteOralFilmLog(logId);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete log");
    }
  };

  const handleToggleReminder = async (patch: Partial<UserProfileData>) => {
    if (!profileSettings) return;
    try {
      const updated = await apiClient.updateSettings(patch);
      setProfileSettings(updated);
      setFeedback(t.common.savedSuccess);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update reminder");
    }
  };

  // Build calendar cells for selected YYYY-MM
  const calendarGrid = useMemo(() => {
    const [yrStr, moStr] = calendarMonth.split("-");
    const year = Number(yrStr);
    const monthIdx = Number(moStr) - 1;
    const firstDay = new Date(year, monthIdx, 1);
    const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
    const startWeekday = firstDay.getDay();

    const dayLogs = new Map<string, { completed: number; skipped: number }>();
    for (const log of overview?.logs || []) {
      const dayKey = log.taken_at.slice(0, 10);
      const curr = dayLogs.get(dayKey) || { completed: 0, skipped: 0 };
      if (log.status === "completed") curr.completed += 1;
      else curr.skipped += 1;
      dayLogs.set(dayKey, curr);
    }

    const cells: Array<{ dayNum: number | null; dateKey: string | null; counts?: { completed: number; skipped: number } }> = [];
    for (let i = 0; i < startWeekday; i++) {
      cells.push({ dayNum: null, dateKey: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = `${year}-${String(monthIdx + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({ dayNum: d, dateKey, counts: dayLogs.get(dateKey) });
    }
    return cells;
  }, [calendarMonth, overview?.logs]);

  const displayedLogs = useMemo(() => {
    if (!overview) return [];
    if (!selectedDay) return overview.logs;
    return overview.logs.filter((l) => l.taken_at.slice(0, 10) === selectedDay);
  }, [overview, selectedDay]);

  return (
    <AppShell
      title={t.nav.myOralFilm}
      subtitle={
        lang === "id"
          ? "Pendampingan penggunaan Responsive Oral Film berbasis protokol terstandar"
          : "Protocol-guided Responsive Oral Film usage companion"
      }
      showSimulationBadge={Boolean(overview?.protocol.is_simulation)}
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

      {!overview ? (
        <div className="h-64 animate-pulse rounded-2xl border border-[#D4E4E3] bg-white" />
      ) : (
        <div className="space-y-6">
          {/* 1. Product Information */}
          <section className="rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FlaskConical className="h-5 w-5 text-[#704E00]" aria-hidden="true" />
                <h2 className="text-lg font-bold text-[#0B3B3C]">
                  {lang === "id" ? "Informasi Produk & Sains Formulasi" : "Product Information & Formulation"}
                </h2>
              </div>
              <SimulationBadge />
            </div>

            <div className="mt-4 grid gap-6 lg:grid-cols-[380px_1fr] lg:items-center">
              <div className="rounded-2xl border border-[#E2ECEB] bg-[#F5F9F9] p-3">
                <OralFilmPouchIllustration lang={lang} />
                <p className="mt-2 text-center text-xs font-semibold text-[#0B3B3C]">
                  {overview.product_science.product_name}
                </p>
              </div>

              <div className="space-y-4">
                <p className="text-sm leading-relaxed text-[#355455]">
                  {lang === "id"
                    ? overview.protocol.composition_summary_id
                    : overview.protocol.composition_summary_en}
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  {overview.product_science.formulation.map((item) => (
                    <div
                      key={item.key}
                      className="card-interactive rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-3.5"
                    >
                      <h3 className="text-xs font-bold text-[#0B3B3C]">
                        {lang === "id" ? item.title_id : item.title_en}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#355455]">
                        {lang === "id" ? item.detail_id : item.detail_en}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 2. How to Use + 3. Usage Schedule & Reminders */}
          <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
            {/* How to Use */}
            <section className="rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs">
              <div className="flex items-center gap-2">
                <Info className="h-5 w-5 text-[#047857]" aria-hidden="true" />
                <h2 className="text-lg font-bold text-[#0B3B3C]">
                  {lang === "id" ? "Cara Penggunaan (How to Use)" : "How to Use"}
                </h2>
              </div>

              <div className="mt-4 space-y-3">
                {overview.product_science.how_to_use_steps.map((s) => (
                  <div
                    key={s.step}
                    className="flex items-start gap-3 rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-3.5"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0B3B3C] text-xs font-bold text-white">
                      {s.step}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-[#0C2627]">
                        {lang === "id" ? s.title_id : s.title_en}
                      </h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#355455]">
                        {lang === "id" ? s.desc_id : s.desc_en}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Protocol-Locked Usage Schedule & Reminder */}
            <section className="space-y-5 rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-[#0B3B3C]" aria-hidden="true" />
                  <h2 className="text-lg font-bold text-[#0B3B3C]">
                    {lang === "id" ? "Jadwal Protokol & Pengingat" : "Protocol Schedule & Reminders"}
                  </h2>
                </div>
                <span className="font-mono-tabular rounded-lg bg-[#EAF3F2] px-2.5 py-1 text-xs font-bold text-[#0B3B3C]">
                  {overview.protocol.code}
                </span>
              </div>

              <p className="rounded-xl border border-[#D4AF37] bg-[#FEF9E7] px-3.5 py-2.5 text-xs text-[#5C3F00]">
                {lang === "id"
                  ? `Jadwal mengikuti protokol penelitian terstandar (${overview.protocol.frequency_per_day}x/hari, larut ~${overview.protocol.dissolution_seconds} detik, jeda makan ${overview.protocol.post_use_wait_minutes} menit) — bukan jadwal asumsi otomatis.`
                  : `Schedule strictly follows the predefined product protocol (${overview.protocol.frequency_per_day}x/day, ~${overview.protocol.dissolution_seconds}s dissolution, ${overview.protocol.post_use_wait_minutes}-min post-use fast) — never arbitrary assumptions.`}
              </p>

              <div className="space-y-2.5">
                {overview.protocol.schedule_slots.map((slot) => {
                  const done = overview.today_completed_slots.includes(slot.slot_key);
                  return (
                    <div
                      key={slot.slot_key}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-3.5"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#0B3B3C]">
                          {slot.time} ({slot.window})
                        </p>
                        <p className="text-xs text-[#355455]">
                          {lang === "id" ? slot.label_id : slot.label_en}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
                          done ? "bg-[#ECFDF5] text-[#065F46]" : "bg-white text-[#4B696A] border border-[#C6DCDC]"
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {done
                          ? lang === "id"
                            ? "Selesai Hari Ini"
                            : "Done Today"
                          : lang === "id"
                          ? "Terjadwal"
                          : "Scheduled"}
                      </span>
                    </div>
                  );
                })}
              </div>

              {profileSettings && (
                <div className="rounded-xl border border-[#E2ECEB] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bell className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                      <span className="text-sm font-bold text-[#0B3B3C]">
                        {lang === "id" ? "Usage Reminder" : "Usage Reminder"}
                      </span>
                    </div>
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={profileSettings.usage_reminder_enabled}
                        onChange={(e) =>
                          handleToggleReminder({ usage_reminder_enabled: e.target.checked })
                        }
                        className="h-4 w-4 accent-[#047857]"
                      />
                      <span>
                        {profileSettings.usage_reminder_enabled
                          ? lang === "id"
                            ? "Aktif"
                            : "Enabled"
                          : lang === "id"
                          ? "Nonaktif"
                          : "Off"}
                      </span>
                    </label>
                  </div>
                  <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                    <div>
                      <label htmlFor="rem-morning" className="block font-semibold text-[#355455]">
                        {lang === "id" ? "Pengingat Pagi" : "Morning Reminder"}
                      </label>
                      <input
                        id="rem-morning"
                        type="time"
                        value={profileSettings.morning_reminder_time}
                        onChange={(e) =>
                          handleToggleReminder({ morning_reminder_time: e.target.value })
                        }
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-[#C6DCDC] px-2.5"
                      />
                    </div>
                    <div>
                      <label htmlFor="rem-evening" className="block font-semibold text-[#355455]">
                        {lang === "id" ? "Pengingat Malam" : "Evening Reminder"}
                      </label>
                      <input
                        id="rem-evening"
                        type="time"
                        value={profileSettings.evening_reminder_time}
                        onChange={(e) =>
                          handleToggleReminder({ evening_reminder_time: e.target.value })
                        }
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-[#C6DCDC] px-2.5"
                      />
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* 4. Usage Journal + Monthly Calendar */}
          <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
            {/* Log Form */}
            <section className="rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs lg:sticky lg:top-20">
              <div className="flex items-center gap-2">
                <Pill className="h-5 w-5 text-[#047857]" aria-hidden="true" />
                <h2 className="text-lg font-bold text-[#0B3B3C]">
                  {lang === "id" ? "Catat Penggunaan Oral Film (Jurnal)" : "Usage Journal Entry"}
                </h2>
              </div>

              <form onSubmit={handleCreateLog} className="mt-4 space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="log-slot" className="block text-xs font-semibold text-[#0C2627]">
                      {lang === "id" ? "Slot Protokol" : "Protocol Slot"}
                    </label>
                    <select
                      id="log-slot"
                      value={slotKey}
                      onChange={(e) => setSlotKey(e.target.value as "morning" | "evening")}
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#C6DCDC] bg-white px-3 text-sm"
                    >
                      <option value="morning">
                        {lang === "id" ? "Pagi (07:00)" : "Morning (07:00)"}
                      </option>
                      <option value="evening">
                        {lang === "id" ? "Malam (20:00)" : "Evening (20:00)"}
                      </option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="log-status" className="block text-xs font-semibold text-[#0C2627]">
                      Status
                    </label>
                    <select
                      id="log-status"
                      value={logStatus}
                      onChange={(e) => setLogStatus(e.target.value as "completed" | "skipped")}
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#C6DCDC] bg-white px-3 text-sm"
                    >
                      <option value="completed">
                        {lang === "id" ? "Selesai Digunakan" : "Completed"}
                      </option>
                      <option value="skipped">
                        {lang === "id" ? "Dilewati" : "Skipped"}
                      </option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="log-time" className="block text-xs font-semibold text-[#0C2627]">
                    {lang === "id" ? "Waktu Penggunaan" : "Timestamp"}
                  </label>
                  <input
                    id="log-time"
                    type="datetime-local"
                    value={takenDateTime}
                    onChange={(e) => setTakenDateTime(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[#C6DCDC] bg-white px-3 text-sm"
                  />
                </div>

                <label className="flex items-center gap-2.5 text-sm text-[#0C2627]">
                  <input
                    type="checkbox"
                    checked={dissolutionConfirmed}
                    onChange={(e) => setDissolutionConfirmed(e.target.checked)}
                    className="h-4 w-4 accent-[#047857]"
                  />
                  <span>
                    {lang === "id"
                      ? "Film larut sempurna di mukosa (~60 detik)"
                      : "Film dissolved completely on mucosa (~60s)"}
                  </span>
                </label>

                <div>
                  <label htmlFor="log-notes" className="block text-xs font-semibold text-[#0C2627]">
                    {lang === "id"
                      ? "Keluhan atau Pengalaman Selama Penggunaan (Terenkripsi)"
                      : "Complaints or Experience Notes (Encrypted at Rest)"}
                  </label>
                  <textarea
                    id="log-notes"
                    rows={3}
                    value={complaintNotes}
                    onChange={(e) => setComplaintNotes(e.target.value)}
                    placeholder={
                      lang === "id"
                        ? "Contoh: Rasa herbal ringan, tidak ada iritasi mukosa..."
                        : "Example: Mild herbal taste, no mucosal irritation..."
                    }
                    className="mt-1 w-full rounded-xl border border-[#C6DCDC] bg-white p-3 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-press flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#047857] px-4 text-sm font-bold text-white hover:bg-[#065F46] hover:shadow-md disabled:opacity-60"
                >
                  {submitting
                    ? t.common.loading
                    : lang === "id"
                    ? "Simpan Catatan Penggunaan"
                    : "Save Usage Log"}
                </button>
              </form>
            </section>

            {/* Monthly Calendar & History */}
            <section className="min-w-0 space-y-4 rounded-2xl border border-[#D4E4E3] bg-white p-4 shadow-xs sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CalendarIcon className="h-5 w-5 text-[#0B3B3C]" aria-hidden="true" />
                  <h2 className="text-lg font-bold text-[#0B3B3C]">
                    {lang === "id" ? "Kalender Riwayat Penggunaan" : "Usage History Calendar"}
                  </h2>
                </div>
                <input
                  type="month"
                  aria-label={lang === "id" ? "Pilih bulan kalender" : "Select calendar month"}
                  value={calendarMonth}
                  onChange={(e) => {
                    setCalendarMonth(e.target.value);
                    setSelectedDay(null);
                  }}
                  className="min-h-[40px] rounded-lg border border-[#C6DCDC] px-2.5 text-xs font-semibold"
                />
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-[#4B696A] sm:gap-1.5">
                {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((d) => (
                  <div key={d} className="py-1">
                    {d}
                  </div>
                ))}
                {calendarGrid.map((cell, idx) => {
                  if (!cell.dayNum || !cell.dateKey) {
                    return <div key={`empty-${idx}`} className="h-11" />;
                  }
                  const hasCompleted = (cell.counts?.completed || 0) > 0;
                  const hasSkipped = (cell.counts?.skipped || 0) > 0;
                  const isSelected = selectedDay === cell.dateKey;
                  return (
                    <button
                      key={cell.dateKey}
                      type="button"
                      onClick={() =>
                        setSelectedDay((prev) => (prev === cell.dateKey ? null : cell.dateKey))
                      }
                      aria-label={`${cell.dateKey}: ${cell.counts?.completed || 0} completed`}
                      className={`flex h-11 flex-col items-center justify-center rounded-lg border text-xs font-semibold transition-colors ${
                        isSelected
                          ? "border-[#0B3B3C] bg-[#0B3B3C] text-white"
                          : hasCompleted
                          ? "border-[#6EE7B7] bg-[#ECFDF5] text-[#065F46]"
                          : hasSkipped
                          ? "border-[#CBD5E1] bg-[#F1F5F9] text-[#475569]"
                          : "border-[#E2ECEB] bg-white text-[#0C2627] hover:bg-[#F5F9F9]"
                      }`}
                    >
                      <span>{cell.dayNum}</span>
                      {(hasCompleted || hasSkipped) && (
                        <span className="mt-0.5 flex gap-0.5">
                          {hasCompleted && (
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                isSelected ? "bg-[#FDE68A]" : "bg-[#047857]"
                              }`}
                            />
                          )}
                          {hasSkipped && <span className="h-1.5 w-1.5 rounded-full bg-[#94A3B8]" />}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between text-xs font-semibold text-[#355455]">
                  <span>
                    {selectedDay
                      ? `${lang === "id" ? "Catatan tanggal" : "Logs for"} ${selectedDay}`
                      : lang === "id"
                      ? `Riwayat Terbaru (${displayedLogs.length})`
                      : `Recent Journal (${displayedLogs.length})`}
                  </span>
                  {selectedDay && (
                    <button
                      type="button"
                      onClick={() => setSelectedDay(null)}
                      className="text-[#047857] hover:underline"
                    >
                      {lang === "id" ? "Tampilkan semua" : "Show all"}
                    </button>
                  )}
                </div>

                <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                  {displayedLogs.slice(0, 12).map((log) => (
                    <div
                      key={log.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-[#0B3B3C]">
                            {log.taken_at.slice(0, 16).replace("T", " ")} · {log.slot_key.toUpperCase()}
                          </span>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                              log.status === "completed"
                                ? "bg-[#ECFDF5] text-[#065F46]"
                                : "bg-[#E2E8F0] text-[#334155]"
                            }`}
                          >
                            {log.status}
                          </span>
                        </div>
                        {log.complaint_notes && (
                          <p className="mt-1 text-xs text-[#355455]">{log.complaint_notes}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteLog(log.id)}
                        aria-label={lang === "id" ? "Hapus catatan" : "Delete log"}
                        className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg text-[#4B696A] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* 5. Safety Information */}
          <section className="rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#0B3B3C]" aria-hidden="true" />
              <h2 className="text-lg font-bold text-[#0B3B3C]">
                {lang === "id" ? "Informasi Keamanan (Safety Information)" : "Safety Information"}
              </h2>
            </div>

            <ul className="mt-3 space-y-2 text-sm text-[#355455]">
              {(lang === "id" ? overview.safety_info.warnings_id : overview.safety_info.warnings_en).map(
                (w) => (
                  <li key={w} className="flex items-start gap-2.5">
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#8A6100]"
                      aria-hidden="true"
                    />
                    <span>{w}</span>
                  </li>
                )
              )}
            </ul>

            <div className="mt-4">
              <NonDiagnosticBanner
                tone="amber"
                message={lang === "id" ? overview.medical_disclaimer_id : overview.medical_disclaimer_en}
              />
            </div>
          </section>
        </div>
      )}
    </AppShell>
  );
}
