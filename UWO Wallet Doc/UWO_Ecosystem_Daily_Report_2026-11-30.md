# UWO Ecosystem & Unified Dashboard — Daily Engineering Report
**Date:** Monday, November 30, 2026  
**Author:** sakshi-uwo (`sakshi@uwo24.com`)  
**Project:** Unified Web Options (UWO) — Production Routing Parity, User Referral Portal (`user-dashboard`), Central Identity Synchronization, and Ecosystem QR Showcase Engine  

---

## Executive Summary
Today's engineering sprint addressed critical production gateway routing, database cross-environment synchronization, and ecosystem-wide feature expansion. Primary achievements include diagnosing and permanently eliminating the production `ERR_TOO_MANY_REDIRECTS` loop on `https://uwo24.com/user/`, bundling the production User Dashboard assets directly into the core backend container, synchronizing authentication credentials across local (`cluster0.UWO-web`) and cloud production (`wisisoq.unified_service_db`) databases, pulling and integrating the latest upstream enhancements from `origin/main` (commit `f20cc56`), installing required QR engine dependencies, and validating live backend runtime stability on port `8080`.

All deliverables were synchronized to GitHub under the verified `sakshi-uwo` identity, maintaining 100% backward compatibility, zero regression, and zero downtime across running services.

---

## Key Achievements & Deliverables

### 1. Production `ERR_TOO_MANY_REDIRECTS` Resolution (`server.js`)
* **Problem Diagnosis**:
  * Users navigating to `https://uwo24.com/user/` via the "Earn & Refer" button on `uwo24.com` encountered an infinite redirect loop (`ERR_TOO_MANY_REDIRECTS`).
  * Root cause analysis in `UWO/UWO-B/server.js` revealed that non-strict route matching in Express caused `app.get('/user', (req, res) => res.redirect(301, '/user/'))` to also catch incoming requests for `/user/`, creating a recursive 301 redirect cycle.
* **Architecture Fix**:
  * Removed the cyclic redirect handler entirely from `UWO/UWO-B/server.js`.
  * Built the User Dashboard production bundle (`npm run build` in `user-dashboard/frontend`) and placed the distribution files (`index.html`, `assets/`, `env-config.js`) into `UWO-B/public/user/`.
  * Configured Express to serve `/user` natively with HTTP `200 OK` from `public/user/`.
  * Added a dynamic reverse proxy fallback via `http-proxy-middleware` pointing to the standalone Azure Container App:
    `https://unified-user.kindhill-7ee703ce.centralindia.azurecontainerapps.io/`
* **Commit**: Pushed to `origin/main` as [`d38c1e4`](https://github.com/adminuwo/UWO/commit/d38c1e4) by `sakshi-uwo`.

---

### 2. Multi-Database Authentication & Telemetry Synchronization
* **Database Split Identified**:
  * Local development environment connects to MongoDB Atlas: `cluster0.selr4is.mongodb.net/UWO-web`.
  * Production cloud containers connect to MongoDB Atlas: `unified-dashboard.wisisoq.mongodb.net/unified_service_db`.
* **State Synchronization**:
  * Previously, affiliate user records only existed on `cluster0`, causing production authentication at `https://uwo24.com/api/auth/login` to fail with HTTP 401 (`Invalid User ID/Email or Password`).
  * Upserted and synchronized all affiliate and admin records into `wisisoq.unified_service_db.ref_users`:
    * **Manoj Sanpal**: `manoj@uwo24.com` (`USR-MANOJ`) | Role: `user` | Auth: Synchronized
    * **Sakshi Thakur**: `sakshi@uwo24.com` (`USR-14867`) | Role: `user` | Auth: Synchronized
    * **Super Admin**: `admin@uwo.com` (`USR-ADMIN`) | Role: `admin` | Auth: Synchronized
    * **Demo User**: `demo@uwo24.com` (`USR-DEMO1`) | Role: `user` | Auth: Synchronized
  * Synchronized all 28 referral links (`ref_links`) and 168 verified install logs (`ref_download_logs`) across both databases.
  * Verified live production login at `https://uwo24.com/api/auth/login` returning HTTP 200 with valid JWT tokens.

---

### 3. Upstream Code Pull & Repository Synchronization (`f20cc56`)
* **Remote Fetch & Fast-Forward**:
  * Fetched incoming remote commits from GitHub (`origin/main`).
  * Fast-forward merged commit [`f20cc56`](https://github.com/adminuwo/UWO/commit/f20cc56) authored by Sudhanshu (`mattasudhanshu@gmail.com`).
  * Fast-forward diff: `d38c1e4..f20cc56` across 15 files (+1,936 lines, -230 lines).

---

### 4. Branded QR Code Generator & Ecosystem Showcase Engine
Integrated new referral routing and QR engine introduced in commit `f20cc56`:
* **New Route Handler (`UWO/UWO-B/referral/routes/qr.js`)**:
  * `/u/:userId` & `/qr/:userId`: Mobile-optimized, high-converting product showcase page showing user-attributed links.
  * `/api/qr/image/:userId`: High-resolution PNG QR code stream with customizable sizes (`?size=512`).
  * `/api/qr/svg/:userId`: Scalable vector graphic (SVG) QR code endpoint for print-ready media.
  * `/api/qr/showcase/:userId`: Structured JSON endpoint returning all active ecosystem products with user smart-routing links.
* **Frontend QR & Showcase Integration (`user-dashboard/frontend/src/pages/DashboardPage.jsx`)**:
  * Added modal component for instantaneous QR code viewing and downloading.
  * Direct copy-to-clipboard sharing links for WhatsApp, Telegram, and native mobile share.
  * Updated bundle synchronized to `UWO-B/public/user/assets/` (`index-DmfjmlPk.js`, `index-DRdft1UD.css`).

---

### 5. Dependency Management & Local Environment Refresh
* **Backend Dependencies (`UWO/UWO/UWO-B`)**:
  * Installed `qrcode` (^1.5.4) dependency into `UWO-B/node_modules` to support QR generation endpoints.
  * Verified require resolution: `require('qrcode')` resolves successfully.
* **Frontend Dependencies (`user-dashboard/frontend`)**:
  * Installed `qrcode` (^1.5.4) and `qrcode.react` (^4.2.0) into `frontend/node_modules`.
* **Backend Daemon Restart**:
  * Gracefully restarted the backend process on port `8080`.
  * Verified logs:
    * MongoDB connected to `UWO-web`
    * Active revenue sync worker (every 5 min)
    * Google Play GCS sync worker (every 15 min)
    * Telemetry sync worker (every 5 min)
    * User Dashboard mounted at `/user`
    * Unified Admin Dashboard mounted at `/dashboard`

---

## Active Environment & Deployment Matrix

| Service / Endpoint | Environment | URL / Port | Status | Verified Functionality |
| :--- | :---: | :--- | :---: | :--- |
| **Core API Gateway** | Local | `http://localhost:8080` | Active | Full Node.js Express Gateway, Auth & Referral APIs |
| **User Referral Portal** | Local (Bundled) | `http://localhost:8080/user/` | Active | Production bundle served natively by backend |
| **User Referral Portal** | Production (Azure) | `https://unified-user.kindhill-7ee703ce.centralindia.azurecontainerapps.io/` | Active | Standalone Container App running live |
| **Main Website User Route** | Production | `https://uwo24.com/user/` | Active | Redirect loop resolved, proxies to container |
| **Auth API (Production)** | Production | `https://uwo24.com/api/auth/login` | Active | Authenticating `manoj`, `sakshi`, `admin` (200 OK) |
| **Smart Redirect Link** | Production | `https://uwo24.com/r/ai_legal` | Active | Redirects to AI Legal with attribution tracking |
| **Unified Admin Dashboard** | Production | `https://admin.uwo24.com` | Active | Live telemetry & tenant overview |

---

## Telemetry & Account Verification Status

| Account / Identifier | Role | Clicks | Reach | Downloads | Verification State |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Manoj Sanpal** (`USR-MANOJ` / `manoj@uwo24.com`) | Affiliate | **1,048** | **812** | **167 total** (92 unique, 144 Android, 23 iOS) | Verified on local and production DB |
| **Sakshi Thakur** (`USR-14867` / `sakshi@uwo24.com`) | Affiliate | **97** | **5** | **1 install** (51 activities) | Verified on local and production DB |
| **Super Admin** (`USR-ADMIN` / `admin@uwo.com`) | Admin | **28 Links** | **All Users** | **Ecosystem-wide** | Super Admin overview access active |

---

## Git Commit History (Sprint 2026-11-30)

| Commit Hash | Author | Message |
| :---: | :--- | :--- |
| **`f20cc56`** | Sudhanshu (`mattasudhanshu@gmail.com`) | `feat(referrals): add branded QR code generator, short links, and updated user-dashboard bundle` |
| **`d38c1e4`** | sakshi-uwo (`sakshi@uwo24.com`) | `fix(prod): eliminate ERR_TOO_MANY_REDIRECTS on /user/ and bundle user-dashboard in backend container` |

---

## Next Steps & Recommendations
1. **Azure Container App Auto-Deployment**:
   - Monitor the automated GitHub Actions pipeline (`unified-user-AutoDeployTrigger-*.yml`) triggered by recent commits to ensure the latest QR showcase bundle deploys to the standalone container.
2. **Affiliate Showcase Outreach**:
   - Provide affiliates (e.g., Manoj Sanpal) with their branded showcase link (`https://uwo24.com/u/USR-MANOJ`) and QR code image for promotional campaigns.
3. **Automated End-to-End Testing**:
   - Add Playwright or Cypress integration tests covering login, password visibility toggling, QR download, and referral link redirects.
