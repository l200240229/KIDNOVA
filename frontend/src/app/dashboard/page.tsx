"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  BookOpen,
  Camera,
  CheckCircle2,
  Clock,
  Pill,
  ShieldAlert,
} from "lucide-react";
import { apiClient } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import type { DashboardPayload } from "@/lib/types";
import { AppShell } from "@/components/AppShell";
import { SimulationBadge } from "@/components/Badges";
import { ColorimetricTrendChart } from "@/components/Charts";

export default function DashboardPage() {
  const { lang, t } = useLanguage();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [quickLogging, setQuickLogging] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const payload = await apiClient.getDashboard();
      setData(payload);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard");
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiClient
      .getDashboard()
      .then((payload) => {
        if (!active) return;
        setData(payload);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load dashboard");
      });
    return () => {
      active = false;
    };
  }, []);

  const handleQuickLog = async (slotKey: "morning" | "evening") => {
    setQuickLogging(slotKey);
    try {
      await apiClient.createOralFilmLog({
        slot_key: slotKey,
        dissolution_confirmed: true,
        status: "completed",
      });
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to log usage");
    } finally {
      setQuickLogging(null);
    }
  };

  const handleMarkRead = async (notifId: string) => {
    try {
      await apiClient.markNotificationRead(notifId);
      setData((prev) =>
        prev
          ? {
              ...prev,
              notifications: prev.notifications.map((n) =>
                n.id === notifId ? { ...n, is_read: true } : n
              ),
            }
          : prev
      );
    } catch {
      // Ignore transient errors
    }
  };

  const unreadCount = data ? data.notifications.filter((n) => !n.is_read).length : 0;

  return (
    <AppShell
      title={t.nav.dashboard}
      subtitle={
        data
          ? lang === "id"
            ? `Selamat datang kembali, ${data.user.full_name}`
            : `Welcome back, ${data.user.full_name}`
          : t.common.loading
      }
      showSimulationBadge={Boolean(
        data?.oral_film_summary.is_simulation || data?.latest_screening?.is_simulation
      )}
    >
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
        >
          {error}
        </div>
      )}

      {!data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((k) => (
            <div key={k} className="h-32 animate-pulse rounded-2xl border border-[#D4E4E3] bg-white" />
          ))}
        </div>
      ) : (
        <>
          {/* Hero Command Bar + Two Required Primary Buttons: Therapy Support & Smart Screening */}
          <section className="rounded-2xl border border-[#0B3B3C]/20 bg-[#0B3B3C] p-5 text-white shadow-xs sm:p-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#FDE68A]">
                  {t.brandName} · {t.tagline}
                </p>
                <h2 className="text-xl font-bold sm:text-2xl">
                  {lang === "id"
                    ? `Halo, ${data.user.full_name}`
                    : `Hello, ${data.user.full_name}`}
                </h2>
                <p className="max-w-2xl text-sm text-[#D8ECEB]">
                  {lang === "id"
                    ? "Pusat kendali harian untuk kepatuhan protokol Responsive Oral Film, analisis kolorimetri digital, dan pemantauan faktor risiko DKD."
                    : "Your daily hub for Responsive Oral Film protocol tracking, digital colorimetric screening, and DKD risk monitoring."}
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  href="/my-oral-film"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#047857] px-5 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#059669]"
                >
                  <Pill className="h-4 w-4" aria-hidden="true" />
                  <span>{t.common.therapySupport}</span>
                </Link>
                <Link
                  href="/smart-screening"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#FDE68A] bg-[#FEF9E7] px-5 py-3 text-sm font-bold text-[#704E00] shadow-xs transition-colors hover:bg-[#FDE68A]"
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>{t.common.smartScreeningBtn}</span>
                </Link>
              </div>
            </div>
          </section>

          {/* Summary KPI Cards */}
          <section
            aria-label={lang === "id" ? "Ringkasan Status Harian" : "Daily Status Summary"}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div className="card-interactive animate-enter rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#355455]">
                  {lang === "id" ? "Oral Film Hari Ini" : "Today's Oral Film"}
                </span>
                <Pill className="h-4 w-4 text-[#047857]" aria-hidden="true" />
              </div>
              <p className="font-mono-tabular mt-2 text-2xl font-bold text-[#0B3B3C]">
                {data.oral_film_summary.today_completed_count} / {data.oral_film_summary.frequency_per_day}
              </p>
              <p className="mt-1 text-xs text-[#355455]">
                {lang === "id" ? "Kepatuhan 7 hari:" : "7-day adherence:"}{" "}
                <strong className="text-[#047857]">{data.oral_film_summary.adherence_7d_pct}%</strong>
              </p>
            </div>

            <div className="card-interactive animate-enter-delay-1 rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#355455]">
                  {lang === "id" ? "Pembacaan Warna Terakhir" : "Latest Color Reading"}
                </span>
                <Camera className="h-4 w-4 text-[#704E00]" aria-hidden="true" />
              </div>
              {data.latest_screening ? (
                <>
                  <p className="font-mono-tabular mt-2 text-2xl font-bold text-[#0B3B3C]">
                    ΔE {data.latest_screening.delta_e_2000.toFixed(1)}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#355455]">
                    <span>
                      {lang === "id" ? "Intensitas" : "Intensity"}{" "}
                      {data.latest_screening.intensity_change_pct}%
                    </span>
                    <SimulationBadge />
                  </div>
                </>
              ) : (
                <p className="mt-2 text-sm text-[#4B696A]">
                  {lang === "id" ? "Belum ada pemindaian" : "No screening yet"}
                </p>
              )}
            </div>

            <div className="card-interactive animate-enter-delay-2 rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#355455]">
                  {lang === "id" ? "Faktor Risiko Awal" : "Baseline Risk Factors"}
                </span>
                <ShieldAlert className="h-4 w-4 text-[#0B3B3C]" aria-hidden="true" />
              </div>
              <p className="font-mono-tabular mt-2 text-2xl font-bold text-[#0B3B3C]">
                {data.latest_risk_summary ? `${data.latest_risk_summary.factor_count} Faktor` : "-"}
              </p>
              <Link
                href="/profile"
                className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#047857] hover:underline"
              >
                <span>
                  {lang === "id" ? "Bukan diagnosis · Cek UACR/eGFR" : "Non-diagnostic · Check UACR/eGFR"}
                </span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>

            <div className="card-interactive animate-enter-delay-3 rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#355455]">
                  {lang === "id" ? "Notifikasi Aktif" : "Active Notifications"}
                </span>
                <Bell className="h-4 w-4 text-[#047857]" aria-hidden="true" />
              </div>
              <p className="font-mono-tabular mt-2 text-2xl font-bold text-[#0B3B3C]">{unreadCount}</p>
              <p className="mt-1 text-xs text-[#355455]">
                {lang === "id" ? "Pengingat protokol & pemeriksaan" : "Protocol & screening reminders"}
              </p>
            </div>
          </section>

          {/* Schedule + Colorimetric Trend Chart */}
          <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
            {/* Protocol Schedule Card */}
            <section className="rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-[#0B3B3C]">
                    {lang === "id" ? "Ringkasan Jadwal Oral Film" : "Oral Film Schedule Summary"}
                  </h2>
                  <p className="text-xs text-[#355455]">
                    {lang === "id"
                      ? data.oral_film_summary.protocol_name_id
                      : data.oral_film_summary.protocol_name_en}
                  </p>
                </div>
                <SimulationBadge />
              </div>

              <div className="mt-4 space-y-3">
                {data.oral_film_summary.schedule_slots.map((slot) => {
                  const done = data.oral_film_summary.today_completed_slots.includes(slot.slot_key);
                  return (
                    <div
                      key={slot.slot_key}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-3.5 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-start gap-3">
                        <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#0B3B3C]" aria-hidden="true" />
                        <div>
                          <p className="text-sm font-bold text-[#0C2627]">
                            {slot.time} · {lang === "id" ? slot.label_id : slot.label_en}
                          </p>
                          <p className="mt-0.5 text-xs text-[#355455]">
                            {lang === "id" ? slot.instruction_id : slot.instruction_en}
                          </p>
                        </div>
                      </div>
                      {done ? (
                        <span className="inline-flex min-h-[40px] w-full shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#ECFDF5] px-3 text-xs font-bold text-[#065F46] sm:w-auto">
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          {lang === "id" ? "Tercatat" : "Logged"}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleQuickLog(slot.slot_key)}
                          disabled={quickLogging === slot.slot_key}
                          className="btn-press inline-flex min-h-[42px] w-full shrink-0 items-center justify-center rounded-lg bg-[#047857] px-3.5 text-xs font-bold text-white hover:bg-[#065F46] disabled:opacity-60 sm:w-auto"
                        >
                          {quickLogging === slot.slot_key
                            ? "..."
                            : lang === "id"
                            ? "Catat Selesai"
                            : "Log Done"}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 flex justify-end">
                <Link
                  href="/my-oral-film"
                  className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-bold text-[#047857] hover:underline"
                >
                  <span>{lang === "id" ? "Buka Jurnal & Kalender Lengkap" : "Open Full Journal & Calendar"}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </section>

            {/* Colorimetric Trend Chart */}
            <section className="rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-[#0B3B3C]">
                    {lang === "id" ? "Grafik Pembacaan Warna" : "Colorimetric Trend Chart"}
                  </h2>
                  <p className="text-xs text-[#355455]">
                    {lang === "id"
                      ? "Tren respons optik film (bukan ukuran fungsi ginjal klinis)"
                      : "Optical film response trend (not a clinical kidney measure)"}
                  </p>
                </div>
                <SimulationBadge />
              </div>

              <ColorimetricTrendChart points={data.color_trend} lang={lang} />

              <div className="mt-3 flex justify-end">
                <Link
                  href="/my-progress"
                  className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-bold text-[#0B3B3C] hover:underline"
                >
                  <span>{lang === "id" ? "Lihat Detail di My Progress" : "Inspect in My Progress"}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </section>
          </div>

          {/* Notifications + Recommended Kidney Education */}
          <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
            <section className="rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs">
              <h2 className="text-lg font-bold text-[#0B3B3C]">
                {lang === "id" ? "Notifikasi & Pengingat" : "Notifications & Reminders"}
              </h2>
              <div className="mt-4 space-y-2.5">
                {data.notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-xl border p-3.5 ${
                      n.is_read ? "border-[#E2ECEB] bg-white" : "border-[#047857]/40 bg-[#ECFDF5]/60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold text-[#0B3B3C]">
                        {lang === "id" ? n.title_id : n.title_en}
                      </p>
                      {!n.is_read && (
                        <button
                          type="button"
                          onClick={() => handleMarkRead(n.id)}
                          className="shrink-0 rounded-lg border border-[#C6DCDC] bg-white px-2.5 py-1 text-xs font-semibold text-[#0B3B3C] hover:bg-[#EAF3F2]"
                        >
                          {lang === "id" ? "Tandai dibaca" : "Mark read"}
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#355455]">
                      {lang === "id" ? n.message_id : n.message_en}
                    </p>
                    <Link
                      href={n.target_route}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#047857] hover:underline"
                    >
                      <span>{t.common.viewDetails}</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex justify-end">
                <Link
                  href="/kidney-education"
                  className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-bold text-[#047857] hover:underline"
                >
                  <span>
                    {lang === "id" ? "Jelajahi Semua Artikel & Sains Produk" : "Explore All Articles & Product Science"}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </section>

            <section className="rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#0B3B3C]">
                  {lang === "id" ? "Artikel Edukasi Direkomendasikan" : "Recommended Kidney Education"}
                </h2>
                <BookOpen className="h-5 w-5 text-[#047857]" aria-hidden="true" />
              </div>

              <div className="mt-4 space-y-3">
                {data.recommended_education.map((art) => (
                  <Link
                    key={art.slug}
                    href={`/kidney-education?article=${art.slug}`}
                    className="card-interactive block rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-4 hover:border-[#047857]"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#047857]">
                      <span>
                        {art.category === "product_science" ? "Product Science" : "Kidney Care"}
                      </span>
                      <span>
                        {art.read_minutes} {lang === "id" ? "mnt baca" : "min read"}
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-bold text-[#0B3B3C]">
                      {lang === "id" ? art.title_id : art.title_en}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#355455]">
                      {lang === "id" ? art.summary_id : art.summary_en}
                    </p>
                  </Link>
                ))}
              </div>
              <div className="mt-4 flex justify-end">
                <Link
                  href="/kidney-education"
                  className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-bold text-[#047857] hover:underline"
                >
                  <span>
                    {lang === "id" ? "Jelajahi Semua Artikel & Sains Produk" : "Explore All Articles & Product Science"}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </section>
          </div>
        </>
      )}
    </AppShell>
  );
}
