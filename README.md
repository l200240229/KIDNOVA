# KIDNOVA

**Responsive Oral Film, Protect Your Kidney**

KIDNOVA is an integrated digital healthcare companion platform for the **Responsive Oral Film** based on **Green-Synthesis Gold Nanoparticles (AuNPs)** from *Moringa oleifera* and *Curcuma longa*.

> **Scientific & Medical Notice:** KIDNOVA is an adjuvant therapy companion and early screening platform. It is **not** a DKD diagnostic device, does not claim to cure or treat DKD, and does not replace prescribed diabetes medications, kidney therapies, or clinical **UACR** & **eGFR** laboratory tests.

## Architecture

- **Frontend (`frontend/`)**: Next.js App Router, TypeScript, Tailwind CSS v4, custom SVG anatomical kidney & oral film illustrations, interactive accessible SVG charts, bilingual (`ID` default / `EN` toggle).
- **Backend (`backend/`)**: Python FastAPI, SQLAlchemy 2.0, Pydantic v2, OpenCV (`opencv-python` + `numpy`) for pre-analysis image quality gates (Laplacian sharpness, exposure/luminance, ROI detection) and colorimetric extraction (`RGB`, `HSV`, `CIELAB`, `CIEDE2000`), JWT authentication, and Fernet encryption at rest for sensitive health records.
- **Database**: PostgreSQL 18 (`localhost:5432`) with isolated domain tables:
  1. `users`, `user_profiles`, `user_consent_settings`
  2. `oral_film_protocols`, `oral_film_logs`
  3. `colorimetric_calibrations`, `colorimetric_analyses`
  4. `risk_assessments`
  5. `notifications`

## Local Setup (PostgreSQL 18 + FastAPI + Next.js)

### 1. Backend & PostgreSQL
1. Copy `backend/.env.example` to `backend/.env` and set your PostgreSQL password in `DATABASE_URL`, plus strong `JWT_SECRET_KEY` and `DATA_ENCRYPTION_KEY`.
2. Run the PostgreSQL setup script from `backend/`:
   ```powershell
   .\scripts\setup_postgres.ps1
   ```
3. Start the FastAPI server:
   ```powershell
   cd backend
   .\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000
   ```

### 2. Frontend
```powershell
cd frontend
npm install
npm run build
npm run start
```
Open `http://127.0.0.1:3000`.

## Automated Testing

- **Backend `pytest` suite** (auth, encryption at rest, user isolation, protocol adherence, OpenCV quality gates & colorimetry, progress/profile/export):
  ```powershell
  cd backend
  .\.venv\Scripts\python.exe -m pytest -v
  ```
- **Frontend unit tests & build checks**:
  ```powershell
  cd frontend
  npm run typecheck
  npm run lint
  npm test
  npm run build
  ```
- **End-to-End Playwright tests** (against live FastAPI + Next.js):
  ```powershell
  cd frontend
  npm run test:e2e
  ```
