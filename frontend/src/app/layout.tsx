import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/lib/i18n";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "KIDNOVA | Responsive Oral Film, Protect Your Kidney",
    template: "%s | KIDNOVA",
  },
  description:
    "Platform kesehatan digital terintegrasi untuk pendampingan penggunaan Responsive Oral Film berbasis Green-Synthesis Gold Nanoparticles (Moringa oleifera & Curcuma longa), analisis kolorimetri OpenCV, dan skrining faktor risiko awal Diabetic Kidney Disease.",
  keywords: [
    "KIDNOVA",
    "Diabetic Kidney Disease",
    "Responsive Oral Film",
    "Gold Nanoparticles",
    "Moringa oleifera",
    "Curcuma longa",
    "Colorimetric Screening",
    "Digital Healthcare",
  ],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0B3B3C",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-[var(--bg-page)] text-[var(--ink-primary)] antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#0B3B3C] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Lewati ke konten utama
        </a>
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
