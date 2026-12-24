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
    const fadeTimer = window.setTimeout(() => setFading(true), 1700);
    const hideTimer = window.setTimeout(() => setVisible(false), 2150);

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
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gradient-to-br from-[#051F20] via-[#0B3B3C] to-[#062728] px-6 text-center transition-opacity duration-400 ${
        fading ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {/* Ambient emerald & gold aura behind floating kidney */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-80 w-80 rounded-full bg-[#047857]/30 blur-3xl"
      />

      {/* Transparent 3D Kidney Floating Showcase (No white box) */}
      <div className="relative flex h-60 w-60 items-center justify-center sm:h-68 sm:w-68">
        {/* Outer 3D Gold Nanoparticle Orbit */}
        <div
          aria-hidden="true"
          className="animate-orbit-spin pointer-events-none absolute inset-2 rounded-full border-2 border-dashed border-[#D4AF37]/70"
        >
          <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-[#FDE68A] shadow-[0_0_14px_#D4AF37]" />
          <span className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[#34D399] shadow-[0_0_10px_#34D399]" />
        </div>

        {/* Pure Transparent 3D Kidney with 3D perspective float & drop shadow */}
        <div className="animate-kidney-3d relative z-10 flex items-center justify-center">
          <Image
            src="/images/kidney-3d-transparent.webp"
            alt={
              lang === "id"
                ? "Animasi 3D Anatomi Ginjal KIDNOVA"
                : "KIDNOVA 3D Kidney Anatomy Animation"
            }
            width={417}
            height={613}
            priority
            className="h-44 w-auto object-contain drop-shadow-[0_22px_28px_rgba(0,0,0,0.55)] sm:h-52"
          />
        </div>

        {/* Soft breathing shadow under floating kidney */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1 h-3.5 w-24 rounded-full bg-black/45 blur-md"
        />
      </div>

      {/* Brand Wordmark & Progress */}
      <div className="relative mt-4 max-w-xs space-y-2">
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
        className="mt-7 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white/90 transition-colors hover:bg-white/20"
      >
        {lang === "id" ? "Lewati" : "Skip"}
      </button>
    </div>
  );
}
