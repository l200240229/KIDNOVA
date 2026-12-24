from __future__ import annotations

from typing import Any

from fastapi import APIRouter

router = APIRouter(prefix="/education", tags=["education"])

EDUCATION_ARTICLES: list[dict[str, Any]] = [
    {
        "slug": "what-is-dkd",
        "category": "clinical_basics",
        "read_minutes": 4,
        "title_id": "Memahami Diabetic Kidney Disease (DKD)",
        "title_en": "Understanding Diabetic Kidney Disease (DKD)",
        "summary_id": "Bagaimana kadar gula darah tinggi jangka panjang memengaruhi pembuluh darah halus penyaring di ginjal.",
        "summary_en": "How long-term high blood glucose affects tiny filtering blood vessels in the kidneys.",
        "key_points_id": [
            "DKD adalah gangguan ginjal yang berkembang secara bertahap pada sebagian penyandang diabetes tipe 1 maupun tipe 2.",
            "Tahap awal sering kali tidak bergejala, sehingga pemeriksaan rutin sangat penting.",
            "Glukosa berlebih memicu stres oksidatif dan pembentukan AGEs (Advanced Glycation End-products) pada glomerulus.",
        ],
        "key_points_en": [
            "DKD is a gradual kidney complication affecting people living with type 1 or type 2 diabetes.",
            "Early stages rarely cause noticeable symptoms, making routine clinical screening vital.",
            "Excess glucose triggers oxidative stress and AGEs (Advanced Glycation End-products) in the glomerulus.",
        ],
        "body_id": (
            "Ginjal memiliki jutaan unit penyaring mikroskopis bernama nefron dan glomerulus. Pada kondisi diabetes "
            "yang berlangsung lama, kelebihan glukosa darah mempercepat stres oksidatif dan glikasi protein, sehingga "
            "dinding penyaring ginjal menebal dan mengalami kebocoran protein albumin ke urin."
        ),
        "body_en": (
            "The kidneys contain millions of microscopic filtering units called nephrons and glomeruli. During prolonged "
            "diabetes, excess blood glucose accelerates oxidative stress and protein glycation, gradually stressing the "
            "filtration barrier and allowing albumin protein to leak into urine."
        ),
    },
    {
        "slug": "dkd-risk-factors",
        "category": "clinical_basics",
        "read_minutes": 3,
        "title_id": "Faktor Risiko DKD yang Perlu Dikenali Sejak Dini",
        "title_en": "Key DKD Risk Factors to Recognize Early",
        "summary_id": "Kombinasi durasi diabetes, tekanan darah tinggi, dan riwayat keluarga memengaruhi risiko gangguan ginjal.",
        "summary_en": "How diabetes duration, high blood pressure, and family history shape kidney risk.",
        "key_points_id": [
            "Durasi diabetes lebih dari 5 tahun dengan HbA1c belum terkontrol.",
            "Tekanan darah tinggi (hipertensi) yang memberi tekanan mekanis pada glomerulus.",
            "Riwayat keluarga penyakit ginjal kronis, kebiasaan merokok, serta kurangnya skrining berkala.",
        ],
        "key_points_en": [
            "Diabetes duration over 5 years with suboptimal HbA1c control.",
            "Hypertension adding mechanical pressure to glomerular capillaries.",
            "Family history of chronic kidney disease, smoking, and missed periodic screening.",
        ],
        "body_id": (
            "Mengenali faktor risiko membantu Anda dan dokter menyusun langkah pencegahan sejak dini. Mengendalikan "
            "gula darah dan tekanan darah adalah dua pilar utama yang terbukti melindungi laju penurunan fungsi ginjal."
        ),
        "body_en": (
            "Recognizing risk factors early helps you and your physician plan preventive care. Controlling blood sugar "
            "and blood pressure remain the two cornerstone pillars shown to protect kidney function."
        ),
    },
    {
        "slug": "dkd-uacr-egfr",
        "category": "screening_labs",
        "read_minutes": 4,
        "title_id": "Mengapa Pemeriksaan UACR dan eGFR Penting untuk Penyandang Diabetes?",
        "title_en": "Why UACR and eGFR Tests Matter for People with Diabetes",
        "summary_id": "Memahami dua pemeriksaan laboratorium standar untuk mendeteksi gangguan ginjal lebih dini.",
        "summary_en": "Understanding the two standard laboratory tests used for early kidney screening.",
        "key_points_id": [
            "UACR (Urine Albumin-to-Creatinine Ratio): mengukur kebocoran protein albumin dalam sampel urin.",
            "eGFR (Estimated Glomerular Filtration Rate): menilai kemampuan penyaringan ginjal dari kadar kreatinin darah.",
            "Aplikasi digital hanya mendampingi pemantauan—diagnosis DKD hanya dapat ditegakkan oleh dokter berdasarkan tes lab ini.",
        ],
        "key_points_en": [
            "UACR (Urine Albumin-to-Creatinine Ratio): measures albumin protein leakage in a urine sample.",
            "eGFR (Estimated Glomerular Filtration Rate): estimates kidney filtering capacity from blood creatinine.",
            "Digital tools only support monitoring—only a physician can diagnose DKD using these lab tests.",
        ],
        "body_id": (
            "Kementerian kesehatan dan panduan diabetes internasional merekomendasikan penyandang diabetes tipe 2 "
            "memeriksakan UACR dan eGFR setidaknya satu kali setiap tahun. Kedua tes ini saling melengkapi karena "
            "albuminuria sering muncul bahkan sebelum eGFR turun."
        ),
        "body_en": (
            "International diabetes guidelines recommend annual UACR and eGFR checks for people with type 2 diabetes. "
            "The two tests complement each other because albuminuria can appear before eGFR declines."
        ),
    },
    {
        "slug": "kidney-lifestyle",
        "category": "daily_care",
        "read_minutes": 4,
        "title_id": "Pola Makan, Aktivitas Fisik, dan Kendali Gula Darah untuk Ginjal Sehat",
        "title_en": "Nutrition, Physical Activity, and Glycemic Control for Kidney Health",
        "summary_id": "Langkah praktis sehari-hari yang aman bagi penyandang diabetes untuk menjaga kesehatan ginjal.",
        "summary_en": "Practical daily habits for people with diabetes to help protect kidney health.",
        "key_points_id": [
            "Batasi natrium/garam (< 2.000 mg natrium per hari) dan hindari makanan ultra-proses tinggi fosfat/garam.",
            "Pilih karbohidrat kompleks tinggi serat untuk menghindari lonjakan gula darah pasca makan.",
            "Aktivitas fisik intensitas sedang minimal 150 menit/minggu (misal jalan cepat) dan hindari obat pereda nyeri NSAID tanpa resep dokter.",
        ],
        "key_points_en": [
            "Limit sodium intake and avoid ultra-processed foods high in hidden salt and phosphate.",
            "Choose high-fiber complex carbohydrates to blunt post-meal blood sugar spikes.",
            "Aim for 150 minutes/week of moderate physical activity (such as brisk walking) and avoid unprescribed NSAID painkillers.",
        ],
        "body_id": (
            "Menjaga ginjal dimulai dari kebiasaan harian: hidrasi cukup sesuai anjuran dokter, kepatuhan minum obat "
            "diabetes dan hipertensi, serta memantau tekanan darah dan kadar glukosa secara konsisten."
        ),
        "body_en": (
            "Protecting your kidneys starts with daily consistency: balanced hydration per medical advice, adherence "
            "to prescribed diabetes and blood pressure therapy, and regular blood sugar monitoring."
        ),
    },
    {
        "slug": "product-science-aunps",
        "category": "product_science",
        "read_minutes": 5,
        "title_id": "Sains Produk: Green-Synthesis AuNPs dari Moringa oleifera & Curcuma longa",
        "title_en": "Product Science: Green-Synthesis AuNPs from Moringa oleifera & Curcuma longa",
        "summary_id": "Bagaimana kandidat oral film menggabungkan potensi antioksidan, antiglikasi, dan respons kolorimetri.",
        "summary_en": "How the oral film candidate combines antioxidant, antiglycation, and colorimetric responsiveness.",
        "key_points_id": [
            "Green Synthesis: menggunakan fitokimia alami daun kelor (Moringa oleifera) dan rimpang kunyit (Curcuma longa) untuk mereduksi ion emas (HAuCl4) menjadi Gold Nanoparticles (AuNPs) tanpa bahan kimia toksik.",
            "Aktivitas Antioksidan & Antiglikasi: kandidat adjuvan dirancang untuk membantu meredam spesies oksigen reaktif (ROS) dan pembentukan AGEs pada lingkungan hiperglikemia.",
            "Respons Kolorimetri: perubahan jarak/agregasi nanopartikel emas menggeser spektrum Surface Plasmon Resonance (SPR) sehingga menghasilkan variasi warna yang dapat dibaca secara digital via OpenCV.",
        ],
        "key_points_en": [
            "Green Synthesis: uses natural phytochemicals from Moringa oleifera leaves and Curcuma longa rhizomes to reduce gold ions into Gold Nanoparticles (AuNPs) without harsh toxic reagents.",
            "Antioxidant & Antiglycation Potential: adjuvant candidate designed to help scavenge reactive oxygen species (ROS) and inhibit AGEs formation.",
            "Colorimetric Response: shifts in AuNP surface plasmon resonance (SPR) create measurable optical color shifts captured digitally with OpenCV.",
        ],
        "body_id": (
            "Responsive Oral Film dalam ekosistem KIDNOVA merupakan inovasi kandidat terapi adjuvan berbentuk "
            "lembaran tipis cepat-larut di mukosa mulut. Penting dicatat bahwa aplikasi ini bersifat pendamping riset "
            "dan edukasi—hubungan antara respons kolorimetri film dengan biomarker ginjal klinis masih memerlukan validasi penelitian lanjutan."
        ),
        "body_en": (
            "The Responsive Oral Film in KIDNOVA is a thin, fast-dissolving mucosal adjuvant candidate. "
            "Importantly, it remains an investigational companion platform—direct correlation between film colorimetric "
            "response and clinical kidney biomarkers requires further controlled validation."
        ),
    },
    {
        "slug": "product-science-oral-film-mechanism",
        "category": "product_science",
        "read_minutes": 4,
        "title_id": "Sains Produk: Mekanisme Penghantaran Bukal & Analisis Citra CIELAB",
        "title_en": "Product Science: Buccal Film Delivery & CIELAB Digital Colorimetry",
        "summary_id": "Mengapa sediaan oral film mukoadhesif dan ruang warna CIELAB dipilih untuk pemantauan digital.",
        "summary_en": "Why mucoadhesive oral films and CIELAB color space are paired for digital monitoring.",
        "key_points_id": [
            "Film tipis mukoadhesif melekat pada rongga mulut yang kaya pembuluh kapiler sehingga mudah digunakan pasien.",
            "Ruang warna CIELAB (L*, a*, b*) dipilih karena lebih mendekati persepsi warna manusia dan lebih stabil dalam mengukur ΔE dibanding RGB mentah.",
            "Pemeriksaan kualitas citra (ketajaman, pencahayaan, ROI) dilakukan lebih dulu agar pantulan cahaya tidak mengaburkan pembacaan.",
        ],
        "key_points_en": [
            "Thin mucoadhesive films adhere gently to oral mucosa for convenient patient administration.",
            "CIELAB (L*, a*, b*) space models perceptual color differences (ΔE) more reliably than raw RGB alone.",
            "Pre-analysis image quality gates (sharpness, exposure, ROI alignment) protect readout reliability.",
        ],
        "body_id": (
            "Dengan menyatukan protokol penggunaan oral film dan pembacaan citra terstandar, pasien dapat memantau "
            "rutinitas pendampingan terapi secara rapi sementara tim peneliti mengumpulkan parameter kolorimetri yang konsisten."
        ),
        "body_en": (
            "By unifying protocol-guided film logging with standardized image quality checks, patients keep reliable "
            "adherence journals while researchers observe consistent colorimetric data."
        ),
    },
]

FAQ_ITEMS: list[dict[str, str]] = [
    {
        "id": "faq-1",
        "question_id": "Apakah KIDNOVA dapat mendiagnosis apakah saya menderita penyakit ginjal diabetik?",
        "question_en": "Can KIDNOVA diagnose whether I have Diabetic Kidney Disease?",
        "answer_id": "Tidak. KIDNOVA adalah platform pendamping kandidat terapi adjuvan dan skrining faktor risiko awal. Diagnosis DKD hanya bisa ditetapkan oleh dokter melalui tes laboratorium UACR dan eGFR.",
        "answer_en": "No. KIDNOVA is an adjuvant companion and early risk screening platform. Only a physician can diagnose DKD using laboratory UACR and eGFR tests.",
    },
    {
        "id": "faq-2",
        "question_id": "Apakah saya boleh menghentikan obat diabetes atau hipertensi saat menggunakan oral film?",
        "question_en": "Can I stop taking my diabetes or blood pressure medication while using the oral film?",
        "answer_id": "Tidak boleh. Responsive oral film adalah kandidat terapi adjuvan (pendamping) dan TIDAK menggantikan obat diabetes, obat ginjal, ataupun kontrol dokter rutin.",
        "answer_en": "No. The responsive oral film is an adjuvant candidate and does NOT replace prescribed diabetes medications, kidney therapies, or physician checkups.",
    },
    {
        "id": "faq-3",
        "question_id": "Apakah perubahan warna di menu Smart Screening berarti kondisi ginjal saya membaik atau memburuk?",
        "question_en": "Does a color change in Smart Screening mean my kidney condition improved or worsened?",
        "answer_id": "Belum tentu. Perubahan intensitas warna menunjukkan respons optik pada film berdasarkan kalibrasi prototype, dan belum divalidasi secara klinis sebagai penentu perbaikan fungsi ginjal maupun tingkat risiko DKD.",
        "answer_en": "Not necessarily. Color intensity shifts reflect optical responses under prototype calibration and are NOT clinically validated to indicate kidney improvement or DKD disease staging.",
    },
    {
        "id": "faq-4",
        "question_id": "Bagaimana cara mengambil foto oral film agar lolos pemeriksaan kualitas Smart Screening?",
        "question_en": "How should I capture the oral film photo so it passes Smart Screening quality checks?",
        "answer_id": "Letakkan oral film di atas latar putih bersih yang tidak mengkilap, gunakan cahaya ruangan merata tanpa flash langsung, dan posisikan strip tepat di tengah panduan kamera dari jarak sekitar 15-20 cm.",
        "answer_en": "Place the film on a clean matte white background under even room light without direct flash, and center the strip inside the guide frame from ~15-20 cm away.",
    },
]


@router.get("")
def get_education_hub() -> dict[str, Any]:
    return {
        "articles": EDUCATION_ARTICLES,
        "faqs": FAQ_ITEMS,
        "medical_disclaimer_id": (
            "Konten edukasi ini ditujukan untuk literasi kesehatan masyarakat dan pengenalan sains produk, "
            "bukan pengganti konsultasi medis profesional."
        ),
        "medical_disclaimer_en": (
            "This educational content is intended for health literacy and product science overview, "
            "not a substitute for professional medical advice."
        ),
    }
