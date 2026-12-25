"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, FlaskConical, Lock, Mail } from "lucide-react";
import { apiClient, setAuthToken } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { LanguageSwitcher, NonDiagnosticBanner } from "@/components/Badges";
import { GoogleAuthButton } from "@/components/GoogleAuthButton";
import { BrandLogoMark } from "@/components/MedicalIllustrations";

export default function LoginPage() {
  const { lang, t } = useLanguage();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const auth = await apiClient.login({ email, password });
      setAuthToken(auth.access_token);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const auth = await apiClient.demoLogin();
      setAuthToken(auth.access_token);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo login failed");
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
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
          <h1 className="text-2xl font-bold text-[#0B3B3C]">{t.auth.loginTitle}</h1>
          <p className="mt-1.5 text-sm text-[#355455]">{t.auth.loginSubtitle}</p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
            >
              {error}
            </div>
          )}

          <div className="mt-5">
            <GoogleAuthButton onClick={handleGoogleLogin} disabled={loading} mode="login" />
            <div className="my-4 flex items-center gap-3 text-xs text-[#64748B]">
              <span className="h-px flex-1 bg-[#E2ECEB]" />
              <span>{lang === "id" ? "atau dengan email" : "or with email"}</span>
              <span className="h-px flex-1 bg-[#E2ECEB]" />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-semibold text-[#0C2627]">
                {t.auth.emailLabel}
              </label>
              <div className="relative mt-1.5">
                <Mail
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B696A]"
                  aria-hidden="true"
                />
                <input
                  id="login-email"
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
              <label htmlFor="login-password" className="block text-sm font-semibold text-[#0C2627]">
                {t.auth.passwordLabel}
              </label>
              <div className="relative mt-1.5">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B696A]"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="********"
                  className="min-h-[46px] w-full rounded-xl border border-[#C6DCDC] bg-white pl-10 pr-3 text-sm text-[#0C2627]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B3B3C] px-4 text-sm font-bold text-white transition-colors hover:bg-[#082D2E] disabled:opacity-60"
            >
              <span>{loading ? t.common.loading : t.common.login}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <div className="mt-6 rounded-2xl border border-[#D4AF37] bg-[#FEF9E7] p-4">
            <p className="text-xs font-semibold text-[#5C3F00]">{t.auth.demoHint}</p>
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={loading}
              className="mt-2.5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 text-sm font-bold text-white transition-colors hover:bg-[#065F46] disabled:opacity-60"
            >
              <FlaskConical className="h-4 w-4" aria-hidden="true" />
              <span>{t.common.demoLogin}</span>
            </button>
          </div>

          <p className="mt-5 text-center text-sm text-[#355455]">
            {t.auth.noAccount}{" "}
            <Link href="/register" className="font-bold text-[#047857] hover:underline">
              {t.common.register}
            </Link>
          </p>
          <p className="mt-2 text-center text-xs text-[#4B696A]">
            <Link href="/kidney-education" className="hover:underline">
              {lang === "id" ? "Baca Edukasi Ginjal Tanpa Login" : "Read Kidney Education Without Login"}
            </Link>
          </p>
        </main>

        <NonDiagnosticBanner />
      </div>
    </div>
  );
}
