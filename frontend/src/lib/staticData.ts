import type {
  EducationArticle,
  EducationPayload,
  OralFilmOverview,
  ScreeningOverview,
} from "./types";

export const NON_DIAGNOSTIC_NOTICE_ID =
  "Data Simulasi / Prototype: Nilai RGB, HSV, CIELAB, dan persentase perubahan intensitas bukan kategori risiko DKD maupun diagnosis ginjal sebelum hubungan dengan biomarker tervalidasi secara klinis.";

export const NON_DIAGNOSTIC_NOTICE_EN =
  "Simulation / Prototype Data: RGB, HSV, CIELAB, and intensity change values do NOT classify DKD risk or diagnose kidney status until clinically validated against kidney biomarkers.";

export const MEDICAL_DISCLAIMER_ID =
  "Catatan Ilmiah & Medis: Responsive Oral Film ini merupakan kandidat terapi adjuvan berbasis riset (bukan obat kuratif yang terbukti menyembuhkan DKD) dan tidak menggantikan terapi medis, obat diabetes, atau pemeriksaan laboratorium (UACR & eGFR) yang direkomendasikan dokter.";

export const MEDICAL_DISCLAIMER_EN =
  "Scientific & Medical Notice: This Responsive Oral Film is a research-stage adjuvant therapy candidate (not a proven curative treatment for DKD) and does not replace prescribed diabetes medications, kidney therapies, or clinical UACR & eGFR testing.";

export const DEFAULT_PROTOCOL: OralFilmOverview["protocol"] = {
  id: "DKD-OF-PROTO-SIM-V1",
  code: "DKD-OF-PROTO-SIM-V1",
  name_id: "Protokol Pendampingan Oral Film (Simulasi Prototype v1.0)",
  name_en: "Oral Film Companion Protocol (Prototype Simulation v1.0)",
  frequency_per_day: 2,
  dissolution_seconds: 60,
  post_use_wait_minutes: 15,
  schedule_slots: [
    {
      slot_key: "morning",
      time: "07:00",
      window: "06:30 - 09:00",
      label_id: "Dosis Pagi (15 menit setelah sarapan)",
      label_en: "Morning Dose (15 mins after breakfast)",
      instruction_id:
        "Tempelkan 1 lembar film pada mukosa pipi bagian dalam hingga larut sempurna (~60 detik).",
      instruction_en:
        "Place 1 film strip on inner cheek mucosa until fully dissolved (~60 seconds).",
    },
    {
      slot_key: "evening",
      time: "20:00",
      window: "19:30 - 22:00",
      label_id: "Dosis Malam (30 menit setelah makan malam)",
      label_en: "Evening Dose (30 mins after dinner)",
      instruction_id:
        "Tempelkan 1 lembar film pada area mukosa bersih; hindari minum/makan selama 15 menit setelahnya.",
      instruction_en:
        "Place 1 film strip on clean mucosa; avoid food or drink for 15 minutes afterward.",
    },
  ],
  composition_summary_id:
    "Matriks mukoadhesif cepat-larut yang mengandung ekstrak daun Moringa oleifera, ekstrak rimpang Curcuma longa, serta Gold Nanoparticles (AuNPs) hasil green synthesis sebagai kandidat terapi adjuvan antioksidan dan antiglikasi (data formulasi prototype).",
  composition_summary_en:
    "Fast-dissolving mucoadhesive matrix containing Moringa oleifera leaf extract, Curcuma longa rhizome extract, and green-synthesized Gold Nanoparticles (AuNPs) as an antioxidant and antiglycation adjuvant therapy candidate (prototype formulation data).",
  is_simulation: true,
};

export const PRODUCT_SCIENCE = {
  product_name: "KIDNOVA Responsive Oral Film",
  tagline: "Responsive Oral Film, Protect Your Kidney",
  formulation: [
    {
      key: "moringa",
      title_id: "Ekstrak Daun Moringa oleifera",
      title_en: "Moringa oleifera Leaf Extract",
      detail_id:
        "Kaya polifenol dan flavonoid (kuersetin, kaempferol) yang berperan sebagai bio-reduktor dalam green synthesis AuNPs sekaligus mendukung aktivitas antioksidan penangkal radikal bebas (ROS).",
      detail_en:
        "Rich in polyphenols and flavonoids (quercetin, kaempferol) acting as bio-reductants in green synthesis of AuNPs while supporting ROS-scavenging antioxidant activity.",
    },
    {
      key: "curcuma",
      title_id: "Ekstrak Rimpang Curcuma longa",
      title_en: "Curcuma longa Rhizome Extract",
      detail_id:
        "Mengandung kurkuminoid dengan potensi aktivitas antiglikasi untuk membantu menghambat pembentukan Advanced Glycation End-products (AGEs) serta memberikan respons optik/kolorimetri sensitif.",
      detail_en:
        "Contains curcuminoids with antiglycation potential to help inhibit Advanced Glycation End-products (AGEs) formation while contributing responsive colorimetric behavior.",
    },
    {
      key: "aunps",
      title_id: "Green-Synthesis Gold Nanoparticles (AuNPs)",
      title_en: "Green-Synthesis Gold Nanoparticles (AuNPs)",
      detail_id:
        "Nanopartikel emas ramah lingkungan yang disintesis tanpa reduktor kimia toksik, memberikan sifat Surface Plasmon Resonance (SPR) untuk pembacaan kolorimetri digital serta kestabilan penghantaran mukosal.",
      detail_en:
        "Eco-friendly gold nanoparticles synthesized without toxic chemical reductants, offering Surface Plasmon Resonance (SPR) for digital colorimetric readout and mucosal delivery stability.",
    },
  ],
  how_to_use_steps: [
    {
      step: 1,
      title_id: "Cuci dan Keringkan Tangan",
      title_en: "Wash and Dry Hands",
      desc_id:
        "Pastikan tangan bersih dan kering sebelum membuka kemasan foil pelindung oral film.",
      desc_en: "Ensure your hands are clean and dry before opening the protective foil pouch.",
    },
    {
      step: 2,
      title_id: "Buka Kemasan Foil Secara Perlahan",
      title_en: "Peel Open the Foil Pouch Carefully",
      desc_id:
        "Keluarkan 1 lembar oral film tanpa menekuk atau membasahi film sebelum ditempel.",
      desc_en: "Remove 1 oral film strip without folding or wetting the strip prior to placement.",
    },
    {
      step: 3,
      title_id: "Tempelkan di Mukosa Pipi / Lidah",
      title_en: "Place on Oral Mucosa / Tongue",
      desc_id:
        "Tempelkan perlahan pada lidah atau bagian dalam pipi. Biarkan larut selama ~60 detik tanpa dikunyah.",
      desc_en:
        "Gently adhere onto tongue or inner cheek mucosa. Allow it to dissolve for ~60 seconds without chewing.",
    },
    {
      step: 4,
      title_id: "Tunggu 15 Menit & Catat Jurnal",
      title_en: "Wait 15 Minutes & Log in Journal",
      desc_id:
        "Hindari makan atau minum selama 15 menit setelah film larut, lalu catat jadwal penggunaan di menu My Oral Film.",
      desc_en:
        "Avoid food or drinks for 15 minutes after dissolution, then record the intake in My Oral Film.",
    },
  ],
};

export const SAFETY_INFO = {
  warnings_id: [
    "Platform dan produk ini merupakan kandidat terapi adjuvan dan pendamping riset, BUKAN pengganti obat diabetes (seperti metformin/insulin), obat hipertensi, atau terapi ginjal dari dokter.",
    "Hentikan penggunaan sementara dan konsultasikan dengan tenaga kesehatan jika muncul iritasi mukosa mulut, ruam, atau reaksi alergi terhadap bahan herbal.",
    "Simpan kemasan foil di tempat sejuk dan kering (suhu ruang < 25 C), jauh dari paparan cahaya matahari langsung dan kelembaban tinggi.",
    "Jangan melebihi frekuensi protokol yang telah ditetapkan tanpa arahan dokter atau tim peneliti.",
  ],
  warnings_en: [
    "This platform and product represent an adjuvant therapy candidate and research companion, NOT a replacement for prescribed diabetes, blood pressure, or kidney medications.",
    "Discontinue temporarily and consult a healthcare professional if oral mucosal irritation, rash, or herbal sensitivity occurs.",
    "Store foil pouches in a cool, dry place (< 25 C), away from direct sunlight and high humidity.",
    "Do not exceed the predefined protocol frequency without guidance from a physician or research team.",
  ],
};

export const DEFAULT_CALIBRATION: ScreeningOverview["calibration"] = {
  code: "AUNP-COL-SIM-V1",
  name_id: "Kalibrasi Kolorimetri AuNPs Prototype (Simulasi Lab v1.0)",
  name_en: "Prototype AuNPs Colorimetric Calibration (Lab Simulation v1.0)",
  baseline_rgb: { r: 212.0, g: 176.0, b: 88.0 },
  baseline_hsv: { h: 42.4, s: 58.5, v: 83.1 },
  baseline_lab: { l: 73.6, a: 4.2, b: 48.1 },
  quality_thresholds: {
    min_sharpness_laplacian: 25.0,
    min_luminance_gray: 52.0,
    max_luminance_gray: 236.0,
  },
  calibration_params: {
    delta_e_reference_span: 45.0,
  },
  is_simulation: true,
};

export const CAPTURE_GUIDELINES: ScreeningOverview["capture_guidelines"] = [
  {
    key: "lighting",
    title_id: "Pencahayaan Merata",
    title_en: "Even Illumination",
    desc_id:
      "Ambil foto di ruangan terang dengan cahaya merata dan matikan flash langsung untuk menghindari pantulan silau.",
    desc_en:
      "Capture in bright, even room light and turn off direct flash to avoid specular glare.",
  },
  {
    key: "background",
    title_id: "Fokus Area Lidah / Rongga Mulut",
    title_en: "Focus on Tongue / Oral Cavity",
    desc_id:
      "Setelah oral film ditempelkan di mulut/lidah dan bereaksi, buka mulut dengan jelas dan posisikan area lidah/oral film di dalam kotak panduan.",
    desc_en:
      "After placing the oral film in the mouth/tongue, open clearly and align the tongue/oral film zone inside the center guide box.",
  },
  {
    key: "distance",
    title_id: "Jarak 15-25 cm & Stabil",
    title_en: "15-25 cm Distance & Steady",
    desc_id:
      "Tahan kamera dengan stabil pada jarak 15-25 cm agar area lidah atau oral film tampak tajam dan tidak buram.",
    desc_en:
      "Hold the camera steady 15-25 cm away so the tongue or oral film region appears crisp and focused.",
  },
];

export const EDUCATION_ARTICLES: EducationArticle[] = [
  {
    slug: "what-is-dkd",
    category: "clinical_basics",
    read_minutes: 4,
    title_id: "Memahami Diabetic Kidney Disease (DKD)",
    title_en: "Understanding Diabetic Kidney Disease (DKD)",
    summary_id:
      "Bagaimana kadar gula darah tinggi jangka panjang memengaruhi pembuluh darah halus penyaring di ginjal.",
    summary_en:
      "How long-term high blood glucose affects tiny filtering blood vessels in the kidneys.",
    key_points_id: [
      "DKD adalah gangguan ginjal yang berkembang secara bertahap pada sebagian penyandang diabetes tipe 1 maupun tipe 2.",
      "Tahap awal sering kali tidak bergejala, sehingga pemeriksaan rutin sangat penting.",
      "Glukosa berlebih memicu stres oksidatif dan pembentukan AGEs (Advanced Glycation End-products) pada glomerulus.",
    ],
    key_points_en: [
      "DKD is a gradual kidney complication affecting people living with type 1 or type 2 diabetes.",
      "Early stages rarely cause noticeable symptoms, making routine clinical screening vital.",
      "Excess glucose triggers oxidative stress and AGEs (Advanced Glycation End-products) in the glomerulus.",
    ],
    body_id:
      "Ginjal memiliki jutaan unit penyaring mikroskopis bernama nefron dan glomerulus. Pada kondisi diabetes yang berlangsung lama, kelebihan glukosa darah mempercepat stres oksidatif dan glikasi protein, sehingga dinding penyaring ginjal menebal dan mengalami kebocoran protein albumin ke urin.",
    body_en:
      "The kidneys contain millions of microscopic filtering units called nephrons and glomeruli. During prolonged diabetes, excess blood glucose accelerates oxidative stress and protein glycation, gradually stressing the filtration barrier and allowing albumin protein to leak into urine.",
  },
  {
    slug: "dkd-risk-factors",
    category: "clinical_basics",
    read_minutes: 3,
    title_id: "Faktor Risiko DKD yang Perlu Dikenali Sejak Dini",
    title_en: "Key DKD Risk Factors to Recognize Early",
    summary_id:
      "Kombinasi durasi diabetes, tekanan darah tinggi, dan riwayat keluarga memengaruhi risiko gangguan ginjal.",
    summary_en: "How diabetes duration, high blood pressure, and family history shape kidney risk.",
    key_points_id: [
      "Durasi diabetes lebih dari 5 tahun dengan HbA1c belum terkontrol.",
      "Tekanan darah tinggi (hipertensi) yang memberi tekanan mekanis pada glomerulus.",
      "Riwayat keluarga penyakit ginjal kronis, kebiasaan merokok, serta kurangnya skrining berkala.",
    ],
    key_points_en: [
      "Diabetes duration over 5 years with suboptimal HbA1c control.",
      "Hypertension adding mechanical pressure to glomerular capillaries.",
      "Family history of chronic kidney disease, smoking, and missed periodic screening.",
    ],
    body_id:
      "Mengenali faktor risiko membantu Anda dan dokter menyusun langkah pencegahan sejak dini. Mengendalikan gula darah dan tekanan darah adalah dua pilar utama yang terbukti melindungi laju penurunan fungsi ginjal.",
    body_en:
      "Recognizing risk factors early helps you and your physician plan preventive care. Controlling blood sugar and blood pressure remain the two cornerstone pillars shown to protect kidney function.",
  },
  {
    slug: "dkd-uacr-egfr",
    category: "screening_labs",
    read_minutes: 4,
    title_id: "Mengapa Pemeriksaan UACR dan eGFR Penting untuk Penyandang Diabetes?",
    title_en: "Why UACR and eGFR Tests Matter for People with Diabetes",
    summary_id:
      "Memahami dua pemeriksaan laboratorium standar untuk mendeteksi gangguan ginjal lebih dini.",
    summary_en: "Understanding the two standard laboratory tests used for early kidney screening.",
    key_points_id: [
      "UACR (Urine Albumin-to-Creatinine Ratio): mengukur kebocoran protein albumin dalam sampel urin.",
      "eGFR (Estimated Glomerular Filtration Rate): menilai kemampuan penyaringan ginjal dari kadar kreatinin darah.",
      "Aplikasi digital hanya mendampingi pemantauan—diagnosis DKD hanya dapat ditegakkan oleh dokter berdasarkan tes lab ini.",
    ],
    key_points_en: [
      "UACR (Urine Albumin-to-Creatinine Ratio): measures albumin protein leakage in a urine sample.",
      "eGFR (Estimated Glomerular Filtration Rate): estimates kidney filtering capacity from blood creatinine.",
      "Digital tools only support monitoring—only a physician can diagnose DKD using these lab tests.",
    ],
    body_id:
      "Kementerian kesehatan dan panduan diabetes internasional merekomendasikan penyandang diabetes tipe 2 memeriksakan UACR dan eGFR setidaknya satu kali setiap tahun. Kedua tes ini saling melengkapi karena albuminuria sering muncul bahkan sebelum eGFR turun.",
    body_en:
      "International diabetes guidelines recommend annual UACR and eGFR checks for people with type 2 diabetes. The two tests complement each other because albuminuria can appear before eGFR declines.",
  },
  {
    slug: "kidney-lifestyle",
    category: "daily_care",
    read_minutes: 4,
    title_id: "Pola Makan, Aktivitas Fisik, dan Kendali Gula Darah untuk Ginjal Sehat",
    title_en: "Nutrition, Physical Activity, and Glycemic Control for Kidney Health",
    summary_id:
      "Langkah praktis sehari-hari yang aman bagi penyandang diabetes untuk menjaga kesehatan ginjal.",
    summary_en: "Practical daily habits for people with diabetes to help protect kidney health.",
    key_points_id: [
      "Batasi natrium/garam (< 2.000 mg natrium per hari) dan hindari makanan ultra-proses tinggi fosfat/garam.",
      "Pilih karbohidrat kompleks tinggi serat untuk menghindari lonjakan gula darah pasca makan.",
      "Aktivitas fisik intensitas sedang minimal 150 menit/minggu (misal jalan cepat) dan hindari obat pereda nyeri NSAID tanpa resep dokter.",
    ],
    key_points_en: [
      "Limit sodium intake and avoid ultra-processed foods high in hidden salt and phosphate.",
      "Choose high-fiber complex carbohydrates to blunt post-meal blood sugar spikes.",
      "Aim for 150 minutes/week of moderate physical activity (such as brisk walking) and avoid unprescribed NSAID painkillers.",
    ],
    body_id:
      "Menjaga ginjal dimulai dari kebiasaan harian: hidrasi cukup sesuai anjuran dokter, kepatuhan minum obat diabetes dan hipertensi, serta memantau tekanan darah dan kadar glukosa secara konsisten.",
    body_en:
      "Protecting your kidneys starts with daily consistency: balanced hydration per medical advice, adherence to prescribed diabetes and blood pressure therapy, and regular blood sugar monitoring.",
  },
  {
    slug: "product-science-aunps",
    category: "product_science",
    read_minutes: 5,
    title_id: "Sains Produk: Green-Synthesis AuNPs dari Moringa oleifera & Curcuma longa",
    title_en: "Product Science: Green-Synthesis AuNPs from Moringa oleifera & Curcuma longa",
    summary_id:
      "Bagaimana kandidat oral film menggabungkan potensi antioksidan, antiglikasi, dan respons kolorimetri.",
    summary_en:
      "How the oral film candidate combines antioxidant, antiglycation, and colorimetric responsiveness.",
    key_points_id: [
      "Green Synthesis: menggunakan fitokimia alami daun kelor (Moringa oleifera) dan rimpang kunyit (Curcuma longa) untuk mereduksi ion emas (HAuCl4) menjadi Gold Nanoparticles (AuNPs) tanpa bahan kimia toksik.",
      "Aktivitas Antioksidan & Antiglikasi: kandidat adjuvan dirancang untuk membantu meredam spesies oksigen reaktif (ROS) dan pembentukan AGEs pada lingkungan hiperglikemia.",
      "Respons Kolorimetri: perubahan jarak/agregasi nanopartikel emas menggeser spektrum Surface Plasmon Resonance (SPR) sehingga menghasilkan variasi warna yang dapat dibaca secara digital via OpenCV.",
    ],
    key_points_en: [
      "Green Synthesis: uses natural phytochemicals from Moringa oleifera leaves and Curcuma longa rhizomes to reduce gold ions into Gold Nanoparticles (AuNPs) without harsh toxic reagents.",
      "Antioxidant & Antiglycation Potential: adjuvant candidate designed to help scavenge reactive oxygen species (ROS) and inhibit AGEs formation.",
      "Colorimetric Response: shifts in AuNP surface plasmon resonance (SPR) create measurable optical color shifts captured digitally with OpenCV.",
    ],
    body_id:
      "Responsive Oral Film dalam ekosistem KIDNOVA merupakan inovasi kandidat terapi adjuvan berbentuk lembaran tipis cepat-larut di mukosa mulut. Penting dicatat bahwa aplikasi ini bersifat pendamping riset dan edukasi—hubungan antara respons kolorimetri film dengan biomarker ginjal klinis masih memerlukan validasi penelitian lanjutan.",
    body_en:
      "The Responsive Oral Film in KIDNOVA is a thin, fast-dissolving mucosal adjuvant candidate. Importantly, it remains an investigational companion platform—direct correlation between film colorimetric response and clinical kidney biomarkers requires further controlled validation.",
  },
  {
    slug: "product-science-oral-film-mechanism",
    category: "product_science",
    read_minutes: 4,
    title_id: "Sains Produk: Mekanisme Penghantaran Bukal & Analisis Citra CIELAB",
    title_en: "Product Science: Buccal Film Delivery & CIELAB Digital Colorimetry",
    summary_id:
      "Mengapa sediaan oral film mukoadhesif dan ruang warna CIELAB dipilih untuk pemantauan digital.",
    summary_en: "Why mucoadhesive oral films and CIELAB color space are paired for digital monitoring.",
    key_points_id: [
      "Film tipis mukoadhesif melekat pada rongga mulut yang kaya pembuluh kapiler sehingga mudah digunakan pasien.",
      "Ruang warna CIELAB (L*, a*, b*) dipilih karena lebih mendekati persepsi warna manusia dan lebih stabil dalam mengukur ΔE dibanding RGB mentah.",
      "Pemeriksaan kualitas citra (ketajaman, pencahayaan, ROI) dilakukan lebih dulu agar pantulan cahaya tidak mengaburkan pembacaan.",
    ],
    key_points_en: [
      "Thin mucoadhesive films adhere gently to oral mucosa for convenient patient administration.",
      "CIELAB (L*, a*, b*) space models perceptual color differences (ΔE) more reliably than raw RGB alone.",
      "Pre-analysis image quality gates (sharpness, exposure, ROI alignment) protect readout reliability.",
    ],
    body_id:
      "Dengan menyatukan protokol penggunaan oral film dan pembacaan citra terstandar, pasien dapat memantau rutinitas pendampingan terapi secara rapi sementara tim peneliti mengumpulkan parameter kolorimetri yang konsisten.",
    body_en:
      "By unifying protocol-guided film logging with standardized image quality checks, patients keep reliable adherence journals while researchers observe consistent colorimetric data.",
  },
];

export const EDUCATION_FAQS: EducationPayload["faqs"] = [
  {
    id: "faq-1",
    question_id: "Apakah KIDNOVA dapat mendiagnosis apakah saya menderita penyakit ginjal diabetik?",
    question_en: "Can KIDNOVA diagnose whether I have Diabetic Kidney Disease?",
    answer_id:
      "Tidak. KIDNOVA adalah platform pendamping kandidat terapi adjuvan dan skrining faktor risiko awal. Diagnosis DKD hanya bisa ditetapkan oleh dokter melalui tes laboratorium UACR dan eGFR.",
    answer_en:
      "No. KIDNOVA is an adjuvant companion and early risk screening platform. Only a physician can diagnose DKD using laboratory UACR and eGFR tests.",
  },
  {
    id: "faq-2",
    question_id: "Apakah saya boleh menghentikan obat diabetes atau hipertensi saat menggunakan oral film?",
    question_en:
      "Can I stop taking my diabetes or blood pressure medication while using the oral film?",
    answer_id:
      "Tidak boleh. Responsive oral film adalah kandidat terapi adjuvan (pendamping) dan TIDAK menggantikan obat diabetes, obat ginjal, ataupun kontrol dokter rutin.",
    answer_en:
      "No. The responsive oral film is an adjuvant candidate and does NOT replace prescribed diabetes medications, kidney therapies, or physician checkups.",
  },
  {
    id: "faq-3",
    question_id: "Apakah perubahan warna di menu Smart Screening berarti kondisi ginjal saya membaik atau memburuk?",
    question_en:
      "Does a color change in Smart Screening mean my kidney condition improved or worsened?",
    answer_id:
      "Belum tentu. Perubahan intensitas warna menunjukkan respons optik pada film berdasarkan kalibrasi prototype, dan belum divalidasi secara klinis sebagai penentu perbaikan fungsi ginjal maupun tingkat risiko DKD.",
    answer_en:
      "Not necessarily. Color intensity shifts reflect optical responses under prototype calibration and are NOT clinically validated to indicate kidney improvement or DKD disease staging.",
  },
  {
    id: "faq-4",
    question_id: "Bagaimana cara mengambil foto agar lolos pemeriksaan kualitas Smart Screening?",
    question_en: "How should I capture the photo so it passes Smart Screening quality checks?",
    answer_id:
      "Pastikan ruangan terang dengan cahaya merata tanpa flash langsung, posisikan area lidah/mulut tempat oral film ditempelkan tepat di dalam kotak panduan dari jarak 15-25 cm, dan tahan kamera agar tidak buram.",
    answer_en:
      "Use bright even room light without direct flash, align the tongue/mouth area where the oral film was placed inside the center guide box from 15-25 cm away, and hold steady.",
  },
];

export function evaluateRiskAssessment(answers: {
  diabetes_history: boolean;
  diabetes_duration_years: number;
  hypertension: boolean;
  family_kidney_history: boolean;
  prior_kidney_check: boolean;
  smoking_history: boolean;
  high_blood_sugar_uncontrolled: boolean;
}): {
  factor_count: number;
  risk_factors: string[];
  summary_tier: string;
  summary_id: string;
  summary_en: string;
  recommendations_id: string[];
  recommendations_en: string[];
  uacr_egfr_advised: boolean;
  non_diagnostic_notice_id: string;
  non_diagnostic_notice_en: string;
  is_simulation: boolean;
} {
  const factors: string[] = [];
  if (answers.diabetes_history) factors.push("diabetes_history");
  if (answers.diabetes_duration_years >= 5) factors.push("diabetes_duration_5y_plus");
  if (answers.hypertension) factors.push("hypertension");
  if (answers.family_kidney_history) factors.push("family_kidney_history");
  if (!answers.prior_kidney_check) factors.push("no_recent_uacr_egfr_check");
  if (answers.smoking_history) factors.push("smoking_history");
  if (answers.high_blood_sugar_uncontrolled) factors.push("suboptimal_glycemic_control");

  const count = factors.length;
  const summaryTier =
    count >= 4
      ? "Multiple Risk Factors Identified"
      : count >= 2
      ? "Moderate Risk Factor Presence"
      : "Baseline Monitoring";

  const summaryId =
    count >= 4
      ? `Teridentifikasi ${count} faktor risiko awal DKD. Ini BUKAN diagnosis penyakit ginjal, tetapi sangat disarankan untuk menjadwalkan pemeriksaan UACR dan eGFR di fasilitas kesehatan.`
      : count >= 2
      ? `Teridentifikasi ${count} faktor risiko awal. Tetap jaga kendali gula darah, tekanan darah, dan diskusikan jadwal cek UACR/eGFR berkala dengan dokter.`
      : `Teridentifikasi ${count} faktor risiko awal. Lanjutkan pola hidup sehat serta skrining tahunan sesuai anjuran tenaga medis.`;

  const summaryEn =
    count >= 4
      ? `${count} initial DKD risk factors noted. This is NOT a kidney disease diagnosis, but scheduling laboratory UACR and eGFR testing at a clinic is strongly recommended.`
      : count >= 2
      ? `${count} initial risk factors noted. Maintain blood glucose and blood pressure control and discuss periodic UACR/eGFR checks with your physician.`
      : `${count} initial risk factor(s) noted. Continue healthy habits and annual clinical screening as advised.`;

  const recommendationsId = [
    "Lakukan pemeriksaan laboratorium UACR (rasio albumin-kreatinin urin) dan eGFR (laju filtrasi glomerulus) di puskesmas, klinik, atau rumah sakit.",
    "Pertahankan kepatuhan obat diabetes dan hipertensi yang diresepkan dokter—oral film tidak menggantikan terapi medis.",
    "Catat jadwal kontrol dan pantau perkembangan tekanan darah serta kadar HbA1c secara berkala.",
  ];
  const recommendationsEn = [
    "Schedule laboratory UACR (urine albumin-to-creatinine ratio) and eGFR (estimated glomerular filtration rate) tests at a healthcare facility.",
    "Continue prescribed diabetes and blood pressure medications—the oral film does not replace clinical therapy.",
    "Track checkup schedules and monitor blood pressure and HbA1c levels regularly.",
  ];

  return {
    factor_count: count,
    risk_factors: factors,
    summary_tier: summaryTier,
    summary_id: summaryId,
    summary_en: summaryEn,
    recommendations_id: recommendationsId,
    recommendations_en: recommendationsEn,
    uacr_egfr_advised: count >= 2 || !answers.prior_kidney_check,
    non_diagnostic_notice_id: NON_DIAGNOSTIC_NOTICE_ID,
    non_diagnostic_notice_en: NON_DIAGNOSTIC_NOTICE_EN,
    is_simulation: false,
  };
}
