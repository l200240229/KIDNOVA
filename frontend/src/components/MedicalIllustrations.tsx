"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowRight, Layers, Leaf, Sparkles } from "lucide-react";
import type { Language } from "@/lib/types";

export function BrandLogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <span
      className={`relative inline-flex shrink-0 overflow-hidden rounded-xl border border-[#C6DCDC] bg-[#F3F8F8] shadow-xs ${className}`}
    >
      <Image
        src="/images/kidnova-logo.webp"
        alt="KIDNOVA Logo"
        width={64}
        height={64}
        priority
        className="h-full w-full object-cover"
      />
    </span>
  );
}

const KIDNEY_HOTSPOTS = [
  {
    id: "cortex",
    xPct: 53,
    yPct: 22,
    label_id: "Korteks & Glomerulus",
    label_en: "Renal Cortex & Glomerulus",
    desc_id:
      "Lapisan luar ginjal tempat jutaan glomerulus menyaring darah. Kadar glukosa tinggi jangka panjang memicu stres oksidatif dan AGEs di area ini.",
    desc_en:
      "Outer kidney layer housing millions of glomeruli that filter blood. Chronic high glucose triggers oxidative stress and AGEs here.",
  },
  {
    id: "medulla",
    xPct: 36,
    yPct: 51,
    label_id: "Medula & Tubulus Nefron",
    label_en: "Medulla & Nephron Tubules",
    desc_id:
      "Mengatur keseimbangan air, elektrolit, dan reabsorpsi nutrisi sebelum urin dialirkan ke pelvis renalis.",
    desc_en:
      "Regulates fluid balance, electrolytes, and nutrient reabsorption before urine enters the renal pelvis.",
  },
  {
    id: "vessels",
    xPct: 74,
    yPct: 50,
    label_id: "Pembuluh Darah Renal",
    label_en: "Renal Blood Vessels",
    desc_id:
      "Arteri dan vena renalis membawa darah bertekanan tinggi ke ginjal. Pengendalian hipertensi sangat krusial untuk mencegah beban berlebih.",
    desc_en:
      "Renal artery and vein deliver high-flow blood. Managing blood pressure protects these vessels from hyperfiltration strain.",
  },
  {
    id: "ureter",
    xPct: 68,
    yPct: 74,
    label_id: "Jalur Urin & Skrining UACR",
    label_en: "Urinary Tract & UACR Screening",
    desc_id:
      "Kebocoran protein albumin dari glomerulus yang terganggu dideteksi lewat pemeriksaan laboratorium UACR pada sampel urin.",
    desc_en:
      "Albumin protein leakage from stressed glomeruli is detected clinically via laboratory UACR testing in urine.",
  },
] as const;

export function KidneyAnatomyInteractive({
  lang,
  interactive = true,
  compact = false,
}: {
  lang: Language;
  interactive?: boolean;
  compact?: boolean;
}) {
  const [selectedId, setSelectedId] = useState<string>("cortex");
  const active = KIDNEY_HOTSPOTS.find((h) => h.id === selectedId) ?? KIDNEY_HOTSPOTS[0];

  return (
    <div className="h-full rounded-2xl border border-[#D4E4E3] bg-white p-4 shadow-xs sm:p-5">
      <div
        className={`grid h-full gap-4 sm:gap-5 ${
          compact
            ? "grid-cols-1 xl:grid-cols-[245px_1fr]"
            : "grid-cols-1 md:grid-cols-[340px_1fr]"
        }`}
      >
        {/* Full-height seamless 3D anatomical kidney showcase */}
        <div className="flex h-full min-h-[250px] items-center justify-center overflow-hidden rounded-2xl border border-[#DCE7E9] bg-gradient-to-b from-[#EAF0F3] to-[#E7F0F2]">
          <div
            className={`relative aspect-square w-full ${
              compact ? "max-w-[260px]" : "max-w-[340px]"
            }`}
          >
            <Image
              src="/images/kidney-anatomy-red-3d.webp"
              alt={
                lang === "id"
                  ? "Ilustrasi 3D penampang anatomi ginjal manusia dan titik edukasi DKD"
                  : "3D cross-section anatomical illustration of a human kidney with DKD landmarks"
              }
              width={760}
              height={760}
              sizes={compact ? "260px" : "340px"}
              className="h-full w-full object-cover transition-transform duration-500 ease-out hover:scale-[1.025]"
            />

            {interactive &&
              KIDNEY_HOTSPOTS.map((spot) => {
                const isSelected = spot.id === selectedId;
                const label = lang === "id" ? spot.label_id : spot.label_en;
                return (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => setSelectedId(spot.id)}
                    aria-label={label}
                    aria-pressed={isSelected}
                    style={{ left: `${spot.xPct}%`, top: `${spot.yPct}%` }}
                    className={`btn-press absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 transition-transform duration-200 before:absolute before:-inset-2 before:content-[''] ${
                      isSelected
                        ? "scale-110 border-[#0B3B3C] bg-[#D4AF37] shadow-md"
                        : "border-[#0B3B3C] bg-white/90 hover:scale-110"
                    }`}
                  >
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="animate-soft-pulse pointer-events-none absolute inset-0 rounded-full border-2 border-[#D4AF37]"
                      />
                    )}
                    <span
                      className={`relative h-2.5 w-2.5 rounded-full transition-colors ${
                        isSelected ? "bg-[#0B3B3C]" : "bg-[#047857]"
                      }`}
                    />
                  </button>
                );
              })}
          </div>
        </div>

        {/* Right interactive controls + active detail + UACR/eGFR strip */}
        <div className="flex h-full min-w-0 flex-col justify-between gap-3">
          {interactive && (
            <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Bagian Anatomi Ginjal">
              {KIDNEY_HOTSPOTS.map((spot) => {
                const isSelected = spot.id === selectedId;
                return (
                  <button
                    key={spot.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedId(spot.id)}
                    className={`min-h-[44px] rounded-xl border px-3 py-2 text-left text-xs font-semibold leading-snug transition-colors ${
                      isSelected
                        ? "border-[#0B3B3C] bg-[#0B3B3C] text-white"
                        : "border-[#C6DCDC] bg-[#F5F9F9] text-[#0C2627] hover:bg-[#EAF3F2]"
                    }`}
                  >
                    {lang === "id" ? spot.label_id : spot.label_en}
                  </button>
                );
              })}
            </div>
          )}

          <div
            key={active.id}
            className="animate-panel flex flex-1 flex-col justify-center rounded-xl border border-[#D4E4E3] bg-[#F5F9F9] p-4"
          >
            <h3 className="text-sm font-bold text-[#0B3B3C]">
              {lang === "id" ? active.label_id : active.label_en}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#355455]">
              {lang === "id" ? active.desc_id : active.desc_en}
            </p>
          </div>

          <div className="grid gap-2 text-xs sm:grid-cols-2">
            <div className="rounded-xl bg-[#EAF3F2] px-3 py-2.5">
              <p className="font-bold text-[#0B3B3C]">UACR (Albuminuria)</p>
              <p className="mt-0.5 text-[11px] leading-snug text-[#355455]">
                {lang === "id"
                  ? "Deteksi kebocoran albumin urin."
                  : "Detects urine albumin leakage."}
              </p>
            </div>
            <div className="rounded-xl bg-[#ECFDF5] px-3 py-2.5">
              <p className="font-bold text-[#065F46]">eGFR (Laju Filtrasi)</p>
              <p className="mt-0.5 text-[11px] leading-snug text-[#355455]">
                {lang === "id"
                  ? "Uji lab kapasitas filtrasi ginjal."
                  : "Lab test of kidney filtration rate."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function OralFilmPouchIllustration({
  lang,
  priority = false,
}: {
  lang: Language;
  priority?: boolean;
}) {
  return (
    <figure className="w-full space-y-2.5">
      <div className="overflow-hidden rounded-2xl border border-[#D4E4E3] bg-[#F5F9F9] shadow-xs">
        <Image
          src="/images/oral-film-3d.webp"
          alt={
            lang === "id"
              ? "Render 3D kemasan foil dan lembaran Responsive Oral Film Moringa oleifera, Curcuma longa, dan AuNPs"
              : "3D studio render of foil pouch and Responsive Oral Film containing Moringa oleifera, Curcuma longa, and AuNPs"
          }
          width={960}
          height={640}
          priority={priority}
          sizes="(max-width: 768px) 100vw, 480px"
          className="h-auto w-full object-cover transition-transform duration-500 ease-out hover:scale-[1.02]"
        />
      </div>
      <figcaption className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#355455]">
        <span className="font-bold text-[#0B3B3C]">
          {lang === "id" ? "Zona Baca Kolorimetri (ROI)" : "Colorimetric Read Zone (ROI)"}
        </span>
        <span>
          {lang === "id"
            ? "Moringa oleifera · Curcuma longa · Green AuNPs (~60 dtk)"
            : "Moringa oleifera · Curcuma longa · Green AuNPs (~60s)"}
        </span>
      </figcaption>
    </figure>
  );
}

export function GreenSynthesisDiagram({ lang }: { lang: Language }) {
  const steps = [
    {
      icon: Leaf,
      title: "Moringa & Curcuma",
      sub: lang === "id" ? "Ekstrak Bio-Reduktor Alami" : "Natural Bio-Reductants",
      cardClass: "border-[#047857]/40 bg-[#ECFDF5]",
      titleClass: "text-[#064E3B]",
      iconClass: "bg-[#047857] text-white",
    },
    {
      icon: Sparkles,
      title: "Green-Synthesis AuNPs",
      sub: lang === "id" ? "Nanopartikel Emas Ramah Lingkungan" : "Eco-Friendly Gold Nanoparticles",
      cardClass: "border-[#C89B3C] bg-[#FEF9E7]",
      titleClass: "text-[#704E00]",
      iconClass: "bg-[#B48312] text-white",
    },
    {
      icon: Layers,
      title: "Responsive Oral Film",
      sub: lang === "id" ? "Kandidat Adjuvan + Kolorimetri" : "Adjuvant Candidate + Colorimetry",
      cardClass: "border-[#0B3B3C]/40 bg-[#EAF3F2]",
      titleClass: "text-[#0B3B3C]",
      iconClass: "bg-[#0B3B3C] text-white",
    },
  ];

  return (
    <div
      className="space-y-2.5"
      role="region"
      aria-label={
        lang === "id"
          ? "Alur Green Synthesis AuNPs menjadi Responsive Oral Film"
          : "Green Synthesis AuNPs to Responsive Oral Film workflow"
      }
    >
      {steps.map((step, idx) => {
        const Icon = step.icon;
        return (
          <div key={step.title} className="space-y-1.5">
            <div className={`card-interactive flex items-center gap-3.5 rounded-xl border p-3 shadow-xs ${step.cardClass}`}>
              <div
                className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${step.iconClass}`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className={`text-sm font-bold ${step.titleClass}`}>{step.title}</p>
                <p className="text-xs text-[#355455]">{step.sub}</p>
              </div>
            </div>
            {idx < steps.length - 1 && (
              <div className="flex justify-center text-[#0B3B3C]" aria-hidden="true">
                <ArrowRight className="h-4 w-4 rotate-90" />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
