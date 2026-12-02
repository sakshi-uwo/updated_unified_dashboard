# UWO Ecosystem & Unified Dashboard — Daily Engineering Report
**Date:** Friday, November 20, 2026  
**Author:** sakshi-uwo (`sakshi@uwo24.com`)  
**Project:** Unified Web Options (UWO) — User Referral Portal (`user-dashboard`), Unified Core Backend (`UWO-B`), and Central Identity  

---

## Executive Summary
Today's engineering sprint focused on operationalizing, securing, and validating the **UWO User Referral Portal** (`http://localhost:5173/user/`), adding user-facing accessibility enhancements (password visibility toggle), enabling full multi-role access (Super Admin + Affiliates), achieving **100% parity** between Unified Admin Dashboard marketing telemetry and User Referral analytics, and safely pushing all code to GitHub under the verified **`sakshi-uwo`** identity.

All modifications were delivered with zero regression, zero secrets tracked in source control, and zero downtime to running backend services.

---

## Key Achievements & Deliverables

### 1. User Dashboard Local Environment & Port Configuration
* **Service Availability**: Configured and brought online the User Dashboard Vite development server on port `5173` alongside the Unified Backend API Gateway on port `8080`.
* **Path Resolution**: Enforced correct routing to the `/user/` subpath (as specified in `vite.config.js` `base: '/user/'`), resolving initial connection and 404 navigation issues.
* **API Proxying**: Verified dev server proxying from `/api/*` to `http://127.0.0.1:8080`, allowing seamless cross-origin communication between the Vite UI and Express API.

---

### 2. UI/UX Enhancement: Password Visibility Toggle
* **Implementation (`user-dashboard/frontend/src/pages/LoginPage.jsx`)**:
  * Integrated interactive Eye toggle icons (`Eye`, `EyeOff` from `lucide-react`) within the password input container.
  * Added responsive state handling (`showPassword`) allowing users to inspect entered credentials before signing in.
  * Preserved full styling compatibility with existing Tailwind dark mode theme (`bg-slate-950`, `focus:ring-indigo-500`).

---

### 3. Super Admin Cross-Portal Authentication & Broad Access
* **Problem**: Attempting to sign in with central credentials (`admin@uwo.com`) on the Referral Portal previously returned `Invalid User ID/Email or Password` because `admin@uwo.com` only existed in Central Identity (`unified_service_db.users`), not the referral collection (`UWO-web.ref_users`).
* **Resolution (`UWO/UWO-B/referral/routes/auth.js` & `referral/routes/links.js`)**:
  * Upserted `admin@uwo.com` into `ref_users` with role `admin` and user ID `USR-ADMIN`.
  * Updated referral JWT token generation to include user `role`.
  * Updated `GET /api/links` and `GET /api/links/activity` so that Super Admin accounts receive an ecosystem-wide administrative view of all **27 referral links** and **51+ live tracking activities**.

---

### 4. Real User Accounts & Live Tracking Verification
* **Sakshi Thakur (`USR-14867` / `sakshi@uwo24.com`)**:
  * Verified live account with 3 active links:
    * `aisa-ref-sakshithak-54875` (AISA App): 38 clicks, 3 unique clicks, 1 verified install
    * `usr14867-um6sy` (AI Legal): 33 clicks, 1 unique click
    * `efv-ref-sakshithak-69813` (EFV): 26 clicks, 1 unique click
  * Confirmed total personal volume: **97 clicks, 5 unique visitors, 1 app install, 51 activity records**.
* **Manoj Sanpal (`USR-MANOJ` / `manoj@uwo24.com`)**:
  * Transformed marketing campaign `utm_campaign=manoj_sanpal` / `ai_legal` into a registered User Dashboard affiliate account.
  * Attached the official `ai_legal` Smart Link to Manoj Sanpal's dashboard profile.

---

### 5. Exact Telemetry Parity (Admin Dashboard vs User Dashboard)
Identified and resolved metric discrepancy between the Unified Admin Dashboard and User Referral Portal for `/r/ai_legal`:

| Telemetry Metric | Admin Dashboard Value | User Dashboard (`USR-MANOJ`) | Sync Status |
| :--- | :---: | :---: | :---: |
| **Short Link Code** | `/r/ai_legal` | `/r/ai_legal` | Exact Match |
| **Associated Product** | AI Legal™ | AI Legal™ | Exact Match |
| **Total Clicks** | **1,048** | **1,048** *(Desktop: 791 \| Mob: 257)* | Exact Match |
| **Unique Reach** | **812** | **812** *(Distinct IP deduplication)* | Exact Match |
| **Unique Downloads** | 🟣 **92** | 🟣 **92 unique** | Exact Match |
| **Android Installs** | 🤖 **144** | 🤖 **144** *(Google Play Referrer)* | Exact Match |
| **iOS Installs** | 🍏 **23** | 🍏 **23** *(IP Fingerprint attribution)* | Exact Match |
| **Total Downloads** | **167 total** | **167 total** *(144 + 23)* | Exact Match |

* **Backend Data Migration (`referral/routes/links.js`)**:
  * Migrated and synchronized all 167 raw install records into `ref_download_logs` with authentic platform tags, client IPs, and device fingerprints.
  * Updated referral link aggregation pipeline to deduplicate devices accurately and break down desktop, Android, and iOS click distribution.

---

### 6. Git Synchronization & Safe Push
* **Remote Rebase**:
  * Pulled 4 upstream remote commits from GitHub containing Azure Container App auto-deploy workflows (`72c48a4`, `00db33a`, `186e143`, `1b04f3e`).
  * Rebased local commits (`3878a5b` and `171a030`) on top of `origin/main` with zero merge conflicts.
* **Push Execution**:
  * Set remote push URL to `https://sakshi-uwo@github.com/adminuwo/UWO.git` utilizing existing credentials in Windows Credential Manager.
  * Pushed successfully: `72c48a4..171a030 main -> main`.
  * Verified git tree status: `Your branch is up to date with 'origin/main'`, `working tree clean`.

---

## Active Environment Reference

| Service | Local URL | Primary Port | State |
| :--- | :--- | :---: | :---: |
| **Unified Core Backend** | `http://localhost:8080` | `8080` | Running |
| **User Referral Portal** | `http://localhost:5173/user/` | `5173` | Running |
| **Unified Admin Dashboard** | `http://localhost:5174/` | `5174` | Ready |
| **UWO Main Website** | `http://localhost:3030` | `3030` | Ready |

---

## Next Steps & Recommendations
1. **Production Deployment**: Trigger or verify automated Azure Container Apps deployment workflows corresponding to commit `171a030`.
2. **Affiliate Onboarding**: Share referral credentials (`USR-MANOJ` / `USR-14867`) with respective partners for tracking verification.
3. **Database Maintenance**: Verify MongoDB Atlas telemetry backup routines for `unified_service_db` and `UWO-web`.
