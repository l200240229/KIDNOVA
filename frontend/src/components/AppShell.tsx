"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BookOpen,
  Camera,
  LayoutDashboard,
  LogOut,
  Menu,
  Pill,
  UserCheck,
  X,
} from "lucide-react";
import { apiClient, getAuthToken, setAuthToken } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import type { UserSummary } from "@/lib/types";
import { LanguageSwitcher, NonDiagnosticBanner, SimulationBadge } from "./Badges";
import { BrandLogoMark } from "./MedicalIllustrations";

interface AppShellProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  requireAuth?: boolean;
  showSimulationBadge?: boolean;
}

export function AppShell({
  children,
  title,
  subtitle,
  requireAuth = true,
  showSimulationBadge = false,
}: AppShellProps) {
  const { lang, t } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState<UserSummary | null>(null);
  const [authChecked, setAuthChecked] = useState(!requireAuth);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const token = getAuthToken();

    if (!token) {
      if (requireAuth) {
        router.replace("/login");
      }
      return;
    }

    apiClient
      .me()
      .then((u) => {
        if (!active) return;
        setUser(u);
        setAuthChecked(true);
      })
      .catch(() => {
        if (!active) return;
        setAuthToken(null);
        if (requireAuth) {
          router.replace("/login");
        } else {
          setAuthChecked(true);
        }
      });

    return () => {
      active = false;
    };
  }, [requireAuth, router]);

  const navItems = [
    { href: "/dashboard", label: t.nav.dashboard, shortLabel: "Dashboard", icon: LayoutDashboard },
    { href: "/my-oral-film", label: t.nav.myOralFilm, shortLabel: "Oral Film", icon: Pill },
    { href: "/smart-screening", label: t.nav.smartScreening, shortLabel: "Screening", icon: Camera },
    { href: "/my-progress", label: t.nav.myProgress, shortLabel: "Progress", icon: Activity },
    { href: "/kidney-education", label: t.nav.kidneyEducation, shortLabel: "Education", icon: BookOpen },
    { href: "/profile", label: t.nav.profile, shortLabel: "Profile", icon: UserCheck },
  ];

  const handleLogout = async () => {
    await apiClient.logout();
    router.push("/login");
  };

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F9F9] px-4">
        <div className="rounded-2xl border border-[#D4E4E3] bg-white px-6 py-5 text-center shadow-xs">
          <BrandLogoMark className="mx-auto h-10 w-10" />
          <p className="mt-3 text-sm font-medium text-[#355455]">{t.common.loading}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F9F9] pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-8">
      <div className="mx-auto flex max-w-7xl flex-col md:flex-row">
        {/* Desktop Sidebar */}
        <aside className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:overflow-y-auto md:border-r md:border-[#D4E4E3] md:bg-white md:px-4 md:py-6 lg:w-72">
          <Link href={user ? "/dashboard" : "/"} className="flex items-center gap-3 px-2">
            <BrandLogoMark className="h-10 w-10 shrink-0" />
            <div>
              <p className="text-base font-bold tracking-tight text-[#0B3B3C]">{t.brandName}</p>
              <p className="text-[11px] font-medium text-[#355455]">{t.tagline}</p>
            </div>
          </Link>

          <nav aria-label={lang === "id" ? "Navigasi Utama" : "Primary Navigation"} className="mt-8 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`btn-press flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-200 ${
                    isActive
                      ? "bg-[#0B3B3C] text-white shadow-xs"
                      : "text-[#0C2627] hover:translate-x-0.5 hover:bg-[#EAF3F2]"
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 shrink-0 ${isActive ? "text-[#FDE68A]" : "text-[#047857]"}`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto space-y-3 pt-6">
            <div className="rounded-xl border border-[#D4E4E3] bg-[#F5F9F9] p-3">
              <p className="text-xs font-semibold text-[#0B3B3C]">
                {user ? user.full_name : lang === "id" ? "Mode Edukasi Publik" : "Public Education Mode"}
              </p>
              <p className="mt-0.5 truncate text-xs text-[#355455]">
                {user ? user.email : t.common.nonDiagnosticBadge}
              </p>
              {user && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-3 flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-[#C6DCDC] bg-white px-3 text-xs font-semibold text-[#0C2627] transition-colors hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>{t.common.logout}</span>
                </button>
              )}
            </div>
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Bar */}
          <header className="sticky top-0 z-30 border-b border-[#D4E4E3] bg-white/95 px-3.5 py-2.5 backdrop-blur-sm sm:px-6 sm:py-3">
            <div className="flex items-center justify-between gap-2 sm:gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label={lang === "id" ? "Buka menu navigasi" : "Open navigation menu"}
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-[#C6DCDC] bg-white text-[#0B3B3C] md:hidden"
                >
                  <Menu className="h-5 w-5" aria-hidden="true" />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="truncate text-base font-bold text-[#0B3B3C] sm:text-xl">{title}</h1>
                    {(showSimulationBadge || user?.is_demo) && (
                      <span className="hidden sm:inline-flex">
                        <SimulationBadge />
                      </span>
                    )}
                  </div>
                  {subtitle && (
                    <p className="hidden truncate text-sm text-[#355455] sm:block">{subtitle}</p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                <LanguageSwitcher compact />
                <Link
                  href="/profile"
                  aria-label={t.nav.profile}
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-[#C6DCDC] bg-[#F5F9F9] text-[#0B3B3C] md:hidden"
                >
                  <UserCheck className="h-5 w-5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {(subtitle || showSimulationBadge || user?.is_demo) && (
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5 border-t border-[#EAF3F2] pt-2 sm:hidden">
                {subtitle && (
                  <p className="text-xs leading-snug text-[#355455]">{subtitle}</p>
                )}
                {(showSimulationBadge || user?.is_demo) && <SimulationBadge />}
              </div>
            )}
          </header>

          <main key={pathname} id="main-content" className="animate-enter flex-1 space-y-6 p-4 sm:p-6">
            {children}
          </main>

          <footer className="px-4 pb-6 pt-2 sm:px-6">
            <NonDiagnosticBanner />
          </footer>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden" role="dialog" aria-modal="true">
          <div
            className="animate-panel fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="animate-drawer relative z-10 flex w-72 max-w-[85vw] flex-col bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BrandLogoMark className="h-9 w-9" />
                <span className="font-bold text-[#0B3B3C]">{t.brandName}</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label={t.common.close}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#C6DCDC]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <nav className="mt-6 space-y-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                      isActive ? "bg-[#0B3B3C] text-white" : "text-[#0C2627] hover:bg-[#EAF3F2]"
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            {user && (
              <button
                type="button"
                onClick={handleLogout}
                className="mt-auto flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#C6DCDC] text-sm font-semibold text-[#B91C1C]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{t.common.logout}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mobile Sticky Bottom Navigation (Primary 5 routes; Profile is always 1-tap in top bar & drawer) */}
      <nav
        aria-label={lang === "id" ? "Navigasi Cepat Bawah" : "Bottom Quick Navigation"}
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-[#D4E4E3] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden"
      >
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`btn-press relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold ${
                  isActive ? "text-[#0B3B3C]" : "text-[#4B696A]"
                }`}
              >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-0.5 w-8 rounded-full bg-[#047857]"
                />
              )}
              <Icon
                className={`h-5 w-5 ${isActive ? "text-[#047857]" : "text-[#4B696A]"}`}
                aria-hidden="true"
              />
              <span className="truncate max-w-full">{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
