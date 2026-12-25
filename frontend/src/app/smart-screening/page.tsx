"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  FlaskConical,
  RefreshCw,
  SwitchCamera,
  Upload,
  XCircle,
} from "lucide-react";
import { apiClient } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import type { ColorimetricResult, ScreeningOverview } from "@/lib/types";
import { AppShell } from "@/components/AppShell";
import { NonDiagnosticBanner, SimulationBadge } from "@/components/Badges";

export default function SmartScreeningPage() {
  const { lang, t } = useLanguage();
  const [overview, setOverview] = useState<ScreeningOverview | null>(null);
  const [result, setResult] = useState<ColorimetricResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Camera state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const trackerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const resultsRef = useRef<HTMLElement | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [captureRejectedMsg, setCaptureRejectedMsg] = useState<string | null>(null);
  const [oralTrack, setOralTrack] = useState<{
    detected: boolean;
    x: number;
    y: number;
    width: number;
    height: number;
  }>({
    detected: false,
    x: 0.27,
    y: 0.34,
    width: 0.46,
    height: 0.32,
  });

  const loadOverview = useCallback(async () => {
    try {
      const ov = await apiClient.getScreeningOverview();
      setOverview(ov);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load Smart Screening");
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiClient
      .getScreeningOverview()
      .then((ov) => {
        if (active) setOverview(ov);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load Smart Screening");
      });
    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setOralTrack({ detected: false, x: 0.27, y: 0.34, width: 0.46, height: 0.32 });
    setCaptureRejectedMsg(null);
  }, []);

  // Attach MediaStream once <video> is mounted when cameraActive flips to true
  useEffect(() => {
    if (!cameraActive || !streamRef.current || !videoRef.current) return;
    const video = videoRef.current;
    if (video.srcObject !== streamRef.current) {
      video.srcObject = streamRef.current;
    }
    video.play().catch(() => {
      // Autoplay with muted+playsInline may settle on loadedmetadata
    });
  }, [cameraActive]);

  // Real-time mouth & tongue auto-detector on live camera stream
  useEffect(() => {
    if (!cameraActive) {
      return;
    }

    const sampleW = 160;
    const sampleH = 120;
    const timer = window.setInterval(() => {
      const video = videoRef.current;
      if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

      let tCanvas = trackerCanvasRef.current;
      if (!tCanvas) {
        tCanvas = document.createElement("canvas");
        tCanvas.width = sampleW;
        tCanvas.height = sampleH;
        trackerCanvasRef.current = tCanvas;
      }
      const tCtx = tCanvas.getContext("2d", { willReadFrequently: true });
      if (!tCtx) return;

      tCtx.drawImage(video, 0, 0, sampleW, sampleH);
      const { data } = tCtx.getImageData(0, 0, sampleW, sampleH);

      // Scan central 72% x 72% region for dark oral cavity + warm tongue/oral film pixels
      const xMin = Math.floor(sampleW * 0.14);
      const xMax = Math.ceil(sampleW * 0.86);
      const yMin = Math.floor(sampleH * 0.14);
      const yMax = Math.ceil(sampleH * 0.86);

      const darkMask = new Uint8Array(sampleW * sampleH);
      let darkCount = 0;
      for (let py = yMin; py < yMax; py++) {
        for (let px = xMin; px < xMax; px++) {
          const idx = (py * sampleW + px) * 4;
          const luma = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
          if (luma < 68) {
            darkMask[py * sampleW + px] = 1;
            darkCount++;
          }
        }
      }

      if (darkCount < 35) {
        setOralTrack((prev) => ({
          detected: false,
          x: prev.x + (0.27 - prev.x) * 0.25,
          y: prev.y + (0.34 - prev.y) * 0.25,
          width: prev.width + (0.46 - prev.width) * 0.25,
          height: prev.height + (0.32 - prev.height) * 0.25,
        }));
        return;
      }

      let warmCount = 0;
      let sumX = 0;
      let sumY = 0;
      let minTx = sampleW;
      let maxTx = 0;
      let minTy = sampleH;
      let maxTy = 0;

      for (let py = yMin + 4; py < yMax - 4; py++) {
        for (let px = xMin + 4; px < xMax - 4; px++) {
          const idx = (py * sampleW + px) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const luma = 0.299 * r + 0.587 * g + 0.114 * b;
          // Warm mucosal/tongue/amber film hue inside/adjacent to dark oral cavity
          if (luma >= 42 && luma <= 215 && r >= 92 && r - g >= 16 && r - b >= 18) {
            // Check if a dark oral cavity pixel is nearby within 10px radius
            let nearDark = false;
            for (let dy = -10; dy <= 10 && !nearDark; dy += 5) {
              for (let dx = -10; dx <= 10; dx += 5) {
                const ny = py + dy;
                const nx = px + dx;
                if (ny >= 0 && ny < sampleH && nx >= 0 && nx < sampleW && darkMask[ny * sampleW + nx] === 1) {
                  nearDark = true;
                  break;
                }
              }
            }
            if (nearDark) {
              warmCount++;
              sumX += px;
              sumY += py;
              if (px < minTx) minTx = px;
              if (px > maxTx) maxTx = px;
              if (py < minTy) minTy = py;
              if (py > maxTy) maxTy = py;
            }
          }
        }
      }

      if (warmCount >= 45 && maxTx > minTx + 6 && maxTy > minTy + 6) {
        const padX = 0.08;
        const padY = 0.08;
        const rawW = Math.max(0.24, Math.min(0.56, (maxTx - minTx) / sampleW + padX * 2));
        const rawH = Math.max(0.22, Math.min(0.46, (maxTy - minTy) / sampleH + padY * 2));
        const cx = sumX / warmCount / sampleW;
        const cy = sumY / warmCount / sampleH;
        const targetX = Math.max(0.06, Math.min(0.94 - rawW, cx - rawW / 2));
        const targetY = Math.max(0.06, Math.min(0.94 - rawH, cy - rawH / 2));

        setCaptureRejectedMsg(null);
        setOralTrack((prev) => ({
          detected: true,
          x: prev.x + (targetX - prev.x) * 0.4,
          y: prev.y + (targetY - prev.y) * 0.4,
          width: prev.width + (rawW - prev.width) * 0.4,
          height: prev.height + (rawH - prev.height) * 0.4,
        }));
      } else {
        setOralTrack((prev) => ({
          detected: false,
          x: prev.x + (0.27 - prev.x) * 0.25,
          y: prev.y + (0.34 - prev.y) * 0.25,
          width: prev.width + (0.46 - prev.width) * 0.25,
          height: prev.height + (0.32 - prev.height) * 0.25,
        }));
      }
    }, 200);

    return () => window.clearInterval(timer);
  }, [cameraActive]);

  const startCamera = async (mode: "environment" | "user" = facingMode) => {
    setCameraError(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        lang === "id"
          ? "Browser atau perangkat ini tidak mendukung akses kamera langsung (atau belum memakai HTTPS). Gunakan fitur Unggah JPG/PNG."
          : "Live camera access is unavailable in this browser (or requires HTTPS). Please use JPG/PNG Upload."
      );
      return;
    }
    try {
      stopCamera();
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch {
        // Fallback for devices/webcams that reject resolution or facingMode constraints
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }
      streamRef.current = stream;
      setCameraActive(true);
    } catch (err) {
      const msg =
        err instanceof DOMException && err.name === "NotAllowedError"
          ? lang === "id"
            ? "Izin kamera ditolak oleh browser. Aktifkan izin kamera pada ikon gembok di address bar, atau unggah foto JPG/PNG."
            : "Camera permission was denied. Allow camera access in your browser settings, or upload a JPG/PNG image."
          : lang === "id"
          ? "Kamera tidak ditemukan atau sedang dipakai aplikasi lain. Anda tetap dapat mengunggah foto JPG/PNG."
          : "Camera unavailable or in use by another app. You can still upload a JPG/PNG image.";
      setCameraError(msg);
    }
  };

  const captureFromCamera = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    if (video.videoWidth === 0 || video.videoHeight === 0) {
      setCameraError(
        lang === "id"
          ? "Pratinjau kamera belum siap. Tunggu 1 detik hingga gambar kamera tampil lalu coba lagi."
          : "Camera feed is still initializing. Wait a second until video appears and try again."
      );
      return;
    }

    // Strict pre-capture gate: reject random non-mouth/non-tongue scenes immediately
    if (!oralTrack.detected) {
      setCaptureRejectedMsg(
        lang === "id"
          ? "Foto ditolak: Mulut terbuka dan lidah tidak terdeteksi di kamera. Buka mulut dan arahkan lidah ke kamera hingga kotak berubah hijau sebelum mengambil foto."
          : "Capture rejected: Open mouth and tongue not detected. Open your mouth and point your tongue at the camera until the lock turns green."
      );
      return;
    }

    setCaptureRejectedMsg(null);
    const canvas = canvasRef.current;
    const vw = video.videoWidth;
    const vh = video.videoHeight;

    // Auto-frame / zoom-crop around the detected mouth & tongue with generous oral cavity padding
    const cx = oralTrack.x + oralTrack.width / 2;
    const cy = oralTrack.y + oralTrack.height / 2;
    const cropW = Math.max(vw * 0.52, Math.min(vw, vw * (oralTrack.width * 1.9)));
    const cropH = Math.max(vh * 0.52, Math.min(vh, vh * (oralTrack.height * 1.9)));
    const sx = Math.max(0, Math.min(vw - cropW, cx * vw - cropW / 2));
    const sy = Math.max(0, Math.min(vh - cropH, cy * vh - cropH / 2));

    canvas.width = Math.round(cropW);
    canvas.height = Math.round(cropH);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, sx, sy, cropW, cropH, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      async (blob) => {
        if (!blob) return;
        const file = new File([blob], "camera-capture.jpg", { type: "image/jpeg" });
        await runImageAnalysis(file, "camera");
      },
      "image/jpeg",
      0.92
    );
  };

  const scrollToResults = useCallback(() => {
    window.setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
  }, []);

  const runImageAnalysis = async (file: File, sourceType: "camera" | "upload") => {
    setAnalyzing(true);
    setError(null);
    try {
      const res = await apiClient.analyzeScreeningImage(file, sourceType);
      setResult(res);
      scrollToResults();
      if (res.saved_to_history) {
        await loadOverview();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await runImageAnalysis(file, "upload");
    e.target.value = "";
  };

  const runDemoSample = async (
    kind: "valid" | "valid_shifted" | "blurry" | "dark" | "empty" | "offcenter"
  ) => {
    setAnalyzing(true);
    setError(null);
    try {
      const res = await apiClient.runScreeningDemoSample(kind);
      setResult(res);
      scrollToResults();
      if (res.saved_to_history) {
        await loadOverview();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sample test failed");
    } finally {
      setAnalyzing(false);
    }
  };

  const rgbToCss = (rgb?: { r: number; g: number; b: number } | null) =>
    rgb ? `rgb(${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)})` : "#E2ECEB";

  const getMetricRating = (
    value: number,
    kind: "sharpness" | "lighting" | "position"
  ): { label: string; toneClass: string } => {
    if (kind === "sharpness") {
      if (value >= 120) return { label: lang === "id" ? "Sangat Baik" : "Excellent", toneClass: "bg-[#ECFDF5] text-[#065F46]" };
      if (value >= 70) return { label: lang === "id" ? "Baik" : "Good", toneClass: "bg-[#EAF3F2] text-[#0B3B3C]" };
      return { label: lang === "id" ? "Kurang (Buram)" : "Poor (Blurry)", toneClass: "bg-[#FEF2F2] text-[#B91C1C]" };
    }
    if (kind === "lighting") {
      if (value >= 80) return { label: lang === "id" ? "Baik" : "Good", toneClass: "bg-[#ECFDF5] text-[#065F46]" };
      if (value >= 55) return { label: lang === "id" ? "Cukup" : "Fair", toneClass: "bg-[#FEF9E7] text-[#704E00]" };
      return { label: lang === "id" ? "Kurang" : "Poor", toneClass: "bg-[#FEF2F2] text-[#B91C1C]" };
    }
    if (value >= 70) return { label: lang === "id" ? "Baik (Tepat)" : "Good (Centered)", toneClass: "bg-[#ECFDF5] text-[#065F46]" };
    if (value >= 45) return { label: lang === "id" ? "Cukup" : "Fair", toneClass: "bg-[#FEF9E7] text-[#704E00]" };
    return { label: lang === "id" ? "Kurang Pas" : "Poor", toneClass: "bg-[#FEF2F2] text-[#B91C1C]" };
  };

  const getColorSummary = (pct: number) => {
    if (pct < 15) {
      return {
        level: lang === "id" ? "Stabil (Perubahan Sangat Kecil)" : "Stable (Minimal Shift)",
        badgeClass: "bg-[#ECFDF5] text-[#065F46] border-[#6EE7B7]",
        desc:
          lang === "id"
            ? "Warna oral film masih hampir sama dengan warna dasar awal."
            : "The oral film color remains very close to the initial baseline.",
      };
    }
    if (pct < 40) {
      return {
        level: lang === "id" ? "Perubahan Ringan – Sedang" : "Mild – Moderate Shift",
        badgeClass: "bg-[#EAF3F2] text-[#0B3B3C] border-[#B8D8D6]",
        desc:
          lang === "id"
            ? "Terlihat sedikit perubahan warna ringan hingga sedang dibanding kondisi awal."
            : "A mild to moderate color shift is visible compared with baseline.",
      };
    }
    if (pct < 70) {
      return {
        level: lang === "id" ? "Perubahan Cukup Jelas" : "Noticeable Color Shift",
        badgeClass: "bg-[#FEF9E7] text-[#704E00] border-[#D4AF37]",
        desc:
          lang === "id"
            ? "Perubahan warna pada area oral film terlihat cukup jelas dibanding warna awal."
            : "A clear color change is visible on the oral film relative to baseline.",
      };
    }
    return {
      level: lang === "id" ? "Perubahan Warna Tinggi" : "Strong Color Shift",
      badgeClass: "bg-[#FEF3C7] text-[#78350F] border-[#D4AF37]",
      desc:
        lang === "id"
          ? "Warna oral film berubah kuat dibanding warna dasar awal (hanya indikator visual simulasi)."
          : "Strong color shift compared with baseline (simulation visual indicator only).",
    };
  };

  return (
    <AppShell
      title={t.nav.smartScreening}
      subtitle={
        lang === "id"
          ? "Analisis respons kolorimetri oral film berbasis OpenCV (RGB, HSV, CIELAB)"
          : "OpenCV-powered oral film colorimetric analysis (RGB, HSV, CIELAB)"
      }
      showSimulationBadge
    >
      {error && (
        <div role="alert" className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]">
          {error}
        </div>
      )}

      {/* Pre-Capture Photo Instructions */}
      <section className="rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#0B3B3C]">
            {lang === "id"
              ? "Panduan Pengambilan Foto Sebelum Analisis"
              : "Pre-Capture Photo Standardization Guide"}
          </h2>
          <SimulationBadge />
        </div>

        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {(overview?.capture_guidelines || []).map((g) => (
            <div key={g.key} className="rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-3.5">
              <h3 className="text-xs font-bold text-[#0B3B3C]">
                {lang === "id" ? g.title_id : g.title_en}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#355455]">
                {lang === "id" ? g.desc_id : g.desc_en}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Camera Capture + File Upload + Prototype Samples */}
      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
        <section className="rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs space-y-4">
          <h2 className="text-lg font-bold text-[#0B3B3C]">
            {lang === "id" ? "Ambil Foto atau Unggah Citra (JPG / PNG)" : "Capture Camera or Upload JPG / PNG"}
          </h2>

          {/* Camera Preview Area */}
          <div className="relative overflow-hidden rounded-2xl border border-[#C6DCDC] bg-[#0B3B3C]/95">
            {cameraActive ? (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="aspect-[4/3] w-full object-cover"
                />
                {/* Dynamic Auto-Tracking Guide Overlay — locks automatically onto mouth & tongue */}
                <div className="pointer-events-none absolute inset-0">
                  <div
                    style={{
                      left: `${oralTrack.x * 100}%`,
                      top: `${oralTrack.y * 100}%`,
                      width: `${oralTrack.width * 100}%`,
                      height: `${oralTrack.height * 100}%`,
                    }}
                    className={`absolute flex flex-col items-center justify-start rounded-2xl border-2 transition-all duration-150 ${
                      oralTrack.detected
                        ? "border-[#34D399] bg-[#34D399]/10 shadow-[0_0_0_9999px_rgba(6,36,37,0.34)]"
                        : "border-dashed border-[#FDE68A] bg-transparent shadow-[0_0_0_9999px_rgba(6,36,37,0.28)]"
                    }`}
                  >
                    <span
                      className={`-mt-6 inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        oralTrack.detected
                          ? "bg-[#065F46] text-[#D1FAE5]"
                          : "bg-black/75 text-[#FDE68A]"
                      }`}
                    >
                      {oralTrack.detected
                        ? lang === "id"
                          ? "Lidah & Mulut Terkunci — Siap Foto"
                          : "Mouth & Tongue Locked — Ready"
                        : lang === "id"
                        ? "Buka Mulut & Tunjukkan Lidah di Sini"
                        : "Open Mouth & Show Tongue Here"}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex aspect-[4/3] flex-col items-center justify-center p-6 text-center text-white">
                <Camera className="h-10 w-10 text-[#34D399]" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold">
                  {lang === "id"
                    ? "Kamera belum diaktifkan. Aktifkan kamera smartphone atau unggah foto."
                    : "Camera is standby. Start camera preview or upload an image file."}
                </p>
              </div>
            )}
            <canvas ref={canvasRef} className="hidden" />
          </div>

          {cameraError && (
            <div role="alert" className="rounded-xl border border-[#D4AF37] bg-[#FEF9E7] px-3.5 py-2.5 text-xs text-[#5C3F00]">
              {cameraError}
            </div>
          )}

          {captureRejectedMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-semibold text-[#B91C1C]"
            >
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{captureRejectedMsg}</span>
            </div>
          )}

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
            {!cameraActive ? (
              <button
                type="button"
                onClick={() => startCamera(facingMode)}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B3B3C] px-4 text-sm font-bold text-white hover:bg-[#082D2E] sm:w-auto sm:flex-1"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>{lang === "id" ? "Buka Kamera" : "Start Camera"}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={captureFromCamera}
                  disabled={analyzing}
                  className="btn-press inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 text-sm font-bold text-white hover:bg-[#065F46] disabled:opacity-60"
                >
                  {analyzing ? (
                    <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Camera className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {analyzing
                      ? lang === "id"
                        ? "Menganalisis..."
                        : "Analyzing..."
                      : lang === "id"
                      ? "Ambil Foto & Analisis"
                      : "Capture & Analyze"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = facingMode === "environment" ? "user" : "environment";
                    setFacingMode(next);
                    startCamera(next);
                  }}
                  aria-label={lang === "id" ? "Ganti kamera" : "Switch camera"}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-[#C6DCDC] px-3.5 text-sm font-semibold text-[#0B3B3C]"
                >
                  <SwitchCamera className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-[#C6DCDC] px-3.5 text-sm font-semibold text-[#355455]"
                >
                  {lang === "id" ? "Tutup Kamera" : "Stop"}
                </button>
              </>
            )}

            <label className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#047857] bg-[#ECFDF5] px-4 text-sm font-bold text-[#065F46] hover:bg-[#D1FAE5] sm:w-auto">
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>{lang === "id" ? "Unggah JPG / PNG" : "Upload JPG / PNG"}</span>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>

          {analyzing && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-2.5 rounded-xl border border-[#B8D8D6] bg-[#EAF3F2] px-3.5 py-2.5 text-xs font-semibold text-[#0B3B3C]"
            >
              <RefreshCw className="h-4 w-4 shrink-0 animate-spin text-[#047857]" aria-hidden="true" />
              <span>
                {lang === "id"
                  ? "Foto diterima! Sedang memproses kualitas & kolorimetri dengan OpenCV..."
                  : "Photo captured! Processing quality & colorimetry with OpenCV..."}
              </span>
            </div>
          )}

          {!analyzing && result && (
            <div
              role="status"
              aria-live="polite"
              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                result.quality_passed
                  ? "border-[#6EE7B7] bg-[#ECFDF5] text-[#065F46]"
                  : "border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C]"
              }`}
            >
              <div className="flex items-center gap-2">
                {result.quality_passed ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {result.quality_passed
                    ? lang === "id"
                      ? "Foto diterima & lolos standar! Hasil analisis sudah tampil."
                      : "Photo accepted & passed! Analysis results are ready below."
                    : lang === "id"
                    ? "Foto diterima, namun belum memenuhi standar kualitas. Lihat alasan di bawah."
                    : "Photo captured, but quality check did not pass. See details below."}
                </span>
              </div>
              <button
                type="button"
                onClick={scrollToResults}
                className="underline font-bold"
              >
                {lang === "id" ? "Lihat Hasil" : "View Result"}
              </button>
            </div>
          )}

          {/* Demo Prototype Test Triggers */}
          <div className="rounded-xl border border-[#D4AF37] bg-[#FEF9E7] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#704E00]">
              <FlaskConical className="h-4 w-4" aria-hidden="true" />
              <span>
                {lang === "id"
                  ? "Uji Simulasi OpenCV (Tanpa Film Fisik)"
                  : "OpenCV Prototype Simulation Samples"}
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => runDemoSample("valid")}
                disabled={analyzing}
                className="btn-press min-h-[44px] rounded-lg bg-[#047857] px-3 py-2 text-xs font-bold leading-snug text-white hover:bg-[#065F46]"
              >
                {lang === "id" ? "Sample Film Valid" : "Valid Film Sample"}
              </button>
              <button
                type="button"
                onClick={() => runDemoSample("valid_shifted")}
                disabled={analyzing}
                className="btn-press min-h-[44px] rounded-lg bg-[#0B3B3C] px-3 py-2 text-xs font-bold leading-snug text-white hover:bg-[#082D2E]"
              >
                {lang === "id" ? "Sample Film Pergeseran" : "Shifted Film Sample"}
              </button>
              <button
                type="button"
                onClick={() => runDemoSample("blurry")}
                disabled={analyzing}
                className="btn-press min-h-[44px] rounded-lg border border-[#C6DCDC] bg-white px-3 py-2 text-xs font-semibold leading-snug text-[#B91C1C] hover:bg-[#FEF2F2]"
              >
                {lang === "id" ? "Uji Tolak: Foto Buram" : "Test Reject: Blurry"}
              </button>
              <button
                type="button"
                onClick={() => runDemoSample("dark")}
                disabled={analyzing}
                className="btn-press min-h-[44px] rounded-lg border border-[#C6DCDC] bg-white px-3 py-2 text-xs font-semibold leading-snug text-[#B91C1C] hover:bg-[#FEF2F2]"
              >
                {lang === "id" ? "Uji Tolak: Terlalu Gelap" : "Test Reject: Too Dark"}
              </button>
            </div>
          </div>
        </section>

        {/* Analysis Output Panel */}
        <section
          ref={resultsRef}
          className="scroll-mt-24 space-y-4 rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs lg:sticky lg:top-20"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#0B3B3C]">
              {lang === "id" ? "Hasil Pemeriksaan Kualitas & Kolorimetri" : "Quality Check & Colorimetric Output"}
            </h2>
            {analyzing && (
              <span className="text-xs font-semibold text-[#047857]">
                {lang === "id" ? "Memproses dengan OpenCV..." : "Running OpenCV pipeline..."}
              </span>
            )}
          </div>

          {!result ? (
            <div className="space-y-3">
              <div className="rounded-xl border border-[#D4E4E3] bg-[#F5F9F9] p-4 text-xs leading-relaxed text-[#355455]">
                {lang === "id"
                  ? "Ambil foto, unggah citra JPG/PNG, atau pilih Uji Simulasi OpenCV di panel kiri untuk memulai deteksi Region of Interest (ROI) otomatis."
                  : "Capture a photo, upload a JPG/PNG image, or run an OpenCV simulation sample on the left to inspect automatic Region of Interest (ROI) detection."}
              </div>

              {overview && (
                <div className="rounded-xl border border-[#D4AF37] bg-[#FEF9E7] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#704E00]">
                      {lang === "id" ? "Referensi Kalibrasi Baseline" : "Baseline Calibration Reference"}
                    </span>
                    <span className="font-mono-tabular rounded bg-white px-2 py-0.5 text-[11px] font-bold text-[#704E00]">
                      {overview.calibration.code}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className="h-9 w-9 shrink-0 rounded-lg border border-black/15"
                      style={{ backgroundColor: rgbToCss(overview.calibration.baseline_rgb) }}
                    />
                    <div className="font-mono-tabular text-[11px] text-[#5C3F00]">
                      <p>
                        RGB ({overview.calibration.baseline_rgb.r}, {overview.calibration.baseline_rgb.g},{" "}
                        {overview.calibration.baseline_rgb.b})
                      </p>
                      <p>
                        CIELAB L* {overview.calibration.baseline_lab.l} · a*{" "}
                        {overview.calibration.baseline_lab.a} · b*{" "}
                        {overview.calibration.baseline_lab.b}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                <div className="rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-2.5">
                  <p className="font-bold text-[#0B3B3C]">Laplacian</p>
                  <p className="text-[#4B696A]">{lang === "id" ? "Cek Ketajaman" : "Sharpness Gate"}</p>
                </div>
                <div className="rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-2.5">
                  <p className="font-bold text-[#0B3B3C]">Luminance</p>
                  <p className="text-[#4B696A]">{lang === "id" ? "Cek Cahaya" : "Exposure Gate"}</p>
                </div>
                <div className="rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-2.5">
                  <p className="font-bold text-[#0B3B3C]">Contour ROI</p>
                  <p className="text-[#4B696A]">{lang === "id" ? "Deteksi Film" : "Film Alignment"}</p>
                </div>
              </div>
            </div>
          ) : (
            <div key={result.captured_at} className="animate-panel space-y-4" aria-live="polite">
              {/* Quality Gate Banner */}
              {result.quality_passed ? (
                <div className="flex items-start gap-3 rounded-xl border border-[#6EE7B7] bg-[#ECFDF5] p-3.5 text-sm text-[#065F46]">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-bold">
                      {lang === "id"
                        ? "Kualitas Gambar Memenuhi Standar — ROI Oral Film Terdeteksi"
                        : "Image Quality Passed — Oral Film ROI Detected"}
                    </p>
                    <p className="text-xs">
                      {lang === "id"
                        ? "Hasil otomatis tersimpan ke riwayat pengguna (Data Simulasi / Prototype)."
                        : "Result automatically saved to user history (Simulation / Prototype Data)."}
                    </p>
                  </div>
                </div>
              ) : (
                <div
                  role="alert"
                  className="space-y-2 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-4 text-sm text-[#B91C1C]"
                >
                  <div className="flex items-center gap-2 font-bold">
                    <XCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>
                      {lang === "id"
                        ? "Foto Tidak Memenuhi Standar — Silakan Ambil Gambar Ulang"
                        : "Photo Failed Quality Standard — Please Retake Photo"}
                    </span>
                  </div>
                  <ul className="list-disc space-y-1 pl-5 text-xs">
                    {result.quality_issues.map((iss) => (
                      <li key={iss.code}>{lang === "id" ? iss.message_id : iss.message_en}</li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() => setResult(null)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#B91C1C] px-3 text-xs font-bold text-white"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{lang === "id" ? "Ambil Ulang Foto" : "Retake Photo"}</span>
                  </button>
                </div>
              )}

              {/* Quality Metrics Strip with layperson rating */}
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-2.5">
                  <p className="text-[11px] font-semibold text-[#355455]">
                    {lang === "id" ? "Ketajaman" : "Sharpness"}
                  </p>
                  <p className="font-mono-tabular text-sm font-bold text-[#0B3B3C]">
                    {result.sharpness_score}
                  </p>
                  <span
                    className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      getMetricRating(result.sharpness_score, "sharpness").toneClass
                    }`}
                  >
                    {getMetricRating(result.sharpness_score, "sharpness").label}
                  </span>
                </div>
                <div className="rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-2.5">
                  <p className="text-[11px] font-semibold text-[#355455]">
                    {lang === "id" ? "Pencahayaan" : "Lighting"}
                  </p>
                  <p className="font-mono-tabular text-sm font-bold text-[#0B3B3C]">
                    {result.lighting_score}%
                  </p>
                  <span
                    className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      getMetricRating(result.lighting_score, "lighting").toneClass
                    }`}
                  >
                    {getMetricRating(result.lighting_score, "lighting").label}
                  </span>
                </div>
                <div className="rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-2.5">
                  <p className="text-[11px] font-semibold text-[#355455]">
                    {lang === "id" ? "Posisi ROI" : "ROI Position"}
                  </p>
                  <p className="font-mono-tabular text-sm font-bold text-[#0B3B3C]">
                    {result.film_detected ? `${result.position_score}%` : "N/A"}
                  </p>
                  <span
                    className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      result.film_detected
                        ? getMetricRating(result.position_score, "position").toneClass
                        : "bg-[#FEF2F2] text-[#B91C1C]"
                    }`}
                  >
                    {result.film_detected
                      ? getMetricRating(result.position_score, "position").label
                      : lang === "id"
                      ? "Tidak Terdeteksi"
                      : "Not Detected"}
                  </span>
                </div>
              </div>

              {/* Layperson-Friendly Summary Card */}
              {result.quality_passed && result.intensity_change_pct !== null && (
                <div className="rounded-xl border border-[#B8D8D6] bg-[#F4F9F8] p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0B3B3C]">
                      {lang === "id" ? "Ringkasan Mudah Dipahami" : "Plain-Language Summary"}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        getColorSummary(result.intensity_change_pct).badgeClass
                      }`}
                    >
                      {getColorSummary(result.intensity_change_pct).level}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#2C4A4B]">
                    {getColorSummary(result.intensity_change_pct).desc}
                  </p>
                  <p className="text-[11px] leading-relaxed text-[#4B696A]">
                    {lang === "id"
                      ? "Kualitas foto dinyatakan Baik dan hasil pembacaan warna tersimpan otomatis di My Progress. Ringkasan ini hanya menjelaskan perubahan warna film (simulasi), bukan diagnosis kondisi ginjal."
                      : "Photo quality passed and the reading is saved to My Progress. This summary only describes simulated film color change, not a kidney diagnosis."}
                  </p>
                </div>
              )}

              {/* Annotated ROI Preview */}
              {result.annotated_preview_base64 && (
                <div className="overflow-hidden rounded-xl border border-[#D4E4E3] bg-[#F5F9F9] p-2">
                  <Image
                    src={result.annotated_preview_base64}
                    alt={
                      lang === "id"
                        ? "Pratinjau deteksi Region of Interest (ROI) OpenCV pada oral film"
                        : "OpenCV Region of Interest (ROI) detection preview on oral film"
                    }
                    width={540}
                    height={405}
                    unoptimized
                    className="mx-auto max-h-56 w-auto rounded-lg object-contain"
                  />
                </div>
              )}

              {/* Passed Colorimetric Readout */}
              {result.quality_passed && result.rgb_mean && result.hsv_mean && result.lab_mean && (
                <div className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-[#D4AF37] bg-[#FEF9E7] p-3.5">
                      <p className="text-xs font-semibold text-[#704E00]">
                        {lang === "id" ? "Perbandingan Baseline vs Sampel" : "Baseline vs Sample Swatch"}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="h-6 w-6 shrink-0 rounded-lg border border-black/20"
                            style={{
                              backgroundColor: rgbToCss(result.baseline_comparison?.baseline_rgb),
                            }}
                          />
                          <span className="text-xs font-medium text-[#5C3F00]">Baseline</span>
                        </div>
                        <span className="text-xs font-bold text-[#704E00]">→</span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className="h-6 w-6 shrink-0 rounded-lg border border-black/20"
                            style={{ backgroundColor: rgbToCss(result.rgb_mean) }}
                          />
                          <span className="text-xs font-medium text-[#5C3F00]">
                            {lang === "id" ? "Hasil" : "Sample"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#E2ECEB] bg-[#F5F9F9] p-3.5">
                      <p className="text-xs font-semibold text-[#355455]">
                        {lang === "id" ? "Perubahan Intensitas & ΔE2000" : "Intensity Change & ΔE2000"}
                      </p>
                      <p className="font-mono-tabular mt-1 text-xl font-bold text-[#0B3B3C]">
                        {result.intensity_change_pct}% · ΔE {result.delta_e_2000}
                      </p>
                      <p className="font-mono-tabular text-[11px] text-[#4B696A]">
                        ΔE76: {result.delta_e_76} · AuNP Shift: {result.aunp_shift_index}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-3 text-xs">
                    <div className="rounded-xl border border-[#E2ECEB] p-3">
                      <p className="font-bold text-[#0B3B3C]">RGB Mean</p>
                      <p className="font-mono-tabular mt-1 text-[#355455]">
                        R: {result.rgb_mean.r}
                        <br />
                        G: {result.rgb_mean.g}
                        <br />
                        B: {result.rgb_mean.b}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E2ECEB] p-3">
                      <p className="font-bold text-[#0B3B3C]">HSV Mean</p>
                      <p className="font-mono-tabular mt-1 text-[#355455]">
                        H: {result.hsv_mean.h}°
                        <br />
                        S: {result.hsv_mean.s}%
                        <br />
                        V: {result.hsv_mean.v}%
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E2ECEB] p-3">
                      <p className="font-bold text-[#0B3B3C]">CIELAB Mean</p>
                      <p className="font-mono-tabular mt-1 text-[#355455]">
                        L*: {result.lab_mean.l}
                        <br />
                        a*: {result.lab_mean.a}
                        <br />
                        b*: {result.lab_mean.b}
                      </p>
                    </div>
                  </div>

                  <NonDiagnosticBanner
                    tone="amber"
                    message={
                      lang === "id" ? result.non_diagnostic_notice_id : result.non_diagnostic_notice_en
                    }
                  />
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* History List */}
      {overview && overview.history.length > 0 && (
        <section className="rounded-2xl border border-[#D4E4E3] bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#0B3B3C]">
              {lang === "id" ? "Riwayat Pembacaan Kolorimetri" : "Colorimetric Analysis History"}
            </h2>
            <SimulationBadge />
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#D4E4E3] text-[#355455]">
                  <th className="py-2.5 pr-3">{lang === "id" ? "Waktu" : "Timestamp"}</th>
                  <th className="py-2.5 pr-3">{lang === "id" ? "Sumber" : "Source"}</th>
                  <th className="py-2.5 pr-3">RGB</th>
                  <th className="py-2.5 pr-3">CIELAB (L*a*b*)</th>
                  <th className="py-2.5 pr-3">ΔE2000</th>
                  <th className="py-2.5">{lang === "id" ? "Perubahan" : "Shift %"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2ECEB]">
                {overview.history.slice(0, 8).map((item) => (
                  <tr key={item.id} className="text-[#0C2627]">
                    <td className="font-mono-tabular py-2.5 pr-3">
                      {item.captured_at.slice(0, 16).replace("T", " ")}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold">{item.source_type}</td>
                    <td className="font-mono-tabular py-2.5 pr-3">
                      {Math.round(item.rgb_mean.r)}, {Math.round(item.rgb_mean.g)},{" "}
                      {Math.round(item.rgb_mean.b)}
                    </td>
                    <td className="font-mono-tabular py-2.5 pr-3">
                      {item.lab_mean.l}, {item.lab_mean.a}, {item.lab_mean.b}
                    </td>
                    <td className="font-mono-tabular py-2.5 pr-3 font-bold text-[#704E00]">
                      {item.delta_e_2000}
                    </td>
                    <td className="font-mono-tabular py-2.5 font-bold text-[#0B3B3C]">
                      {item.intensity_change_pct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-xs text-[#5C3F00]">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#8A6100]" aria-hidden="true" />
            <span>
              {lang === "id"
                ? overview.non_diagnostic_notice_id
                : overview.non_diagnostic_notice_en}
            </span>
          </p>
        </section>
      )}
    </AppShell>
  );
}
