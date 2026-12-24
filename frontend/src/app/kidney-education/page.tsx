"use client";

import React, { useEffect, useMemo, useState } from "react";
import { BookOpen, ChevronDown, FlaskConical, HelpCircle, Search } from "lucide-react";
import { apiClient } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import type { EducationArticle, EducationPayload } from "@/lib/types";
import { AppShell } from "@/components/AppShell";
import { NonDiagnosticBanner } from "@/components/Badges";
import {
  GreenSynthesisDiagram,
  KidneyAnatomyInteractive,
} from "@/components/MedicalIllustrations";

export default function KidneyEducationPage() {
  const { lang, t } = useLanguage();
  const [data, setData] = useState<EducationPayload | null>(null);
  const [category, setCategory] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [openFaqId, setOpenFaqId] = useState<string | null>("faq-1");

  useEffect(() => {
    let active = true;
    apiClient
      .getEducation()
      .then((res) => {
        if (!active) return;
        setData(res);
        if (typeof window !== "undefined") {
          const params = new URLSearchParams(window.location.search);
          const slug = params.get("article");
          if (slug) setActiveSlug(slug);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const categories = [
    { key: "all", label_id: "Semua Topik", label_en: "All Topics" },
    { key: "clinical_basics", label_id: "Dasar DKD", label_en: "DKD Basics" },
    { key: "screening_labs", label_id: "UACR & eGFR", label_en: "UACR & eGFR" },
    { key: "daily_care", label_id: "Pola Hidup", label_en: "Daily Care" },
    { key: "product_science", label_id: "Product Science", label_en: "Product Science" },
  ];

  const filteredArticles = useMemo(() => {
    if (!data) return [];
    return data.articles.filter((a) => {
      if (category !== "all" && a.category !== category) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        a.title_id.toLowerCase().includes(q) ||
        a.title_en.toLowerCase().includes(q) ||
        a.summary_id.toLowerCase().includes(q) ||
        a.summary_en.toLowerCase().includes(q)
      );
    });
  }, [data, category, search]);

  const activeArticle: EducationArticle | null = useMemo(() => {
    if (!data) return null;
    if (activeSlug) {
      const found = data.articles.find((a) => a.slug === activeSlug);
      if (found) return found;
    }
    return filteredArticles[0] || null;
  }, [data, activeSlug, filteredArticles]);

  return (
    <AppShell
      title={t.nav.kidneyEducation}
      subtitle={
        lang === "id"
          ? "Pusat edukasi kesehatan ginjal, UACR/eGFR, dan Product Science AuNPs"
          : "Interactive kidney literacy hub, UACR/eGFR guide, and AuNPs Product Science"
      }
      requireAuth={false}
    >
      {/* Interactive Kidney Anatomy & Product Science Infographics */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-stretch">
        <section className="flex flex-col gap-3 lg:col-span-7">
          <h2 className="text-lg font-bold text-[#0B3B3C]">
            {lang === "id" ? "Anatomi Ginjal & Mekanisme DKD" : "Kidney Anatomy & DKD Mechanism"}
          </h2>
          <div className="flex-1">
            <KidneyAnatomyInteractive lang={lang} compact />
          </div>
        </section>

        <section className="flex flex-col gap-3 lg:col-span-5">
          <h2 className="text-lg font-bold text-[#0B3B3C]">
            {lang === "id"
              ? "Product Science: Green-Synthesis AuNPs"
              : "Product Science: Green-Synthesis AuNPs"}
          </h2>
          <div className="flex flex-1 flex-col justify-between gap-4 rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs">
            <div className="space-y-3">
              <div className="flex items-start gap-2.5">
                <FlaskConical className="mt-0.5 h-5 w-5 shrink-0 text-[#704E00]" aria-hidden="true" />
                <p className="text-xs leading-relaxed text-[#355455]">
                  {lang === "id"
                    ? "Ekstrak daun Moringa oleifera dan rimpang Curcuma longa digunakan dalam green synthesis Gold Nanoparticles (AuNPs) untuk membentuk Responsive Oral Film dengan potensi antioksidan, antiglikasi, dan pembacaan kolorimetri digital."
                    : "Moringa oleifera leaf and Curcuma longa rhizome extracts mediate green synthesis of Gold Nanoparticles (AuNPs) inside the Responsive Oral Film for antioxidant, antiglycation, and colorimetric readout functions."}
                </p>
              </div>
              <GreenSynthesisDiagram lang={lang} />
            </div>

            <div className="grid grid-cols-2 gap-2.5 border-t border-[#E2ECEB] pt-3 text-xs">
              <div className="rounded-xl bg-[#F5F9F9] px-3 py-2">
                <p className="font-bold text-[#0B3B3C]">
                  {lang === "id" ? "Antioksidan" : "Antioxidant"}
                </p>
                <p className="text-[11px] text-[#4B696A]">
                  {lang === "id" ? "Peredam stres oksidatif (ROS)" : "ROS-scavenging support"}
                </p>
              </div>
              <div className="rounded-xl bg-[#FEF9E7] px-3 py-2">
                <p className="font-bold text-[#704E00]">
                  {lang === "id" ? "Antiglikasi & SPR" : "Antiglycation & SPR"}
                </p>
                <p className="text-[11px] text-[#5C3F00]">
                  {lang === "id" ? "Inhibisi AGEs & respons warna" : "AGEs inhibition & optical shift"}
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Search & Category Tabs */}
      <section className="rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Kategori Edukasi">
            {categories.map((cat) => {
              const selected = category === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setCategory(cat.key)}
                  className={`min-h-[42px] rounded-xl border px-3.5 text-xs font-bold transition-colors ${
                    selected
                      ? "border-[#0B3B3C] bg-[#0B3B3C] text-white"
                      : "border-[#C6DCDC] bg-[#F5F9F9] text-[#0C2627] hover:bg-[#EAF3F2]"
                  }`}
                >
                  {lang === "id" ? cat.label_id : cat.label_en}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B696A]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label={lang === "id" ? "Cari artikel edukasi" : "Search articles"}
              placeholder={lang === "id" ? "Cari topik (misal UACR, AuNPs)..." : "Search topics..."}
              className="min-h-[42px] w-full rounded-xl border border-[#C6DCDC] bg-white pl-9 pr-3 text-sm"
            />
          </div>
        </div>

        {/* Articles Grid + Reader */}
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <div className="space-y-2.5">
            {filteredArticles.map((art) => {
              const isSelected = activeArticle?.slug === art.slug;
              return (
                <button
                  key={art.slug}
                  type="button"
                  onClick={() => setActiveSlug(art.slug)}
                  className={`btn-press w-full rounded-xl border p-4 text-left transition-all duration-200 ${
                    isSelected
                      ? "border-[#047857] bg-[#ECFDF5]/80 shadow-xs"
                      : "border-[#E2ECEB] bg-[#F5F9F9] hover:-translate-y-0.5 hover:border-[#0B3B3C]/40"
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#047857]">
                    <span>{art.category === "product_science" ? "Product Science" : "Kidney Care"}</span>
                    <span>
                      {art.read_minutes} {lang === "id" ? "mnt" : "min"}
                    </span>
                  </div>
                  <h3 className="mt-1 text-sm font-bold text-[#0B3B3C]">
                    {lang === "id" ? art.title_id : art.title_en}
                  </h3>
                  <p className="mt-1 text-xs text-[#355455]">
                    {lang === "id" ? art.summary_id : art.summary_en}
                  </p>
                </button>
              );
            })}
          </div>

          {activeArticle && (
            <article
              key={activeArticle.slug}
              className="animate-panel rounded-2xl border border-[#D4E4E3] bg-[#F5F9F9] p-5 sm:p-6 lg:sticky lg:top-20"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-[#047857]">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>
                  {activeArticle.category === "product_science" ? "Product Science" : "Kidney Literacy"}
                </span>
              </div>
              <h3 className="mt-2 text-xl font-bold text-[#0B3B3C]">
                {lang === "id" ? activeArticle.title_id : activeArticle.title_en}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#0C2627]">
                {lang === "id" ? activeArticle.body_id : activeArticle.body_en}
              </p>

              <h4 className="mt-4 text-xs font-bold uppercase tracking-wider text-[#355455]">
                {lang === "id" ? "Poin Penting" : "Key Takeaways"}
              </h4>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[#355455]">
                {(lang === "id" ? activeArticle.key_points_id : activeArticle.key_points_en).map(
                  (pt) => (
                    <li key={pt}>{pt}</li>
                  )
                )}
              </ul>
            </article>
          )}
        </div>
      </section>

      {/* Interactive FAQ Accordion */}
      {data && (
        <section className="rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-[#047857]" aria-hidden="true" />
            <h2 className="text-lg font-bold text-[#0B3B3C]">
              {lang === "id" ? "Pertanyaan yang Sering Diajukan (FAQ)" : "Frequently Asked Questions"}
            </h2>
          </div>

          <div className="space-y-2.5">
            {data.faqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div key={faq.id} className="rounded-xl border border-[#E2ECEB] bg-[#F5F9F9]">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-bold text-[#0B3B3C]"
                  >
                    <span>{lang === "id" ? faq.question_id : faq.question_en}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="animate-panel border-t border-[#E2ECEB] px-4 py-3 text-sm leading-relaxed text-[#355455]">
                      {lang === "id" ? faq.answer_id : faq.answer_en}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {data && (
        <NonDiagnosticBanner
          message={lang === "id" ? data.medical_disclaimer_id : data.medical_disclaimer_en}
        />
      )}
    </AppShell>
  );
}
