"use client";

import React, { useEffect, useState } from "react";
import { Activity, Camera, Filter, Pill, X } from "lucide-react";
import { apiClient } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import type { ProgressPayload } from "@/lib/types";
import { AppShell } from "@/components/AppShell";
import { NonDiagnosticBanner, SimulationBadge } from "@/components/Badges";
import { ColorimetricTrendChart, OralFilmAdherenceChart } from "@/components/Charts";

type SelectedSession =
  | { kind: "oral_film"; item: ProgressPayload["oral_film_logs"][number] }
  | { kind: "colorimetric"; item: ProgressPayload["colorimetric_analyses"][number] };

export default function MyProgressPage() {
  const { lang, t } = useLanguage();
  const [data, setData] = useState<ProgressPayload | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [domain, setDomain] = useState<"all" | "oral_film" | "colorimetric">("all");
  const [selected, setSelected] = useState<SelectedSession | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiClient
      .getProgress({
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        domain,
      })
      .then((payload) => {
        if (!active) return;
        setData(payload);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load My Progress");
      });
    return () => {
      active = false;
    };
  }, [startDate, endDate, domain]);

  const applyPresetDays = (days: number | null) => {
    if (days === null) {
      setStartDate("");
      setEndDate("");
      return;
    }
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);
    setStartDate(start.toISOString().slice(0, 10));
    setEndDate(end.toISOString().slice(0, 10));
  };

  return (
    <AppShell
      title={t.nav.myProgress}
      subtitle={
        lang === "id"
          ? "Pemantauan terpisah riwayat penggunaan oral film dan pembacaan kolorimetri"
          : "Separated monitoring of oral film usage and colorimetric readings"
      }
      showSimulationBadge
    >
      {error && (
        <div role="alert" className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]">
          {error}
        </div>
      )}

      {data && (
        <NonDiagnosticBanner
          tone="amber"
          message={
            lang === "id"
              ? data.scientific_separation_notice_id
              : data.scientific_separation_notice_en
          }
        />
      )}

      {/* Filter Bar */}
      <section className="rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-[#0B3B3C]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-[#0B3B3C]">
              {lang === "id" ? "Filter Rentang Tanggal & Domain Data" : "Filter Date Range & Domain"}
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => applyPresetDays(7)}
              className="min-h-[36px] rounded-lg border border-[#C6DCDC] px-3 text-xs font-semibold hover:bg-[#EAF3F2]"
            >
              7 {lang === "id" ? "Hari" : "Days"}
            </button>
            <button
              type="button"
              onClick={() => applyPresetDays(30)}
              className="min-h-[36px] rounded-lg border border-[#C6DCDC] px-3 text-xs font-semibold hover:bg-[#EAF3F2]"
            >
              30 {lang === "id" ? "Hari" : "Days"}
            </button>
            <button
              type="button"
              onClick={() => applyPresetDays(null)}
              className="min-h-[36px] rounded-lg border border-[#C6DCDC] px-3 text-xs font-semibold hover:bg-[#EAF3F2]"
            >
              {lang === "id" ? "Semua" : "All"}
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="prog-start" className="block text-xs font-semibold text-[#355455]">
              {lang === "id" ? "Dari Tanggal" : "Start Date"}
            </label>
            <input
              id="prog-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-[#C6DCDC] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="prog-end" className="block text-xs font-semibold text-[#355455]">
              {lang === "id" ? "Sampai Tanggal" : "End Date"}
            </label>
            <input
              id="prog-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-[#C6DCDC] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="prog-domain" className="block text-xs font-semibold text-[#355455]">
              {lang === "id" ? "Kategori Data" : "Data Domain"}
            </label>
            <select
              id="prog-domain"
              value={domain}
              onChange={(e) => setDomain(e.target.value as "all" | "oral_film" | "colorimetric")}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-[#C6DCDC] bg-white px-3 text-sm"
            >
              <option value="all">{lang === "id" ? "Semua Domain (Terpisah)" : "All Domains (Separated)"}</option>
              <option value="oral_film">{lang === "id" ? "Hanya Penggunaan Oral Film" : "Oral Film Usage Only"}</option>
              <option value="colorimetric">{lang === "id" ? "Hanya Pembacaan Kolorimetri" : "Colorimetry Only"}</option>
            </select>
          </div>
        </div>
      </section>

      {data && (
        <div className="space-y-6">
          {/* Track A: Oral Film Adherence (Emerald / Teal visual family) */}
          {(domain === "all" || domain === "oral_film") && (
            <section className="min-w-0 space-y-4 rounded-2xl border-l-4 border-[#047857] border-t border-r border-b border-t-[#D4E4E3] border-r-[#D4E4E3] border-b-[#D4E4E3] bg-white p-4 shadow-xs sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Pill className="h-5 w-5 text-[#047857]" aria-hidden="true" />
                  <div>
                    <h2 className="text-lg font-bold text-[#0B3B3C]">
                      {lang === "id"
                        ? "Jejak 1: Kepatuhan Penggunaan Oral Film"
                        : "Track 1: Oral Film Usage & Adherence"}
                    </h2>
                    <p className="text-xs text-[#355455]">
                      {lang === "id"
                        ? "Data kepatuhan protokol & catatan keluhan terenkripsi"
                        : "Protocol adherence & encrypted comfort journal"}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#065F46]">
                  {data.oral_film_logs.length} {lang === "id" ? "Sesi" : "Logs"}
                </span>
              </div>

              <OralFilmAdherenceChart series={data.oral_film_frequency_series} lang={lang} />

              <div className="grid min-w-0 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {data.oral_film_logs.slice(0, 9).map((log) => (
                  <button
                    key={log.id}
                    type="button"
                    onClick={() => setSelected({ kind: "oral_film", item: log })}
                    className="card-interactive btn-press w-full min-w-0 overflow-hidden rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-3 text-left hover:border-[#047857]"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono-tabular font-bold text-[#0B3B3C]">
                        {log.taken_at.slice(0, 10)}
                      </span>
                      <span className="rounded bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-bold text-[#065F46]">
                        {log.slot_key}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#355455]">
                      Status: <strong>{log.status}</strong>
                    </p>
                    {log.complaint_notes && (
                      <p className="mt-1 truncate text-xs text-[#4B696A]">{log.complaint_notes}</p>
                    )}
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Track B: Colorimetric Analysis (Burnished Gold visual family) */}
          {(domain === "all" || domain === "colorimetric") && (
            <section className="min-w-0 space-y-4 rounded-2xl border-l-4 border-[#C89B3C] border-t border-r border-b border-t-[#D4E4E3] border-r-[#D4E4E3] border-b-[#D4E4E3] bg-white p-4 shadow-xs sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Camera className="h-5 w-5 text-[#704E00]" aria-hidden="true" />
                  <div>
                    <h2 className="text-lg font-bold text-[#0B3B3C]">
                      {lang === "id"
                        ? "Jejak 2: Riwayat Pembacaan Kolorimetri (RGB & CIELAB)"
                        : "Track 2: Colorimetric Readout History (RGB & CIELAB)"}
                    </h2>
                    <p className="text-xs text-[#355455]">
                      {lang === "id"
                        ? "Dipisahkan secara visual dari kepatuhan penggunaan agar tidak dianggap sebagai bukti keberhasilan klinis"
                        : "Visually separated from adherence logs so color shifts are never misread as clinical efficacy"}
                    </p>
                  </div>
                </div>
                <SimulationBadge />
              </div>

              <ColorimetricTrendChart
                points={[...data.colorimetric_analyses].reverse()}
                lang={lang}
              />

              <div className="grid min-w-0 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {data.colorimetric_analyses.map((col) => (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => setSelected({ kind: "colorimetric", item: col })}
                    className="card-interactive btn-press w-full min-w-0 overflow-hidden rounded-xl border border-[#F2E2B3] bg-[#FEF9E7]/60 p-3.5 text-left hover:border-[#C89B3C]"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono-tabular font-bold text-[#704E00]">
                        {col.captured_at.slice(0, 10)}
                      </span>
                      <span className="font-mono-tabular rounded bg-white px-2 py-0.5 text-[11px] font-bold text-[#704E00]">
                        ΔE {col.delta_e_2000}
                      </span>
                    </div>
                    <p className="font-mono-tabular mt-1.5 text-xs text-[#355455]">
                      RGB ({Math.round(col.rgb_mean.r)}, {Math.round(col.rgb_mean.g)},{" "}
                      {Math.round(col.rgb_mean.b)}) · L* {col.lab_mean.l}
                    </p>
                    <p className="mt-1 text-[11px] font-semibold text-[#047857]">
                      {t.common.viewDetails}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Session Detail Modal */}
      {selected && (
        <div
          className="animate-panel fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="animate-modal max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-[#0B3B3C]" aria-hidden="true" />
                <h3 className="text-lg font-bold text-[#0B3B3C]">
                  {selected.kind === "oral_film"
                    ? lang === "id"
                      ? "Detail Sesi Oral Film"
                      : "Oral Film Session Detail"
                    : lang === "id"
                    ? "Detail Sesi Kolorimetri"
                    : "Colorimetric Session Detail"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label={t.common.close}
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[#C6DCDC]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {selected.kind === "oral_film" ? (
              <div className="mt-4 space-y-2 text-sm text-[#355455]">
                <p>
                  <strong>{lang === "id" ? "Waktu:" : "Timestamp:"}</strong>{" "}
                  {selected.item.taken_at}
                </p>
                <p>
                  <strong>Slot:</strong> {selected.item.slot_key}
                </p>
                <p>
                  <strong>Status:</strong> {selected.item.status}
                </p>
                <p>
                  <strong>{lang === "id" ? "Keluhan / Catatan:" : "Notes:"}</strong>{" "}
                  {selected.item.complaint_notes || "-"}
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3 text-sm text-[#355455]">
                <SimulationBadge />
                <p className="font-mono-tabular text-xs">
                  <strong>{lang === "id" ? "Waktu:" : "Captured:"}</strong>{" "}
                  {selected.item.captured_at}
                </p>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl bg-[#F5F9F9] p-3">
                    <p className="font-bold text-[#0B3B3C]">RGB & HSV</p>
                    <p className="font-mono-tabular mt-1">
                      R:{selected.item.rgb_mean.r} G:{selected.item.rgb_mean.g} B:
                      {selected.item.rgb_mean.b}
                    </p>
                    <p className="font-mono-tabular">
                      H:{selected.item.hsv_mean.h} S:{selected.item.hsv_mean.s}% V:
                      {selected.item.hsv_mean.v}%
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FEF9E7] p-3">
                    <p className="font-bold text-[#704E00]">CIELAB & ΔE</p>
                    <p className="font-mono-tabular mt-1">
                      L*:{selected.item.lab_mean.l} a*:{selected.item.lab_mean.a} b*:
                      {selected.item.lab_mean.b}
                    </p>
                    <p className="font-mono-tabular">
                      ΔE2000: {selected.item.delta_e_2000} ({selected.item.intensity_change_pct}%)
                    </p>
                  </div>
                </div>
                <NonDiagnosticBanner tone="amber" />
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
