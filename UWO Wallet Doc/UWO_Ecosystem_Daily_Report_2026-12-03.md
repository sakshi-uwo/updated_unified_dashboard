# UWO Ecosystem & Unified Dashboard — Daily Engineering Report
**Date:** Thursday, December 3, 2026 (End-of-Day Update — 17:17 IST)  
**Author:** sakshi-uwo (`sakshi@uwo24.com`)  
**Project:** Unified Web Options (UWO) — Unified Admin Dashboard (`Unified-Dashboard`), Unified Core Backend (`UWO-B`), Multi-App Live Telemetry Engine

---

## Executive Summary
Today's engineering sprint focused on **pulling and stabilizing upstream dashboard optimizations (`dd15921`)**, **removing the Chat Tracking UI module cleanly**, **restoring and upgrading live multi-app telemetry (`First Feature Use`, `Paid Page Visits`, `Conversations`)**, **making Paid Page Visit analytics readable with unique visitor deduplication**, and **auditing and implementing strict `Signed-In Users (App & Web)` telemetry without showing false data**.

After pulling upstream commit `dd15921` (`perf(dashboard): add code splitting, lazy-loaded tabs, and request caching`), a merge conflict in `UWO/UWO-B/unified_routes/admin.js` coupled with aggressive `localStorage` caching in `Overview.jsx` caused `First Feature Use`, `Paid Page Visits`, and `Conversations` to revert to `0 / Not Connected`. Both backend aggregations and frontend cache self-healing were fixed, `Overall Registered` labels were corrected to `Overall Installs` / `Overall Views`, and strict `user_signed_in` tracking (`schema_version: 5`) was wired across `telemetry.js`, `admin.js`, and `Overview.jsx`. Verified end-to-end against live `unified_service_db` on port `8080` and built cleanly with Vite (`56` modules).

---

## Key Achievements & Deliverables

### 1. Upstream Pull & Code-Splitting Sync (`dd15921`)
* Pulled `origin/main` commit `dd15921` (`perf(dashboard): add code splitting, lazy-loaded tabs, and request caching`), bringing in React lazy-loaded tabs, Vite vendor chunking (`vite.config.js`), `dashboardCache.js` (`uwo_dash_cache_v1:*` + 30-minute silent auto-refresh), `dashboard_snapshots`, and compound MongoDB index initialization (`ensureTelemetryIndexes`).

---

### 2. Chat Tracking UI Removal (Zero Impact on Token Telemetry)
* **Files Updated**:
  * `Unified-Dashboard/frontend/src/components/Sidebar.jsx`: Removed `Chat Tracking` navigation item (`chat_tracking`).
  * `Unified-Dashboard/frontend/src/App.jsx`: Removed `ChatTrackingTab` lazy import, `tabTitles.chat_tracking`, and tab render.
  * `Unified-Dashboard/frontend/src/components/ChatTrackingTab.jsx`: Deleted component file.
  * `Unified-Dashboard/frontend/src/index.css`: Removed unused `.chat-app-pills` rules.
* **Verification & Preservation**:
  * Confirmed zero remaining references to `ChatTrackingTab`, `chat_tracking`, `Chat Tracking`, or `chat-app-pills` inside `Unified-Dashboard/`.
  * Preserved `UWO/UWO-B/unified_routes/telemetry.js` (`GET /api/telemetry/overview`, `POST /api/telemetry/event`, `/download`, `/chat`) and the `AI Tokens Consumed` card (`9,558,874` tokens) in `Overview.jsx`.

---

### 3. Live Telemetry Recovery & Cache Self-Healing (`admin.js` & `Overview.jsx`)
* **Root Causes Resolved**:
  1. Restored `telemetry_events` (`first_feature_use`, `paid_page_visit`, `conversation_started`), `chat_tracking` unique `session_id` counts, and breakdown maps (`features`, `pages`, `types`) overwritten during `dd15921`'s conflict resolution in `computeTenantMetrics()`.
  2. Restored the missing fallback return at the end of `GET /api/admin/tenant-metrics` (which left `?force=true` and cold-start requests hanging) and added `dashboard_snapshots` cache invalidation inside `invalidateTenantMetricsCache()`.
  3. Updated `Overview.jsx` cache checks (`useEffect`) so expired (`>= 30m`) or older-schema `localStorage` entries auto-refresh transparently on load while preserving 0ms cache-first renders for valid snapshots.

---

### 4. Paid Page Visits Clarity & Unique Visitor Deduplication
* **Backend (`UWO/UWO-B/unified_routes/admin.js`)**:
  * Added `unique_users_today` and `unique_users_overall` to `paid_page_visit` and each route in `paid_page_visit.pages[]` (deduplicated by non-guest `user_id`, then `session_id`, then `ip`).
* **Frontend (`Unified-Dashboard/frontend/src/components/Overview.jsx`)**:
  * Updated the **Paid Page Visits** card into a two-column view showing **Unique People (`today` & `all-time`)** alongside **Total Visits (`today` & `all-time`)**.
  * Replaced cramped `/` formatting (`7d / 9`) with clear **`Today: X · All-Time: Y`** labels and full-width Paid Page breakdown rows so long routes (`/legal-pricing/index.html`) never clip or confuse daily vs. cumulative totals.

---

### 5. Strict Signed-In Users Support (`user_signed_in`) & Data Honesty Audit
* **UI Label Corrections (`Overview.jsx`)**:
  * Fixed misleading `"Overall Registered"` labels on tenant acquisition cards: Android Downloads & iOS Downloads now read **`Overall Installs`**, and Website Views reads **`Overall Views`**.
* **Database Audit Across Connected URIs (`UWO-B/.env`)**:
  * Audited `unified_service_db`, `AISA_MONGODB_URI` (`AISA`), `MONGO_URI` (`UWO-web`), and `DATABASE_URL` (PostgreSQL):
    * `telemetry_events` (`event_name: "user_signed_in"`): **`0` records** across all apps.
    * AI Legal's own app auth/users database is **not connected** in `UWO-B/.env` (`unified_service_db.users` only holds `48` Unified Auth records).
    * An interim draft had counted `app_downloads` (which held repeated test ID `'USR-MANOJ'`) and `first_feature_use` / `paid_page_visit` / `conversation_started` `user_id`s; those non-sign-in fallbacks were immediately removed so **zero false sign-in numbers are ever shown**.
* **Strict `user_signed_in` Implementation (`telemetry.js`, `admin.js`, `Overview.jsx`)**:
  * **`telemetry.js`**: Added `'user_signed_in'` to `GET /api/telemetry/event` and `POST /api/telemetry/event` (ignores guest/anonymous IDs and deduplicates per `(app_code, platform, user_id, ist_date)` with compound index support).
  * **`admin.js` (`schema_version: 5`)**: `signed_in_users` aggregates strictly `telemetry_events` where `event_name === 'user_signed_in'`, split by `android`, `ios`, and `web` (`today` & `overall`), setting `connected: false` when `0`.
  * **`Overview.jsx`**: Displays per-platform sign-in status on the Android, iOS, and Web cards plus a dedicated **Signed-In Users (App & Web)** section showing **`Not Connected` (`0`)** honestly until apps send `user_signed_in` events or an auth DB is connected.

---

## Live Verified Metrics Snapshot (2026-12-03, 17:17 IST)

| Metric / Endpoint | Value / Status | Breakdown / Notes |
| :--- | :---: | :--- |
| `node -c` (`admin.js` & `telemetry.js`) | Passed | Exit code `0` |
| `npm run build` (`Unified-Dashboard/frontend`) | Passed | `56` modules transformed (`2.33s`) |
| `GET /dashboard/` (`http://127.0.0.1:8080`) | `200 OK` | HTML shell verified |
| `GET /api/admin/stats` | `200 OK` | `total_users`: `48` |
| `GET /api/telemetry/overview` | `200 OK` | `total_tokens`: `9,558,874` |
| `GET /api/telemetry/event` | `200 OK` | `supported_events`: `first_feature_use`, `paid_page_visit`, `conversation_started`, `user_signed_in` |
| **`AI Legal (`ailegal`)`** | `ACTIVE` | Android Installs: `166` today / `37,445` overall · iOS Installs: `26` today / `2,116` overall · Web Views: `252` today / `23,538` overall |
| ↳ `Signed-In Users` | `Not Connected` (`0`) | Strict `user_signed_in` feed (`Android`: `0`, `iOS`: `0`, `Web`: `0`) — awaiting developer `user_signed_in` hook or auth DB connection |
| ↳ `First Feature Use` | `53` today / `75` overall | `Legal AI Query` (`38` today / `55` all-time), `Legal Precedent` (`8` / `9`), `Draft Maker` (`3` / `5`), `Cases` (`3` / `4`), `Evidence Analysis` (`1` / `1`), `Quiz Practice` (`1`) |
| ↳ `Paid Page Visits` | `13` people (`34` visits) today / `15` people (`36` visits) overall | `/pricing` (`10` today / `12` people · `25` today / `27` visits), `/legal-pricing/index.html` (`3` today / `3` people · `6` visits), `/legal-pricing` (`2` today / `2` people · `3` visits) |
| ↳ `Conversations` | `66` today / `6,651` overall | `Tool` (`58` today / `78` all-time), `Global` (`8` / `12`), `Student Tutor` (`1`) |
| **`AISA (`aisa`)`** | `ACTIVE` | Android: `1,440` · iOS: `141` · Web: `24,785` · Conversations: `6,600` · Signed-In Feed: `Not Connected` (`0`) |
| **`UWO Connect (`uwoconnect`)`** | `ACTIVE` | Android: `72` · Web: `1,547` · Paid Page Visits: `7` |
| **`AI Ads (`aiads`)`** | `ACTIVE` | Conversations: `2` |
| **`EFV Framework (`efvframework`)`** | `ACTIVE` | Web Views: `380` |
| **`AI Mall (`aimall`)`** | `ACTIVE` | Web Views: `556` |
| **`AI Education (`aieducation`)`** | `NOT CONNECTED` | No telemetry events or store records yet (`0`) |

---

## Working Tree Status (Pending Commit & Push)
* Base HEAD (`UWO`): `dd15921` (`origin/main`).
* Local changes verified and ready to commit & push:
  * Modified: `UWO/UWO-B/unified_routes/admin.js`, `UWO/UWO-B/unified_routes/telemetry.js`, `Unified-Dashboard/frontend/src/App.jsx`, `Unified-Dashboard/frontend/src/components/Overview.jsx`, `Unified-Dashboard/frontend/src/components/Sidebar.jsx`, `Unified-Dashboard/frontend/src/index.css`
  * Deleted: `Unified-Dashboard/frontend/src/components/ChatTrackingTab.jsx`
  * Daily reports: `UWO Wallet Doc/UWO_Ecosystem_Daily_Report_2026-12-03.md`

---

## Next Steps
1. **Commit & Push Today's Changes**: Stage, commit, and push all verified updates (`Chat Tracking` removal, `schema_version: 5` live telemetry & strict `user_signed_in`, Paid Page Visits clarity, and `Overview.jsx` cache fixes) to `origin/main` and `sakshi-main`.
2. **Connect Real App Sign-In Data**: Either share a read-only MongoDB/DB connection URI for AI Legal's auth users collection or instruct app developers to send `POST https://uwo24.com/api/telemetry/event` with `event_name: "user_signed_in"`, `user_id`, and `platform: "android" | "ios" | "web"`.
