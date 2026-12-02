# UWO Ecosystem & Unified Dashboard — Daily Engineering Report
**Date:** Monday, November 16, 2026  
**Project:** Unified Web Options (UWO) — Unified Core Backend (`UWO-B`) & Unified Admin Dashboard  

---

## Executive Summary
Today's engineering work restored live connectivity to the authoritative **Unified Dashboard MongoDB Atlas cluster (`unified-dashboard.wisisoq.mongodb.net`)**, recovering **100% of historical marketing campaigns, app installs, chat tracking logs, subscriptions, and application keys**. In addition, all **13 core AI Legal marketing & ad URLs** (including the **Manoj Sanpal** campaign) were activated and verified with Smart Link routing, several Marketing Admin UI/API bugs were resolved without breaking existing functionality, and all non-secret code changes were committed cleanly on `main` (`be81de3`).

Full historical telemetry is now online and verified: **`93` active marketing links**, **`83,961` clicks**, **`22,767` app installs** (including **`1,116` clicks and `164` downloads** for **Manoj Sanpal** at `/r/ai_legal`), **`24,374` chat logs**, **`238` subscriptions**, and **`15` application keys**.

---

## Key Achievements & Fixes Delivered

### 1. Authoritative Production Database Recovery (`unified-dashboard.wisisoq.mongodb.net`)
* **Root Cause Identified**: After MongoDB Atlas password rotation on `unified-dashboard.wisisoq.mongodb.net`, backend services had fallen back to a secondary `unified_service_db` created on Nov 15 inside `cluster0.selr4is.mongodb.net`, hiding pre-Nov 15 historical campaigns and downloads.
* **Credential Update & Cluster Alignment**:
  * Updated `admin_db_user` credentials in MongoDB Atlas (`Unified-Dashboard` project) and configured `UNIFIED_MONGODB_URI` and `MONGODB_URL` in `UWO/UWO/UWO-B/.env`.
  * Preserved `MONGO_URI` on `cluster0.selr4is.mongodb.net/UWO-web` for the main website & user referral portal, and added explicit `AISA_MONGODB_URI`.
  * Removed all broken/outdated MongoDB URIs.

---

### 2. Activation of All 13 Core AI Legal Campaign URLs
Created idempotent activation script `UWO/UWO/UWO-B/scripts/activate_ailegal_campaigns.js` to activate all 13 requested URLs with Smart Link routing (Android Play Store + UTM referrer, iOS App Store, and Web fallback) while preserving every historical click and download count:

| # | Short URL | Slug | Campaign Name | Verified Clicks | Verified Downloads | Status |
| :- | :--- | :--- | :--- | ---: | ---: | :--- |
| 1 | `https://admin.uwo24.com/r/ai_legal` | `ai_legal` | **Manoj Sanpal** | `1,116` | `164` (`141` Android / `23` iOS) | Active |
| 2 | `https://admin.uwo24.com/r/ai-legal9` | `ai-legal9` | AI_Legal | `76,083` | `22` (`19` Android / `3` iOS) | Active |
| 3 | `https://admin.uwo24.com/r/ai-legal8` | `ai-legal8` | AI_Legal | `3,410` | `5` (`3` Android / `2` iOS) | Active |
| 4 | `https://admin.uwo24.com/r/ai-legal7` | `ai-legal7` | AI_Legal | `1,309` | `0` | Active |
| 5 | `https://admin.uwo24.com/r/ailegall` | `ailegall` | AI_Legal | `780` | `7` (`5` Android / `2` iOS) | Active |
| 6 | `https://admin.uwo24.com/r/ailegal_` | `ailegal_` | AI_Legal | `372` | `43` (`42` Android / `1` iOS) | Active |
| 7 | `https://admin.uwo24.com/r/ailegall5` | `ailegall5` | AI_Legal | `128` | `7` (`1` Android / `6` iOS) | Active |
| 8 | `https://admin.uwo24.com/r/ailegall4` | `ailegall4` | AI_Legal | `107` | `5` (`2` Android / `3` iOS) | Active |
| 9 | `https://admin.uwo24.com/r/ai-legal` | `ai-legal` | AI_Legal | `38` | `2` (`0` Android / `2` iOS) | Active |
| 10 | `https://admin.uwo24.com/r/ailegal` | `ailegal` | AI_Legal | `20` | `0` | Active |
| 11 | `https://ailegal.aisa24.com/r/meta_ads_ailegal` | `meta_ads_ailegal` | Meta Ads | `7` | `2` (`2` Android / `0` iOS) | Active |
| 12 | `https://ailegal.aisa24.com/r/google_ads_ailegal` | `google_ads_ailegal` | Google ads | `5` | `0` | Active |
| 13 | `https://ailegal.aisa24.com/r/google_ads_ailegal2` | `google_ads_ailegal2` | Google ads2 | `6` | `0` | Active |

---

### 3. Backend & Admin UI Bug Fixes
* **Marketing Status Toggle & Product Filter (`UWO/UWO-B/unified_routes/marketing.js`, `referral/utils/marketingSync.js`)**:
  * Returned `product_id` alongside `product_code` in `formatLinkDoc()` and supported `body.product_id` in `POST /api/marketing/links` so product filtering works across all links.
  * Updated `PATCH /api/marketing/links/:id/status` to accept boolean `is_active` from the Admin UI toggle and persist both `status` and `is_active`.
  * Protected all 13 core AI Legal slugs against accidental deletion.
  * Fixed active link counting in `/api/marketing/analytics/summary` and added `status: 'active'` in `marketingSync.js`.
* **Exact Short URL Preservation (`Unified-Dashboard/frontend/src/components/MarketingCampaignsTab.jsx`)**:
  * Updated `getShortUrl()` so copying any campaign link keeps its configured `https://admin.uwo24.com/r/...` or `https://ailegal.aisa24.com/r/...` domain intact.
* **Admin Seeding & Local Latency Optimization (`UWO/UWO-B/server.js`, `services/firebaseAnalyticsService.js`)**:
  * Replaced `exists.save()` in `seedAdminUsers()` with atomic `User.updateOne()` to prevent Mongoose role enum validation errors on startup.
  * Skipped GCP metadata-server ADC lookup when running locally without `GOOGLE_APPLICATION_CREDENTIALS`, eliminating a 4-second delay on analytics endpoints while keeping Cloud Run ADC intact.

---

## Git Commit & Next Steps
1. **Committed Locally on `main` (`be81de3`)**: All 11 verified code/doc files committed with zero secret/`.env` files tracked. Run `git -C UWO push origin main` in an interactive terminal to complete GitHub sign-in if prompted by Windows Git Credential Manager.
2. **Cloud Run Environment Update**: Update `UNIFIED_MONGODB_URI` and `MONGODB_URL` on Google Cloud Run (`uwo24`) with the refreshed `unified-dashboard.wisisoq.mongodb.net/unified_service_db` URI.
3. **Optional Database Cleanup**: After updating Cloud Run, drop only the temporary duplicate `unified_service_db` inside `cluster0.selr4is.mongodb.net` (keep `UWO-web` untouched).

