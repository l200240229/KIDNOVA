"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowRight,
  BookOpen,
  CalendarCheck2,
  Camera,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  FlaskConical,
  Leaf,
  LineChart,
  Pill,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { apiClient, setAuthToken } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { LanguageSwitcher, NonDiagnosticBanner, SimulationBadge } from "./Badges";
import { BrandLogoMark, KidneyAnatomyInteractive } from "./MedicalIllustrations";

export function LandingClient() {
  const { lang, t } = useLanguage();
  const router = useRouter();
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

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

  const workflowSteps = [
    {
      step: "01",
      icon: ClipboardCheck,
      title: lang === "id" ? "Isi Profil & Faktor Risiko" : "Profile & Risk Assessment",
      desc:
        lang === "id"
          ? "Lengkapi riwayat diabetes, hipertensi, dan kuesioner faktor risiko DKD awal sebagai panduan tindak lanjut medis."
          : "Complete diabetes history, hypertension, and initial DKD risk questionnaire for medical follow-up guidance.",
    },
    {
      step: "02",
      icon: CalendarCheck2,
      title: lang === "id" ? "Catat Protokol Oral Film" : "Log Oral Film Protocol",
      desc:
        lang === "id"
          ? "Ikuti jadwal resmi penggunaan Responsive Oral Film, catat waktu pemakaian, dan simpan catatan kondisi harian."
          : "Follow the standardized Responsive Oral Film schedule, log dosing times, and record daily notes.",
    },
    {
      step: "03",
      icon: Camera,
      title: lang === "id" ? "Smart Screening Mulut & Lidah" : "Mouth & Tongue Smart Screening",
      desc:
        lang === "id"
          ? "Arahkan kamera ke mulut dan lidah. Sistem mengunci target otomatis, memeriksa ketajaman, lalu membaca warna CIELAB."
          : "Point the camera at mouth and tongue. Auto-tracking locks the target, checks quality, and reads CIELAB color.",
    },
    {
      step: "04",
      icon: LineChart,
      title: lang === "id" ? "Pantau Progres & Edukasi" : "Track Progress & Learn",
      desc:
        lang === "id"
          ? "Lihat kalender penggunaan, grafik tren perubahan warna simulasi, serta panduan pemeriksaan UACR dan eGFR."
          : "Review the usage calendar, simulated color trend charts, and UACR / eGFR screening guidance.",
    },
  ];

  const scienceHighlights = [
    {
      icon: Leaf,
      badge: lang === "id" ? "Antioksidan Alami" : "Natural Antioxidant",
      title: "Moringa oleifera",
      desc:
        lang === "id"
          ? "Kaya senyawa flavonoid dan polifenol yang berperan membantu meredam stres oksidatif serta menjadi agen pereduksi alami pada sintesis nanopartikel."
          : "Rich in flavonoids and polyphenols that help mitigate oxidative stress while serving as a natural green reducing agent.",
    },
    {
      icon: Sparkles,
      badge: lang === "id" ? "Aktivitas Antiglikasi" : "Antiglycation Activity",
      title: "Curcuma longa",
      desc:
        lang === "id"
          ? "Mengandung kurkuminoid yang diteliti potensinya dalam menghambat pembentukan Advanced Glycation End-products (AGEs) terkait hiperglikemia."
          : "Contains curcuminoids studied for inhibiting Advanced Glycation End-product (AGE) formation linked to hyperglycemia.",
    },
    {
      icon: FlaskConical,
      badge: lang === "id" ? "Sensor Kolorimetri" : "Colorimetric Sensor",
      title: "Green-Synthesis AuNPs",
      desc:
        lang === "id"
          ? "Nanopartikel emas hijau pada matriks oral film menghasilkan respons perubahan warna yang dapat dianalisis secara digital melalui ruang warna CIELAB."
          : "Green-synthesized gold nanoparticles embedded in the oral film yield digital colorimetric shifts measurable in CIELAB space.",
    },
  ];

  const faqs = [
    {
      q:
        lang === "id"
          ? "Apakah KIDNOVA menggantikan obat diabetes atau tes laboratorium ginjal?"
          : "Does KIDNOVA replace diabetes medication or kidney lab tests?",
      a:
        lang === "id"
          ? "Tidak. KIDNOVA adalah platform pendamping kandidat terapi adjuvan dan skrining awal. Hasil analisis warna maupun kuesioner tidak menggantikan obat dokter atau pemeriksaan UACR dan eGFR di fasilitas kesehatan."
          : "No. KIDNOVA is an adjuvant candidate companion and early screening platform. Colorimetric results and questionnaires do not replace prescribed therapy or clinical UACR and eGFR testing.",
    },
    {
      q:
        lang === "id"
          ? "Bagaimana cara kerja kamera pada fitur Smart Screening?"
          : "How does the Smart Screening camera feature work?",
      a:
        lang === "id"
          ? "Saat Anda membuka mulut dan menunjukkan lidah ke kamera, kotak panduan akan mengunci area mulut & lidah secara otomatis. Setelah foto diambil, OpenCV memeriksa ketajaman, pencahayaan, serta membaca warna dalam format RGB, HSV, dan CIELAB."
          : "When you open your mouth and show your tongue to the camera, the guide automatically locks onto the mouth & tongue region. OpenCV checks sharpness and lighting before reading RGB, HSV, and CIELAB values.",
    },
    {
      q:
        lang === "id"
          ? "Apakah data kesehatan dan riwayat penggunaan saya aman?"
          : "Are my health notes and usage history secure?",
      a:
        lang === "id"
          ? "Ya. Akun dilindungi autentikasi terenkripsi, data penggunaan oral film dipisahkan dari data analisis warna dan profil risiko, serta catatan sensitif disimpan secara aman di akun Anda."
          : "Yes. Accounts are protected with authenticated access, and oral film logs, colorimetric readings, and risk profiles are stored separately inside your account.",
    },
    {
      q:
        lang === "id"
          ? "Apakah saya bisa mencoba seluruh fitur tanpa mendaftar terlebih dahulu?"
          : "Can I try all features without creating an account first?",
      a:
        lang === "id"
          ? "Bisa. Klik tombol 'Coba Akun Demo Sekarang' di bagian atas untuk langsung masuk ke Dashboard, mencoba Smart Screening, My Oral Film, My Progress, hingga ekspor riwayat."
          : "Yes. Click 'Try Demo Account Now' above to jump straight into the Dashboard, Smart Screening, My Oral Film, My Progress, and history export.",
    },
  ];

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

      <main id="main-content" className="mx-auto max-w-7xl space-y-14 px-4 py-8 sm:px-6 sm:py-12">
        {/* Hero Section */}
        <section className="grid gap-8 rounded-3xl border border-[#D4E4E3] bg-gradient-to-br from-white via-[#F7FBFA] to-[#ECFDF5]/60 p-6 shadow-xs lg:grid-cols-[1.12fr_0.88fr] lg:items-center lg:p-10">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#065F46]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {t.landing.eyebrow}
              </span>
              <SimulationBadge />
            </div>

            <h1 className="text-3xl font-bold leading-tight tracking-tight text-[#0B3B3C] sm:text-4xl lg:text-[2.65rem]">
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
                className="btn-press group inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#047857] px-5 py-3 text-sm font-bold text-white shadow-xs hover:bg-[#065F46] hover:shadow-md disabled:opacity-60"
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
            <div className="overflow-hidden rounded-2xl border border-[#D4E4E3] bg-white p-3 shadow-xs">
              <Image
                src="/images/kidnova-hero-3d.webp"
                alt={
                  lang === "id"
                    ? "Ilustrasi 3D platform kesehatan digital KIDNOVA dengan pemindaian kolorimetri smartphone dan model anatomi ginjal"
                    : "KIDNOVA 3D digital healthcare illustration with smartphone colorimetry scan and anatomical kidney model"
                }
                width={1152}
                height={864}
                priority
                className="aspect-[4/3] w-full rounded-xl object-cover"
              />
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1">
                <div>
                  <p className="text-xs font-bold text-[#0B3B3C]">
                    {lang === "id" ? "Pemantauan Digital Terintegrasi" : "Integrated Digital Monitoring"}
                  </p>
                  <p className="text-[11px] text-[#4B696A]">
                    Moringa oleifera · Curcuma longa · Green AuNPs
                  </p>
                </div>
                <span className="rounded-full bg-[#EAF3F2] px-2.5 py-1 text-[11px] font-bold text-[#0B3B3C]">
                  OpenCV + CIELAB
                </span>
              </div>
            </div>
            <div className="rounded-2xl border border-[#D4AF37] bg-[#FEF9E7] px-4 py-3 text-xs leading-relaxed text-[#5C3F00]">
              <strong className="font-bold">Green-Synthesis AuNPs (Moringa oleifera &amp; Curcuma longa): </strong>
              {lang === "id"
                ? "Kandidat terapi adjuvan antioksidan & antiglikasi dengan respons kolorimetri digital—bukan pengganti obat medis atau diagnosis DKD."
                : "Antioxidant & antiglycation adjuvant candidate with digital colorimetric responsiveness—not a substitute for clinical therapy or diagnosis."}
            </div>
          </div>
        </section>

        {/* How KIDNOVA Works - 4 Step Flow */}
        <section aria-labelledby="how-it-works-heading" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">
                {lang === "id" ? "Alur Pendampingan" : "Care Workflow"}
              </p>
              <h2 id="how-it-works-heading" className="mt-1 text-2xl font-bold text-[#0B3B3C]">
                {lang === "id" ? "Cara Kerja KIDNOVA dalam 4 Langkah" : "How KIDNOVA Works in 4 Simple Steps"}
              </h2>
            </div>
            <p className="max-w-md text-sm text-[#355455]">
              {lang === "id"
                ? "Dirancang sederhana agar pasien diabetes dan masyarakat umum dapat memantau penggunaan oral film dengan nyaman."
                : "Designed cleanly so patients and general users can track oral film usage effortlessly."}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {workflowSteps.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="card-interactive flex flex-col rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF3F2] text-[#0B3B3C]">
                      <Icon className="h-5 w-5 text-[#047857]" aria-hidden="true" />
                    </span>
                    <span className="font-mono-tabular text-xs font-bold text-[#94A3B8]">{item.step}</span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#0B3B3C]">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#355455]">{item.desc}</p>
                </div>
              );
            })}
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

        {/* Product Science Highlights */}
        <section
          aria-labelledby="science-heading"
          className="rounded-3xl border border-[#D4E4E3] bg-white p-6 shadow-xs sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#B48A2C]">
                {lang === "id" ? "Sains Produk & Inovasi" : "Product Science & Formulation"}
              </p>
              <h2 id="science-heading" className="mt-1 text-2xl font-bold text-[#0B3B3C]">
                {lang === "id"
                  ? "Kombinasi Moringa oleifera, Curcuma longa & Green AuNPs"
                  : "Moringa oleifera, Curcuma longa & Green AuNPs"}
              </h2>
            </div>
            <Link
              href="/kidney-education"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#C6DCDC] bg-[#F5F9F9] px-4 text-sm font-semibold text-[#0B3B3C] hover:bg-[#EAF3F2]"
            >
              <span>{lang === "id" ? "Baca Riset & Edukasi" : "Read Science & Education"}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {scienceHighlights.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-2xl border border-[#E2ECEB] bg-[#F8FBFB] p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#047857] shadow-2xs">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-bold text-[#065F46]">
                      {item.badge}
                    </span>
                  </div>
                  <h3 className="mt-3.5 text-base font-bold text-[#0B3B3C]">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#355455]">{item.desc}</p>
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

        {/* Quick FAQ */}
        <section aria-labelledby="faq-heading" className="space-y-4">
          <div>
            <h2 id="faq-heading" className="text-2xl font-bold text-[#0B3B3C]">
              {lang === "id" ? "Pertanyaan yang Sering Diajukan" : "Frequently Asked Questions"}
            </h2>
            <p className="mt-1 text-sm text-[#355455]">
              {lang === "id"
                ? "Informasi singkat seputar penggunaan KIDNOVA, kamera Smart Screening, dan keamanan data."
                : "Quick answers about using KIDNOVA, Smart Screening camera, and data privacy."}
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.q}
                  className="rounded-2xl border border-[#D4E4E3] bg-white p-4 shadow-xs transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-start justify-between gap-3 text-left"
                  >
                    <span className="text-sm font-bold text-[#0B3B3C]">{faq.q}</span>
                    <ChevronDown
                      className={`mt-0.5 h-4 w-4 shrink-0 text-[#047857] transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && <p className="mt-2.5 text-sm leading-relaxed text-[#355455]">{faq.a}</p>}
                </div>
              );
            })}
          </div>
        </section>

        {/* Bottom CTA Banner */}
        <section className="rounded-3xl bg-gradient-to-r from-[#0B3B3C] via-[#0B4A44] to-[#047857] p-6 text-white shadow-sm sm:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-2xl font-bold tracking-tight">
                {lang === "id"
                  ? "Siap Mencoba Pendampingan KIDNOVA?"
                  : "Ready to Explore KIDNOVA Digital Care?"}
              </h2>
              <p className="text-sm leading-relaxed text-[#D1FAE5]">
                {lang === "id"
                  ? "Masuk langsung dengan akun demo atau buat akun pribadi untuk mencatat jadwal oral film, menguji Smart Screening kamera, dan memantau progres Anda."
                  : "Start right away with the demo account or create a personal account to log oral film schedules, test Smart Screening, and monitor your progress."}
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleDemoEnter}
                disabled={demoLoading}
                className="btn-press inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-[#0B3B3C] hover:bg-[#ECFDF5] disabled:opacity-60"
              >
                <FlaskConical className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                <span>
                  {demoLoading
                    ? t.common.loading
                    : lang === "id"
                    ? "Masuk Akun Demo"
                    : "Enter Demo Workspace"}
                </span>
              </button>
              <Link
                href="/register"
                className="btn-press inline-flex min-h-[46px] items-center justify-center rounded-xl border border-white/40 bg-white/10 px-5 text-sm font-bold text-white hover:bg-white/20"
              >
                {t.landing.createAccountCta}
              </Link>
            </div>
          </div>
        </section>

        <NonDiagnosticBanner tone="amber" />
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-[#D4E4E3] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 text-xs text-[#4B696A] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2.5">
            <BrandLogoMark className="h-7 w-7 shrink-0" />
            <div>
              <p className="font-bold text-[#0B3B3C]">{t.brandName}</p>
              <p>{t.tagline}</p>
            </div>
          </div>
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-4 font-semibold text-[#0B3B3C]">
            <Link href="/kidney-education" className="hover:text-[#047857]">
              {t.nav.kidneyEducation}
            </Link>
            <Link href="/smart-screening" className="hover:text-[#047857]">
              {t.nav.smartScreening}
            </Link>
            <Link href="/my-oral-film" className="hover:text-[#047857]">
              {t.nav.myOralFilm}
            </Link>
            <Link href="/login" className="hover:text-[#047857]">
              {t.common.login}
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
