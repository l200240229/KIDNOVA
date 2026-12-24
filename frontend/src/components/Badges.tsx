"use client";

import { AlertTriangle, FlaskConical, Globe } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

export function SimulationBadge({ className = "" }: { className?: string }) {
  const { t } = useLanguage();
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37] bg-[#FEF9E7] px-2.5 py-0.5 text-xs font-semibold text-[#704E00] ${className}`}
    >
      <FlaskConical className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{t.common.simulationBadge}</span>
    </span>
  );
}

export function NonDiagnosticBanner({
  message,
  tone = "teal",
}: {
  message?: string;
  tone?: "teal" | "amber";
}) {
  const { t } = useLanguage();
  const text = message || t.common.footerDisclaimer;
  const isAmber = tone === "amber";

  return (
    <div
      role="note"
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed ${
        isAmber
          ? "border-[#D4AF37] bg-[#FEF9E7] text-[#5C3F00]"
          : "border-[#B8D8D6] bg-[#EAF3F2] text-[#0C2627]"
      }`}
    >
      <AlertTriangle
        className={`mt-0.5 h-5 w-5 shrink-0 ${isAmber ? "text-[#8A6100]" : "text-[#0B3B3C]"}`}
        aria-hidden="true"
      />
      <p>{text}</p>
    </div>
  );
}

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { lang, setLang } = useLanguage();

  return (
    <div
      role="group"
      aria-label={lang === "id" ? "Pilih Bahasa" : "Select Language"}
      className="inline-flex items-center rounded-lg border border-[#C6DCDC] bg-white p-0.5 shadow-xs"
    >
      <Globe className="mx-1.5 h-4 w-4 text-[#0B3B3C]" aria-hidden="true" />
      <button
        type="button"
        onClick={() => setLang("id")}
        aria-pressed={lang === "id"}
        className={`min-h-[38px] min-w-[38px] rounded-md px-2.5 text-xs font-semibold transition-colors ${
          lang === "id"
            ? "bg-[#0B3B3C] text-white"
            : "text-[#0C2627] hover:bg-[#EAF3F2]"
        }`}
      >
        {compact ? "ID" : "ID"}
      </button>
      <button
        type="button"
        onClick={() => setLang("en")}
        aria-pressed={lang === "en"}
        className={`min-h-[38px] min-w-[38px] rounded-md px-2.5 text-xs font-semibold transition-colors ${
          lang === "en"
            ? "bg-[#0B3B3C] text-white"
            : "text-[#0C2627] hover:bg-[#EAF3F2]"
        }`}
      >
        {compact ? "EN" : "EN"}
      </button>
    </div>
  );
}
