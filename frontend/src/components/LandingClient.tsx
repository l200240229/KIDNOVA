"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  FlaskConical,
  Pill,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { apiClient, setAuthToken } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { LanguageSwitcher, NonDiagnosticBanner, SimulationBadge } from "./Badges";
import { BrandLogoMark, KidneyAnatomyInteractive, OralFilmPouchIllustration } from "./MedicalIllustrations";

export function LandingClient() {
  const { lang, t } = useLanguage();
  const router = useRouter();
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  const handleDemoEnter = async () => {
    setDemoLoading(true);
    setDemoError(null);
    try {
      const auth = await apiClient.demoLogin();
      setAuthToken(auth.access_token);
      router.push("/dashboard");
    } catch (err) {
      setDemoError(err instanceof Error ? err.message : "Failed to load demo session.");
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F9F9] text-[#0C2627]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#D4E4E3] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <BrandLogoMark className="h-10 w-10 shrink-0" />
            <div>
              <p className="text-base font-bold text-[#0B3B3C]">{t.brandName}</p>
              <p className="text-xs font-medium text-[#355455]">{t.tagline}</p>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/kidney-education"
              className="hidden min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-[#0B3B3C] hover:bg-[#EAF3F2] sm:inline-flex"
            >
              <BookOpen className="h-4 w-4 text-[#047857]" aria-hidden="true" />
              <span>{t.nav.kidneyEducation}</span>
            </Link>
            <LanguageSwitcher compact />
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#0B3B3C] px-3.5 text-sm font-semibold text-[#0B3B3C] transition-colors hover:bg-[#EAF3F2]"
            >
              {t.common.login}
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6 sm:py-12">
        {/* Hero Section */}
        <section className="grid gap-8 rounded-3xl border border-[#D4E4E3] bg-white p-6 shadow-xs lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:p-10">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#065F46]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {t.landing.eyebrow}
              </span>
              <SimulationBadge />
            </div>

            <h1 className="text-3xl font-bold leading-tight tracking-tight text-[#0B3B3C] sm:text-4xl">
              {t.landing.heroTitle}
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-[#355455]">{t.landing.heroDesc}</p>

            {demoError && (
              <div
                role="alert"
                className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
              >
                {demoError}
              </div>
            )}

            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={handleDemoEnter}
                disabled={demoLoading}
                className="btn-press inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#047857] px-5 py-3 text-sm font-bold text-white shadow-xs hover:bg-[#065F46] hover:shadow-md disabled:opacity-60"
              >
                <FlaskConical className="h-4 w-4" aria-hidden="true" />
                <span>{demoLoading ? t.common.loading : t.landing.startDemo}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </button>

              <Link
                href="/register"
                className="btn-press inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0B3B3C] px-5 py-3 text-sm font-bold text-white hover:bg-[#082D2E] hover:shadow-md"
              >
                {t.landing.createAccountCta}
              </Link>
            </div>

            <div>
              <Link
                href="/kidney-education"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0B3B3C] underline decoration-[#C89B3C] decoration-2 underline-offset-4 transition-colors hover:text-[#047857]"
              >
                <BookOpen className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                <span>{lang === "id" ? "Pelajari Edukasi Ginjal & Sains Produk" : "Explore Kidney & Product Science"}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid gap-4 border-t border-[#E2ECEB] pt-4 sm:grid-cols-3">
              {[
                {
                  icon: ShieldCheck,
                  title: lang === "id" ? "Enkripsi Data Sensitif" : "Encrypted Health Notes",
                  sub: lang === "id" ? "Catatan terenkripsi at-rest" : "Protected at rest",
                },
                {
                  icon: Camera,
                  title: "OpenCV ROI & CIELAB",
                  sub: lang === "id" ? "Cek kualitas sebelum baca" : "Pre-read quality gate",
                },
                {
                  icon: CheckCircle2,
                  title: lang === "id" ? "Panduan UACR & eGFR" : "UACR & eGFR Guidance",
                  sub: lang === "id" ? "Skrining awal non-diagnostik" : "Non-diagnostic screening",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="flex items-start gap-2.5">
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-bold text-[#0B3B3C]">{item.title}</p>
                      <p className="text-[11px] text-[#4B696A]">{item.sub}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-[#E2ECEB] bg-white p-3 shadow-xs">
              <OralFilmPouchIllustration lang={lang} priority />
            </div>
            <div className="rounded-2xl border border-[#D4AF37] bg-[#FEF9E7] px-4 py-3 text-xs leading-relaxed text-[#5C3F00]">
              <strong className="font-bold">
                {lang === "id"
                  ? "Green-Synthesis AuNPs (Moringa oleifera & Curcuma longa): "
                  : "Green-Synthesis AuNPs (Moringa oleifera & Curcuma longa): "}
              </strong>
              {lang === "id"
                ? "Kandidat terapi adjuvan antioksidan & antiglikasi dengan respons kolorimetri digital—bukan pengganti obat medis atau diagnosis DKD."
                : "Antioxidant & antiglycation adjuvant candidate with digital colorimetric responsiveness—not a substitute for clinical therapy or diagnosis."}
            </div>
          </div>
        </section>

        {/* Three Core Pillars */}
        <section aria-labelledby="pillars-heading" className="space-y-4">
          <h2 id="pillars-heading" className="text-2xl font-bold text-[#0B3B3C]">
            {t.landing.pillarsTitle}
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                icon: Pill,
                title: t.landing.pillar1Title,
                desc: t.landing.pillar1Desc,
                href: "/my-oral-film",
                accent: "border-[#047857]/30",
              },
              {
                icon: Camera,
                title: t.landing.pillar2Title,
                desc: t.landing.pillar2Desc,
                href: "/smart-screening",
                accent: "border-[#D4AF37]/60",
              },
              {
                icon: Activity,
                title: t.landing.pillar3Title,
                desc: t.landing.pillar3Desc,
                href: "/profile",
                accent: "border-[#0B3B3C]/30",
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className={`card-interactive flex flex-col rounded-2xl border bg-white p-5 shadow-xs ${card.accent}`}
                >
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF3F2] text-[#0B3B3C]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-3.5 text-lg font-bold text-[#0B3B3C]">{card.title}</h3>
                  <p className="mt-1.5 flex-1 text-sm leading-relaxed text-[#355455]">{card.desc}</p>
                  <Link
                    href={card.href}
                    className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 text-sm font-bold text-[#047857] hover:underline"
                  >
                    <span>{t.common.viewDetails}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              );
            })}
          </div>
        </section>

        {/* Interactive Kidney Explorer Preview */}
        <section aria-labelledby="anatomy-preview-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="anatomy-preview-heading" className="text-2xl font-bold text-[#0B3B3C]">
              {lang === "id"
                ? "Ilustrasi Interaktif Anatomi Ginjal & DKD"
                : "Interactive Kidney Anatomy & DKD Guide"}
            </h2>
            <Link
              href="/kidney-education"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#C6DCDC] bg-white px-4 text-sm font-semibold text-[#0B3B3C] hover:bg-[#EAF3F2]"
            >
              <span>{lang === "id" ? "Buka Pusat Edukasi" : "Open Education Hub"}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <KidneyAnatomyInteractive lang={lang} />
        </section>

        <NonDiagnosticBanner tone="amber" />
      </main>
    </div>
  );
}
