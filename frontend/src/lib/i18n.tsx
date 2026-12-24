"use client";

import React, { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import type { Language } from "./types";

const STORAGE_LANG_KEY = "kidnova_lang";
const LANG_EVENT = "kidnova-lang-change";

export const TRANSLATIONS = {
  id: {
    brandName: "KIDNOVA",
    tagline: "Responsive Oral Film, Protect Your Kidney",
    nav: {
      dashboard: "Dashboard",
      myOralFilm: "My Oral Film",
      smartScreening: "Smart Screening",
      myProgress: "My Progress",
      kidneyEducation: "Kidney Education",
      profile: "Profile & Settings",
    },
    common: {
      simulationBadge: "Data Simulasi / Prototype",
      nonDiagnosticBadge: "Pendamping Riset — Bukan Diagnosis",
      loading: "Memuat data kesehatan digital...",
      demoLogin: "Masuk Akun Demo",
      login: "Masuk",
      register: "Daftar Akun",
      logout: "Keluar",
      save: "Simpan Perubahan",
      savedSuccess: "Perubahan berhasil disimpan.",
      retry: "Coba Lagi",
      close: "Tutup",
      viewDetails: "Lihat Detail",
      therapySupport: "Therapy Support",
      smartScreeningBtn: "Smart Screening",
      footerDisclaimer:
        "KIDNOVA adalah platform pendamping kandidat terapi adjuvan dan skrining awal. Bukan alat diagnosis DKD dan tidak menggantikan obat diabetes, terapi ginjal, atau pemeriksaan UACR & eGFR oleh dokter.",
    },
    landing: {
      eyebrow: "Pendamping Terapi Adjuvan & Kolorimetri Digital",
      heroTitle: "Pendampingan Terintegrasi untuk Responsive Oral Film & Skrining Awal Ginjal",
      heroDesc:
        "KIDNOVA menghubungkan pencatatan protokol penggunaan Responsive Oral Film berbasis Green-Synthesis Gold Nanoparticles (AuNPs) dari Moringa oleifera dan Curcuma longa dengan analisis citra kolorimetri OpenCV dan asesmen faktor risiko DKD awal.",
      startDemo: "Coba Akun Demo Sekarang",
      signInCta: "Masuk ke Akun",
      createAccountCta: "Buat Akun Baru",
      pillarsTitle: "Ekosistem Pendampingan Terpadu",
      pillar1Title: "Protokol Terstruktur",
      pillar1Desc:
        "Pantau jadwal penggunaan oral film sesuai protokol, catat keluhan harian terenkripsi, dan lihat kepatuhan dalam kalender.",
      pillar2Title: "Kolorimetri OpenCV",
      pillar2Desc:
        "Pemeriksaan otomatis ketajaman, pencahayaan, dan deteksi ROI oral film untuk membaca RGB, HSV, serta CIELAB secara konsisten.",
      pillar3Title: "Skrining Faktor Risiko",
      pillar3Desc:
        "Kuesioner faktor risiko non-diagnostik dilengkapi panduan pemeriksaan UACR & eGFR di fasilitas kesehatan.",
    },
    auth: {
      loginTitle: "Masuk ke KIDNOVA",
      loginSubtitle: "Akses jadwal oral film, analisis warna, dan catatan kesehatan Anda.",
      registerTitle: "Buat Akun KIDNOVA",
      registerSubtitle: "Data sensitif Anda dienkripsi dan dipisahkan sesuai domain analitik.",
      emailLabel: "Alamat Email",
      passwordLabel: "Kata Sandi",
      fullNameLabel: "Nama Lengkap",
      consentLabel:
        "Saya menyetujui penyimpanan data kesehatan dan riwayat pendampingan untuk keperluan pemantauan pribadi sesuai kebijakan privasi platform.",
      noAccount: "Belum punya akun?",
      haveAccount: "Sudah punya akun?",
      demoHint: "Ingin melihat data simulasi lengkap terlebih dahulu?",
    },
  },
  en: {
    brandName: "KIDNOVA",
    tagline: "Responsive Oral Film, Protect Your Kidney",
    nav: {
      dashboard: "Dashboard",
      myOralFilm: "My Oral Film",
      smartScreening: "Smart Screening",
      myProgress: "My Progress",
      kidneyEducation: "Kidney Education",
      profile: "Profile & Settings",
    },
    common: {
      simulationBadge: "Simulation Data / Prototype",
      nonDiagnosticBadge: "Research Companion — Non-Diagnostic",
      loading: "Loading digital healthcare data...",
      demoLogin: "Enter Demo Account",
      login: "Sign In",
      register: "Create Account",
      logout: "Sign Out",
      save: "Save Changes",
      savedSuccess: "Changes saved successfully.",
      retry: "Retry",
      close: "Close",
      viewDetails: "View Details",
      therapySupport: "Therapy Support",
      smartScreeningBtn: "Smart Screening",
      footerDisclaimer:
        "KIDNOVA is an adjuvant therapy candidate companion and early screening platform. It is NOT a DKD diagnostic tool and does not replace prescribed diabetes medications, kidney therapies, or clinical UACR & eGFR testing.",
    },
    landing: {
      eyebrow: "Adjuvant Therapy Companion & Digital Colorimetry",
      heroTitle: "Integrated Companion Platform for Responsive Oral Film & Early Kidney Screening",
      heroDesc:
        "KIDNOVA connects protocol-guided Responsive Oral Film logging based on Green-Synthesis Gold Nanoparticles (AuNPs) from Moringa oleifera and Curcuma longa with OpenCV colorimetric analysis and baseline DKD risk factor assessment.",
      startDemo: "Try Demo Account Now",
      signInCta: "Sign In",
      createAccountCta: "Create Account",
      pillarsTitle: "Unified Digital Companion Ecosystem",
      pillar1Title: "Protocol-Guided Support",
      pillar1Desc:
        "Track oral film schedules locked to product protocol, record encrypted daily comfort notes, and review adherence calendars.",
      pillar2Title: "OpenCV Colorimetry",
      pillar2Desc:
        "Automated pre-analysis checks for sharpness, exposure, and film ROI alignment before computing RGB, HSV, and CIELAB metrics.",
      pillar3Title: "Risk Factor Guidance",
      pillar3Desc:
        "Non-diagnostic baseline risk questionnaire paired with UACR and eGFR laboratory follow-up recommendations.",
    },
    auth: {
      loginTitle: "Sign In to KIDNOVA",
      loginSubtitle: "Access your oral film schedule, colorimetric readouts, and health logs.",
      registerTitle: "Create KIDNOVA Account",
      registerSubtitle: "Sensitive health notes are encrypted at rest and domain-isolated.",
      emailLabel: "Email Address",
      passwordLabel: "Password",
      fullNameLabel: "Full Name",
      consentLabel:
        "I consent to storing my health profile and companion monitoring records for personal tracking under the platform privacy controls.",
      noAccount: "New to KIDNOVA?",
      haveAccount: "Already have an account?",
      demoHint: "Want to explore populated simulation data first?",
    },
  },
} as const;

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (typeof TRANSLATIONS)["id"] | (typeof TRANSLATIONS)["en"];
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function subscribeLang(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(LANG_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(LANG_EVENT, callback);
  };
}

function getLangSnapshot(): Language {
  try {
    const saved = window.localStorage.getItem(STORAGE_LANG_KEY);
    return saved === "en" ? "en" : "id";
  } catch {
    return "id";
  }
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const lang = useSyncExternalStore<Language>(subscribeLang, getLangSnapshot, () => "id");

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = (next: Language) => {
    try {
      window.localStorage.setItem(STORAGE_LANG_KEY, next);
      window.dispatchEvent(new Event(LANG_EVENT));
    } catch {
      // Ignore storage errors
    }
  };

  const value = useMemo(
    () => ({
      lang,
      setLang,
      t: TRANSLATIONS[lang],
    }),
    [lang]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return ctx;
}
