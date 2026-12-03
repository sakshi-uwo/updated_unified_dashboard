import { useEffect, useRef } from 'react';

const STORAGE_PREFIX = 'uwo_dash_cache_v1:';
export const AUTO_REFRESH_INTERVAL_MS = 30 * 60 * 1000; // 30 minutes silent auto-refresh
export const DASHBOARD_REFRESH_EVENT = 'uwo:dashboard-refresh';

// Fast in-memory L1 cache backed by localStorage L2 persistence
const memoryCache = new Map();

export function getCached(key, fallback = null) {
  if (!key) return fallback;
  if (memoryCache.has(key)) {
    return memoryCache.get(key).data;
  }
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (parsed && Object.prototype.hasOwnProperty.call(parsed, 'data')) {
      memoryCache.set(key, parsed);
      return parsed.data;
    }
  } catch (e) {
    // Ignore corrupted cache entry
  }
  return fallback;
}

export function getCachedTimestamp(key) {
  if (!key) return null;
  if (memoryCache.has(key)) {
    return memoryCache.get(key).ts || null;
  }
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.ts) {
      memoryCache.set(key, parsed);
      return parsed.ts;
    }
  } catch (e) {}
  return null;
}

export function hasCached(key) {
  if (!key) return false;
  if (memoryCache.has(key)) return true;
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    return window.localStorage.getItem(STORAGE_PREFIX + key) !== null;
  } catch (e) {
    return false;
  }
}

export function setCached(key, data) {
  if (!key) return;
  const entry = { data, ts: Date.now() };
  memoryCache.set(key, entry);
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const serialized = JSON.stringify(entry);
    // Avoid blowing localStorage quota on oversized payloads (>1.5MB)
    if (serialized.length > 1500000) return;
    window.localStorage.setItem(STORAGE_PREFIX + key, serialized);
  } catch (e) {
    // If quota exceeded, evict oldest dashboard cache entries and retry once
    try {
      const keys = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith(STORAGE_PREFIX)) {
          let ts = 0;
          try { ts = JSON.parse(window.localStorage.getItem(k))?.ts || 0; } catch (_) {}
          keys.push({ k, ts });
        }
      }
      keys.sort((a, b) => a.ts - b.ts);
      const removeCount = Math.max(1, Math.ceil(keys.length / 3));
      for (let i = 0; i < removeCount && i < keys.length; i++) {
        window.localStorage.removeItem(keys[i].k);
      }
      window.localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(entry));
    } catch (_) {
      // Keep in-memory cache even if localStorage is unavailable
    }
  }
}

export function clearCached(prefix = '') {
  for (const k of Array.from(memoryCache.keys())) {
    if (!prefix || k.startsWith(prefix)) {
      memoryCache.delete(k);
    }
  }
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const toRemove = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(STORAGE_PREFIX + prefix)) {
        toRemove.push(k);
      }
    }
    toRemove.forEach((k) => window.localStorage.removeItem(k));
  } catch (e) {}
}

/**
 * Method 1: Manual Refresh (triggered by clicking Refresh Data button).
 * Keeps previous data visible while tabs silently fetch fresh data.
 */
export function triggerManualRefresh(scope = 'all') {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(DASHBOARD_REFRESH_EVENT, {
      detail: { source: 'manual', silent: false, scope, timestamp: Date.now() }
    })
  );
}

/**
 * Method 2: Silent 30-Minute Auto-Refresh (invisible in frontend).
 * Dispatches a silent background update every 30 minutes without showing loaders.
 */
let autoRefreshTimerId = null;

export function startSilentAutoRefresh() {
  if (typeof window === 'undefined') return () => {};
  if (autoRefreshTimerId) return () => {};

  autoRefreshTimerId = window.setInterval(() => {
    window.dispatchEvent(
      new CustomEvent(DASHBOARD_REFRESH_EVENT, {
        detail: { source: 'auto_30m', silent: true, scope: 'all', timestamp: Date.now() }
      })
    );
  }, AUTO_REFRESH_INTERVAL_MS);

  return () => {
    if (autoRefreshTimerId) {
      window.clearInterval(autoRefreshTimerId);
      autoRefreshTimerId = null;
    }
  };
}

/**
 * React hook for tabs to subscribe to both:
 *   1) Manual Refresh button clicks
 *   2) Silent 30-minute background auto-refresh
 * Always uses the latest callback ref so listeners never churn.
 */
export function useDashboardRefresh(onRefresh) {
  const cbRef = useRef(onRefresh);
  cbRef.current = onRefresh;

  useEffect(() => {
    const handler = (event) => {
      const detail = event?.detail || { source: 'manual', silent: false };
      if (typeof cbRef.current === 'function') {
        cbRef.current(detail);
      }
    };
    window.addEventListener(DASHBOARD_REFRESH_EVENT, handler);
    return () => window.removeEventListener(DASHBOARD_REFRESH_EVENT, handler);
  }, []);
}
