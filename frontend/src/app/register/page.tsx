"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, Mail, User } from "lucide-react";
import { apiClient, setAuthToken } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { LanguageSwitcher, NonDiagnosticBanner } from "@/components/Badges";
import { GoogleAuthButton } from "@/components/GoogleAuthButton";
import { BrandLogoMark } from "@/components/MedicalIllustrations";

export default function RegisterPage() {
  const { lang, t } = useLanguage();
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError(
        lang === "id"
          ? "Kata sandi minimal 8 karakter."
          : "Password must be at least 8 characters."
      );
      return;
    }
    setLoading(true);
    try {
      const auth = await apiClient.register({
        email,
        password,
        full_name: fullName,
        preferred_language: lang,
        health_data_consent: consent,
      });
      setAuthToken(auth.access_token);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleRegister = async () => {
    setError(null);
    setLoading(true);
    try {
      const auth = await apiClient.loginWithGoogle();
      setAuthToken(auth.access_token);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google Sign-In failed");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F9F9] px-4 py-8">
      <div className="mx-auto max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandLogoMark className="h-9 w-9" />
            <div>
              <p className="text-sm font-bold text-[#0B3B3C]">{t.brandName}</p>
              <p className="text-[11px] text-[#355455]">{t.tagline}</p>
            </div>
          </Link>
          <LanguageSwitcher compact />
        </div>

        <main id="main-content" className="rounded-3xl border border-[#D4E4E3] bg-white p-6 shadow-xs sm:p-8">
          <h1 className="text-2xl font-bold text-[#0B3B3C]">{t.auth.registerTitle}</h1>
          <p className="mt-1.5 text-sm text-[#355455]">{t.auth.registerSubtitle}</p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
            >
              {error}
            </div>
          )}

          <div className="mt-5">
            <GoogleAuthButton onClick={handleGoogleRegister} disabled={loading} mode="register" />
            <div className="my-4 flex items-center gap-3 text-xs text-[#64748B]">
              <span className="h-px flex-1 bg-[#E2ECEB]" />
              <span>{lang === "id" ? "atau daftar dengan email" : "or sign up with email"}</span>
              <span className="h-px flex-1 bg-[#E2ECEB]" />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reg-name" className="block text-sm font-semibold text-[#0C2627]">
                {t.auth.fullNameLabel}
              </label>
              <div className="relative mt-1.5">
                <User
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B696A]"
                  aria-hidden="true"
                />
                <input
                  id="reg-name"
                  type="text"
                  required
                  minLength={2}
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Siti Rahayu"
                  className="min-h-[46px] w-full rounded-xl border border-[#C6DCDC] bg-white pl-10 pr-3 text-sm text-[#0C2627]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-sm font-semibold text-[#0C2627]">
                {t.auth.emailLabel}
              </label>
              <div className="relative mt-1.5">
                <Mail
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B696A]"
                  aria-hidden="true"
                />
                <input
                  id="reg-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="min-h-[46px] w-full rounded-xl border border-[#C6DCDC] bg-white pl-10 pr-3 text-sm text-[#0C2627]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-sm font-semibold text-[#0C2627]">
                {t.auth.passwordLabel}
              </label>
              <div className="relative mt-1.5">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B696A]"
                  aria-hidden="true"
                />
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="min-h-[46px] w-full rounded-xl border border-[#C6DCDC] bg-white pl-10 pr-3 text-sm text-[#0C2627]"
                />
              </div>
            </div>

            <label className="flex items-start gap-3 rounded-xl border border-[#D4E4E3] bg-[#F5F9F9] p-3 text-xs leading-relaxed text-[#0C2627]">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#047857]"
              />
              <span>{t.auth.consentLabel}</span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 text-sm font-bold text-white transition-colors hover:bg-[#065F46] disabled:opacity-60"
            >
              <span>{loading ? t.common.loading : t.common.register}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-[#355455]">
            {t.auth.haveAccount}{" "}
            <Link href="/login" className="font-bold text-[#0B3B3C] hover:underline">
              {t.common.login}
            </Link>
          </p>
        </main>

        <NonDiagnosticBanner />
      </div>
    </div>
  );
}
