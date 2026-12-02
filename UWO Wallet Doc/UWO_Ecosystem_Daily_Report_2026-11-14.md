# UWO Ecosystem & Unified Dashboard — Daily Engineering Report
**Date:** Saturday, November 14, 2026  
**Project:** Unified Web Options (UWO) — Core Backend (`UWO-B`), Main Website (`UWO-F`), User Referral Portal, and Unified Admin Dashboard  

---

## Executive Summary
Today's work focused on preparing the complete **4-service UWO local & production-ready workspace** for execution, resolving environment and port mismatches across services, fixing an unreachable environment variable bug in the **Unified Dashboard API client**, and eliminating **MongoDB Atlas authentication (`bad auth`) failures** that blocked Unified Platform Admin sign-in and automated telemetry/subscription sync workers.

All four web services (`UWO-B`, `UWO-F`, `user-dashboard`, and `Unified-Dashboard`) now build cleanly with zero errors, align on backend port `8080`, and connect to live `UWO-web`, `AISA`, and `unified_service_db` databases on MongoDB Atlas.

---

## Key Achievements & Fixes Delivered

### 1. Multi-Service Workspace Provisioning & Production Builds
* **Dependency Installation**: Installed and audited npm packages across all four active services:
  * `UWO/UWO/UWO-B` — Express 5 Core API Gateway, Telemetry, Referral, and Wallet Engine
  * `UWO/UWO/UWO-F` — Main UWO Website (React 19 + Vite 6)
  * `UWO/user-dashboard/frontend` — Smart Referral & Attribution Portal (React 18 + Vite 5)
  * `UWO/Unified-Dashboard/frontend` — Unified Admin & Analytics Portal (React 18 + Vite 5)
* **Workspace Root Orchestration**: Created workspace-root `package.json` so `npm run dev`, `npm start`, and individual `dev:*` scripts run directly from `unified-dashboard`.
* **Static Bundle Compilation**: Built production `dist/` bundles for all three frontends (`0` errors), enabling `UWO-B` to serve `/`, `/user/`, and `/dashboard/` natively alongside standalone Vite dev servers.

---

### 2. Port Alignment & Dev Launcher Standardization
* **Backend Gateway Port Fix**: Updated `PORT=8085` → `PORT=8080` in `UWO/UWO/UWO-B/.env` to match all frontend API configurations and Vite proxies.
* **User Dashboard Environment**: Created `UWO/user-dashboard/frontend/.env` (`VITE_API_BASE_URL=http://localhost:8080`).
* **Dev Launcher Scripts**: Standardized port and route reporting (`http://localhost:3030` for `UWO-F` and `http://localhost:5173/user/` for User Dashboard) across `run-dev.ps1`, `run-dev.bat`, and `run-dev.sh`.

---

### 3. Unified Dashboard `VITE_API_URL` Resolution Fix
* **Issue**: Requests from `http://localhost:5174` (such as `POST /api/admin/login`) were sent to `http://localhost:5174/api/admin/login` instead of honoring `VITE_API_URL=http://127.0.0.1:8080` in `UWO/Unified-Dashboard/frontend/.env`.
* **Root Cause**: In `UWO/Unified-Dashboard/frontend/src/config/api.js`, an early `if (typeof window !== 'undefined')` check returned `window.location.origin` before `import.meta.env.VITE_API_URL` could be evaluated.
* **Resolution**: Refactored `resolveBaseUrl()` in `api.js` to prioritize `window.__ENV__` and `VITE_API_URL` / `VITE_API_BASE_URL` first, then rebuilt the Unified Dashboard bundle.

---

### 4. MongoDB Atlas `bad auth` Recovery (Admin Login & Sync Workers)
* **Issue**:
  * Signing into Unified Platform Admin (`http://localhost:5174`) returned `500 Internal Server Error` with `bad auth : authentication failed`.
  * Backend console logged recurring errors in `SubscriptionSyncService` and `TelemetrySyncService` (`Sync error: bad auth : authentication failed`).
* **Root Cause**: `getUnifiedDb()` in `UWO/UWO/UWO-B/unified_routes/db.js` was connecting to a stale `unified-dashboard.wisisoq.mongodb.net` URI whose `admin_db_user` credentials were no longer valid.
* **Resolution**:
  * Verified against the active primary cluster (`cluster0.selr4is.mongodb.net`) that `unified_service_db`, `AISA`, and `UWO-web` are all hosted and active on `cluster0`.
  * Updated `UNIFIED_MONGODB_URI` and `MONGODB_URL` in `UWO/UWO/UWO-B/.env` to point to `cluster0.selr4is.mongodb.net/unified_service_db`, resolving both Admin Portal sign-in and background sync services (`SubscriptionSyncService`, `TelemetrySyncService`, and `RevenueSyncService`).

---

## Local Service Matrix

| Service | Directory | Local URL | Status |
| :--- | :--- | :--- | :--- |
| **Unified Backend (`UWO-B`)** | `UWO/UWO/UWO-B` | `http://localhost:8080` | Verified (`200 OK` + MongoDB Connected) |
| **Main Website (`UWO-F`)** | `UWO/UWO/UWO-F` | `http://localhost:3030` | Built (`dist/` ready, `0` errors) |
| **User Referral Dashboard** | `UWO/user-dashboard/frontend` | `http://localhost:5173/user/` | Built (`dist/` ready, `0` errors) |
| **Unified Admin Dashboard** | `UWO/Unified-Dashboard/frontend` | `http://localhost:5174` | Built (`dist/` ready, `0` errors) |

---

## Open Items & Next Steps
1. **Refresh Neon PostgreSQL Password (`DATABASE_URL`)**: Update `DATABASE_URL` and `DATABASE_DIRECT_URL` in `UWO/UWO/UWO-B/.env` (`neondb_owner` currently returns `28P01` auth failure) before running `/api/v1` wallet ledger migrations (`node UWO/UWO/UWO-B/wallet/db/migrate.js up`).
2. **Optional Cloud Telemetry Keys**: Place local service account keys in `UWO/UWO/UWO-B/keys/` (`firebase-service-account.json` and `AuthKey_3Y6TX36TRG.p8`) if testing live GA4/App Store Connect ingestion locally.
3. **Commit Code Improvements**: Stage and commit the non-secret updates (`Unified-Dashboard/frontend/src/config/api.js`, `run-dev.ps1`, `run-dev.bat`, `run-dev.sh`, and root `package.json`).

