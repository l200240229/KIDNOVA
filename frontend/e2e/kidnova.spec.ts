import { expect, test } from "@playwright/test";

test.describe("KIDNOVA End-to-End Flows", () => {
  test("Landing page, bilingual toggle, and mobile responsive layout", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("KIDNOVA").first()).toBeVisible();
    await expect(page.getByText("Responsive Oral Film, Protect Your Kidney").first()).toBeVisible();

    // Ensure no horizontal overflow on 375px mobile
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflow).toBe(false);

    // Language toggle ID <-> EN
    await page.getByRole("button", { name: "EN", exact: true }).click();
    await expect(page.getByRole("button", { name: /Try Demo Account Now/i })).toBeVisible();
    await page.getByRole("button", { name: "ID", exact: true }).click();
    await expect(page.getByRole("button", { name: /Coba Akun Demo Sekarang/i })).toBeVisible();

    // Interactive Kidney Anatomy tab switch
    await page.getByRole("tab", { name: /Pembuluh Darah Renal/i }).click();
    await expect(page.getByText(/Arteri dan vena renalis/i)).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("Full authenticated journey across all 6 menus", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.setViewportSize({ width: 1280, height: 860 });
    await page.goto("/login");

    // 1. Demo login -> Dashboard
    await page.getByRole("button", { name: /Masuk Akun Demo/i }).click();
    await page.waitForURL("**/dashboard");

    await expect(page.getByRole("heading", { name: "Dashboard", level: 1 })).toBeVisible();
    await expect(page.locator("#main-content").getByRole("link", { name: /Therapy Support/i })).toBeVisible();
    await expect(page.locator("#main-content").getByRole("link", { name: /Smart Screening/i })).toBeVisible();

    const sidebar = page.getByRole("navigation", { name: "Navigasi Utama" });

    // 2. My Oral Film
    await page.locator("#main-content").getByRole("link", { name: /Therapy Support/i }).click();
    await page.waitForURL("**/my-oral-film");
    await expect(page.getByText("DKD-OF-PROTO-SIM-V1")).toBeVisible();

    const uniqueNote = `E2E note ${Date.now()}`;
    await page.getByLabel(/Keluhan atau Pengalaman/i).fill(uniqueNote);
    await page.getByRole("button", { name: /Simpan Catatan Penggunaan/i }).click();
    await expect(page.getByText(uniqueNote)).toBeVisible();

    await page.reload();
    await expect(page.getByText(uniqueNote)).toBeVisible();

    // 3. Smart Screening (OpenCV valid & blurry rejection)
    await sidebar.getByRole("link", { name: "Smart Screening" }).click();
    await page.waitForURL("**/smart-screening");

    await page.getByRole("button", { name: /Sample Film Valid/i }).click();
    await expect(page.getByText(/Kualitas Gambar Memenuhi Standar/i)).toBeVisible();
    await expect(page.getByText("RGB Mean")).toBeVisible();
    await expect(page.getByText("CIELAB Mean")).toBeVisible();

    await page.getByRole("button", { name: /Uji Tolak: Foto Buram/i }).click();
    await expect(page.getByText(/Foto Tidak Memenuhi Standar/i)).toBeVisible();

    // 4. My Progress (Separated tracks + filter + detail modal)
    await sidebar.getByRole("link", { name: "My Progress" }).click();
    await page.waitForURL("**/my-progress");
    await expect(page.getByText(/Jejak 1: Kepatuhan Penggunaan Oral Film/i)).toBeVisible();
    await expect(page.getByText(/Jejak 2: Riwayat Pembacaan Kolorimetri/i)).toBeVisible();

    await page.getByLabel(/Kategori Data/i).selectOption("colorimetric");
    await expect(page.getByText(/Jejak 1: Kepatuhan Penggunaan Oral Film/i)).toHaveCount(0);
    await expect(page.getByText(/Jejak 2: Riwayat Pembacaan Kolorimetri/i)).toBeVisible();

    // Open colorimetric session modal
    await page.getByRole("button", { name: /ΔE/i }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: /Tutup/i }).click();

    // 5. Kidney Education (Product Science + FAQ)
    await sidebar.getByRole("link", { name: "Kidney Education" }).click();
    await page.waitForURL("**/kidney-education");
    await page.getByRole("tab", { name: "Product Science" }).click();
    await expect(page.getByText(/Green-Synthesis AuNPs/i).first()).toBeVisible();

    const faqBtn = page.getByRole("button", { name: /Apakah KIDNOVA dapat mendiagnosis/i });
    await expect(faqBtn).toHaveAttribute("aria-expanded", "true");

    // 6. Profile & Settings (Profile + Risk Assessment + Export)
    await sidebar.getByRole("link", { name: "Profile & Settings" }).click();
    await page.waitForURL("**/profile");

    await page.getByRole("button", { name: /Hitung Ringkasan Faktor Risiko/i }).click();
    await expect(page.getByText(/Ringkasan faktor risiko awal telah dibuat/i)).toBeVisible();

    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Export CSV" }).click(),
    ]);
    expect(download.suggestedFilename()).toBe("kidnova-history.csv");

    // 7. Mobile 360px overflow regression guard across all 6 authenticated menus
    await page.setViewportSize({ width: 360, height: 740 });
    for (const route of [
      "/dashboard",
      "/my-oral-film",
      "/smart-screening",
      "/my-progress",
      "/kidney-education",
      "/profile",
    ]) {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const hasOverflowX = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(hasOverflowX, `Unexpected horizontal overflow on ${route} at 360px`).toBe(false);
    }

    expect(errors).toEqual([]);
  });
});
