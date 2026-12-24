"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useLanguage } from "@/lib/i18n";

const SPLASH_STORAGE_KEY = "kidnova_splash_seen";

export function SplashScreen() {
  const { lang } = useLanguage();
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SPLASH_STORAGE_KEY)) {
        return;
      }
      sessionStorage.setItem(SPLASH_STORAGE_KEY, "1");
    } catch {
      return;
    }

    const showTimer = window.setTimeout(() => setVisible(true), 0);
    const fadeTimer = window.setTimeout(() => setFading(true), 1500);
    const hideTimer = window.setTimeout(() => setVisible(false), 1950);

    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    setFading(true);
    window.setTimeout(() => setVisible(false), 260);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={lang === "id" ? "Memuat KIDNOVA" : "Loading KIDNOVA"}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gradient-to-br from-[#062425] via-[#0B3B3C] to-[#072B2C] px-6 text-center transition-opacity duration-400 ${
        fading ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {/* Subtle ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-80 w-80 rounded-full bg-[#047857]/25 blur-3xl"
      />

      {/* 3D Kidney Showcase + Gold AuNPs Orbital Ring */}
      <div className="relative flex h-52 w-52 items-center justify-center sm:h-60 sm:w-60">
        {/* Tilted 3D Gold Nanoparticle Orbit */}
        <div
          aria-hidden="true"
          className="animate-orbit-spin pointer-events-none absolute inset-0 rounded-full border-2 border-dashed border-[#D4AF37]/65"
        >
          <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-[#FDE68A] shadow-[0_0_12px_#D4AF37]" />
        </div>

        {/* 3D Floating Kidney Frame */}
        <div className="animate-kidney-3d relative flex h-40 w-40 items-center justify-center overflow-hidden rounded-3xl border border-[#34D399]/35 bg-[#EAF0F3] shadow-[0_24px_60px_rgba(0,0,0,0.45)] sm:h-44 sm:w-44">
          <Image
            src="/images/kidney-anatomy-red-3d.webp"
            alt={
              lang === "id"
                ? "Animasi 3D Anatomi Ginjal KIDNOVA"
                : "KIDNOVA 3D Kidney Anatomy Animation"
            }
            width={360}
            height={360}
            priority
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      {/* Brand Wordmark & Progress */}
      <div className="relative mt-5 max-w-xs space-y-2">
        <p className="text-3xl font-bold tracking-tight text-white sm:text-4xl">KIDNOVA</p>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6EE7B7]">
          Responsive Oral Film, Protect Your Kidney
        </p>

        <div className="mx-auto mt-4 h-1.5 w-48 overflow-hidden rounded-full bg-white/15">
          <div className="animate-splash-progress h-full w-full rounded-full bg-gradient-to-r from-[#34D399] to-[#D4AF37]" />
        </div>
      </div>

      <button
        type="button"
        onClick={dismiss}
        className="mt-8 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white/90 transition-colors hover:bg-white/20"
      >
        {lang === "id" ? "Lewati" : "Skip"}
      </button>
    </div>
  );
}
