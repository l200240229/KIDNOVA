"use client";

import { useMemo } from "react";
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  type ChartOptions,
  type ScriptableContext,
} from "chart.js";
import { Bar, Line } from "react-chartjs-2";
import type { Language } from "@/lib/types";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Tooltip,
  Filler
);

interface ColorPoint {
  id: string;
  captured_at: string;
  delta_e_2000: number;
  intensity_change_pct: number;
  aunp_shift_index: number;
}

function formatShortDate(iso: string, lang: Language): string {
  const datePart = iso.slice(0, 10);
  const parsed = new Date(`${datePart}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return datePart.slice(5);
  }
  return new Intl.DateTimeFormat(lang === "id" ? "id-ID" : "en-US", {
    day: "2-digit",
    month: "short",
  }).format(parsed);
}

function makeVerticalGradient(
  context: ScriptableContext<"line">,
  topColor: string,
  bottomColor: string
) {
  const { ctx, chartArea } = context.chart;
  if (!chartArea) return bottomColor;
  const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
  gradient.addColorStop(0, topColor);
  gradient.addColorStop(1, bottomColor);
  return gradient;
}

export function ColorimetricTrendChart({
  points,
  lang,
}: {
  points: ColorPoint[];
  lang: Language;
}) {
  const labels = useMemo(
    () => points.map((p) => formatShortDate(p.captured_at, lang)),
    [points, lang]
  );

  const data = useMemo(
    () => ({
      labels,
      datasets: [
        {
          label: "CIEDE2000 (ΔE)",
          data: points.map((p) => Number(p.delta_e_2000.toFixed(2))),
          borderColor: "#B48312",
          backgroundColor: (ctx: ScriptableContext<"line">) =>
            makeVerticalGradient(ctx, "rgba(212, 175, 55, 0.20)", "rgba(212, 175, 55, 0.0)"),
          borderWidth: 2,
          fill: true,
          tension: 0.35,
          pointRadius: 3,
          pointHoverRadius: 5,
          pointBackgroundColor: "#FFFFFF",
          pointBorderColor: "#B48312",
          pointBorderWidth: 2,
        },
        {
          label: lang === "id" ? "Perubahan Intensitas (%)" : "Intensity Change (%)",
          data: points.map((p) => Number(p.intensity_change_pct.toFixed(2))),
          borderColor: "#0B3B3C",
          backgroundColor: (ctx: ScriptableContext<"line">) =>
            makeVerticalGradient(ctx, "rgba(11, 59, 60, 0.14)", "rgba(11, 59, 60, 0.0)"),
          borderWidth: 2,
          fill: true,
          tension: 0.35,
          pointRadius: 3,
          pointHoverRadius: 5,
          pointBackgroundColor: "#FFFFFF",
          pointBorderColor: "#0B3B3C",
          pointBorderWidth: 2,
        },
      ],
    }),
    [labels, points, lang]
  );

  const options = useMemo<ChartOptions<"line">>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 350,
      },
      interaction: {
        mode: "index",
        intersect: false,
      },
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          backgroundColor: "#FFFFFF",
          titleColor: "#0B3B3C",
          bodyColor: "#355455",
          borderColor: "#D4E4E3",
          borderWidth: 1,
          padding: 10,
          cornerRadius: 8,
          boxPadding: 5,
          usePointStyle: true,
          titleFont: {
            size: 12,
            weight: 700,
          },
          bodyFont: {
            size: 12,
            weight: 500,
          },
          callbacks: {
            label: (ctx) => {
              const val = ctx.parsed.y ?? 0;
              const isPct = ctx.datasetIndex === 1;
              return ` ${ctx.dataset.label}: ${val.toFixed(1)}${isPct ? "%" : ""}`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: {
            display: false,
          },
          border: {
            color: "#E2ECEB",
          },
          ticks: {
            color: "#64748B",
            maxRotation: 0,
            autoSkip: true,
            maxTicksLimit: 6,
            padding: 6,
            font: {
              size: 11,
            },
          },
        },
        y: {
          beginAtZero: true,
          suggestedMax: 40,
          border: {
            display: false,
            dash: [4, 4],
          },
          grid: {
            color: "#EDF3F3",
          },
          ticks: {
            color: "#64748B",
            padding: 8,
            maxTicksLimit: 5,
            font: {
              size: 11,
            },
          },
        },
      },
    }),
    []
  );

  if (points.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#C6DCDC] bg-[#F5F9F9] p-6 text-center text-sm text-[#355455]">
        {lang === "id"
          ? "Belum ada data pembacaan warna. Lakukan pemindaian pada menu Smart Screening."
          : "No colorimetric readings yet. Run a capture or upload in Smart Screening."}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-2 font-medium text-[#355455]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#B48312]" />
            CIEDE2000 (ΔE)
          </span>
          <span className="inline-flex items-center gap-2 font-medium text-[#355455]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0B3B3C]" />
            {lang === "id" ? "Perubahan Intensitas (%)" : "Intensity Change (%)"}
          </span>
        </div>
        <span className="text-[11px] text-[#64748B]">
          {lang === "id" ? "Arahkan kursor / ketuk titik" : "Hover / tap points"}
        </span>
      </div>

      <div className="relative h-[220px] w-full sm:h-[250px]">
        <Line
          data={data}
          options={options}
          aria-label={
            lang === "id"
              ? "Grafik perkembangan hasil pembacaan warna CIEDE2000 dan persentase intensitas"
              : "Colorimetric trend chart showing CIEDE2000 and intensity change percentage"
          }
        />
      </div>
    </div>
  );
}

export function OralFilmAdherenceChart({
  series,
  lang,
}: {
  series: Array<{ date: string; completed: number; skipped: number }>;
  lang: Language;
}) {
  const recent = useMemo(() => series.slice(-14), [series]);
  const labels = useMemo(
    () => recent.map((s) => formatShortDate(s.date, lang)),
    [recent, lang]
  );

  const data = useMemo(
    () => ({
      labels,
      datasets: [
        {
          label: lang === "id" ? "Selesai Sesuai Protokol" : "Completed per Protocol",
          data: recent.map((s) => s.completed),
          backgroundColor: "#047857",
          hoverBackgroundColor: "#065F46",
          borderRadius: {
            topLeft: 4,
            topRight: 4,
            bottomLeft: 0,
            bottomRight: 0,
          },
          maxBarThickness: 22,
          barPercentage: 0.55,
          categoryPercentage: 0.72,
        },
        {
          label: lang === "id" ? "Terlewat / Dilewati" : "Skipped",
          data: recent.map((s) => s.skipped),
          backgroundColor: "#CBD5E1",
          hoverBackgroundColor: "#94A3B8",
          borderRadius: {
            topLeft: 4,
            topRight: 4,
            bottomLeft: 0,
            bottomRight: 0,
          },
          maxBarThickness: 22,
          barPercentage: 0.55,
          categoryPercentage: 0.72,
        },
      ],
    }),
    [labels, recent, lang]
  );

  const options = useMemo<ChartOptions<"bar">>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 350,
      },
      interaction: {
        mode: "index",
        intersect: false,
      },
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          backgroundColor: "#FFFFFF",
          titleColor: "#0B3B3C",
          bodyColor: "#355455",
          borderColor: "#D4E4E3",
          borderWidth: 1,
          padding: 10,
          cornerRadius: 8,
          boxPadding: 5,
          usePointStyle: true,
          titleFont: {
            size: 12,
            weight: 700,
          },
          bodyFont: {
            size: 12,
            weight: 500,
          },
          callbacks: {
            label: (ctx) => ` ${ctx.dataset.label}: ${ctx.parsed.y ?? 0}`,
          },
        },
      },
      scales: {
        x: {
          stacked: true,
          grid: {
            display: false,
          },
          border: {
            color: "#E2ECEB",
          },
          ticks: {
            color: "#64748B",
            maxRotation: 0,
            autoSkip: true,
            maxTicksLimit: 7,
            padding: 6,
            font: {
              size: 11,
            },
          },
        },
        y: {
          stacked: true,
          beginAtZero: true,
          suggestedMax: 3,
          border: {
            display: false,
            dash: [4, 4],
          },
          grid: {
            color: "#EDF3F3",
          },
          ticks: {
            stepSize: 1,
            precision: 0,
            color: "#64748B",
            padding: 8,
            font: {
              size: 11,
            },
          },
        },
      },
    }),
    []
  );

  if (series.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#C6DCDC] bg-[#F5F9F9] p-6 text-center text-sm text-[#355455]">
        {lang === "id"
          ? "Belum ada catatan penggunaan oral film pada rentang tanggal ini."
          : "No oral film usage logs in this date range."}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-2 font-medium text-[#355455]">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#047857]" />
            {lang === "id" ? "Selesai Sesuai Protokol" : "Completed per Protocol"}
          </span>
          <span className="inline-flex items-center gap-2 font-medium text-[#355455]">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#CBD5E1]" />
            {lang === "id" ? "Terlewat / Dilewati" : "Skipped"}
          </span>
        </div>
        <span className="text-[11px] text-[#64748B]">
          {lang === "id" ? "Target: 2 sesi / hari" : "Target: 2 sessions / day"}
        </span>
      </div>

      <div className="relative h-[210px] w-full sm:h-[235px]">
        <Bar
          data={data}
          options={options}
          aria-label={
            lang === "id"
              ? "Grafik frekuensi penggunaan oral film harian"
              : "Daily oral film adherence frequency chart"
          }
        />
      </div>
    </div>
  );
}
