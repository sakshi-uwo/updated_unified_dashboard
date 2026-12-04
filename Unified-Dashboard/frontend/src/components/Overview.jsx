import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { getCached, getCachedTimestamp, setCached, hasCached, useDashboardRefresh, AUTO_REFRESH_INTERVAL_MS } from '../utils/dashboardCache';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const createEmptyTenant = (app_code, name, icon) => ({
  app_code,
  name,
  icon,
  isImage: true,
  status: 'NOT CONNECTED',
  connected: false,
  downloads_connected: false,
  web_connected: false,
  android: { today: 0, overall: 0, connected: false },
  ios: { today: 0, overall: 0, connected: false },
  website_views: { today: 0, overall: 0, connected: false },
  first_feature_use: { today: 0, overall: 0, connected: false },
  paid_page_visit: { today: 0, overall: 0, unique_users_today: 0, unique_users_overall: 0, connected: false },
  conversations: { today: 0, overall: 0, connected: false },
  signed_in_users: {
    today: 0,
    overall: 0,
    connected: false,
    android: { today: 0, overall: 0, connected: false },
    ios: { today: 0, overall: 0, connected: false },
    web: { today: 0, overall: 0, connected: false }
  }
});

const DEFAULT_TENANT_METRICS = {
  ailegal: createEmptyTenant('ailegal', 'AI Legal', '/images/ailegallogo.png'),
  aisa: createEmptyTenant('aisa', 'AISA Assistant', '/images/aisa-logo.png'),
  uwoconnect: createEmptyTenant('uwoconnect', 'UWO Connect', '/images/uwoconnectlogo.png'),
  aiads: createEmptyTenant('aiads', 'AI Ads Generator', '/images/aiads-logo.png'),
  efvframework: createEmptyTenant('efvframework', 'EFV Framework', '/images/efv-logo.png'),
  aimall: createEmptyTenant('aimall', 'AI Mall', '/images/aimall-logo.webp'),
  aieducation: createEmptyTenant('aieducation', 'AI Education', '/images/ai-education-logo.png')
};

export const Overview = () => {
  const { authFetch } = useAuth();
  const [stats, setStats] = useState(() => getCached('overview:stats', null));
  const [telemetry, setTelemetry] = useState(() => getCached('overview:telemetry', null));
  const [playAnalytics, setPlayAnalytics] = useState(() => getCached('overview:play', null));
  const [tenantMetrics, setTenantMetrics] = useState(() => {
    const cached = getCached('overview:tenants', null);
    return cached ? { ...DEFAULT_TENANT_METRICS, ...cached } : DEFAULT_TENANT_METRICS;
  });
  const [selectedTenant, setSelectedTenant] = useState('aisa');
  const [showTenantPanel, setShowTenantPanel] = useState(true);
  const [trendPeriod, setTrendPeriod] = useState('30d');
  const [revenueTrend, setRevenueTrend] = useState(() => getCached('overview:trend:30d', []));
  const [loading, setLoading] = useState(() => !hasCached('overview:stats'));

  const fetchStats = useCallback(async (force = false) => {
    try {
      const qsForce = force ? '?force=true' : '';
      // 1. Main stats (never clears previous stats)
      authFetch('/api/admin/stats')
        .then(async (res) => {
          if (res.ok) {
            const data = await res.json();
            setStats(data);
            setCached('overview:stats', data);
          }
        })
        .catch((err) => console.warn('[Overview] Stats error:', err))
        .finally(() => setLoading(false));

      // 2. AI telemetry
      authFetch('/api/telemetry/overview')
        .then(async (res) => {
          if (res.ok) {
            const data = await res.json();
            setTelemetry(data);
            setCached('overview:telemetry', data);
          }
        })
        .catch((err) => console.warn('[Overview] Telemetry error:', err));

      // 3. Google Play & App Store analytics
      authFetch(`/api/admin/analytics/google-play/overview?app_codes=aisa,ailegal,uwoconnect${force ? '&force=true' : ''}`)
        .then(async (res) => {
          if (res.ok) {
            const pData = await res.json();
            setPlayAnalytics(pData.data);
            setCached('overview:play', pData.data);
          }
        })
        .catch((err) => console.warn('[Overview] Store analytics error:', err));

      // 4. Connected Application Tenant Metrics
      authFetch(`/api/admin/tenant-metrics${qsForce}`)
        .then(async (res) => {
          if (res.ok) {
            const tData = await res.json();
            if (tData?.tenants) {
              setTenantMetrics(prev => ({ ...prev, ...tData.tenants }));
              setCached('overview:tenants', tData.tenants);
            }
          }
        })
        .catch((err) => console.warn('[Overview] Tenant metrics fetch error:', err));
    } catch (err) {
      console.error('Failed to fetch overview data:', err);
      setLoading(false);
    }
  }, [authFetch]);

  const fetchRevenueTrend = useCallback(async (period = '30d') => {
    try {
      const res = await authFetch(`/api/admin/revenue/trend?period=${period}`);
      if (res.ok) {
        const json = await res.json();
        if (json && Array.isArray(json.data)) {
          setRevenueTrend(json.data);
          setCached(`overview:trend:${period}`, json.data);
        }
      }
    } catch (e) {
      console.warn('[Overview] Revenue trend error:', e);
    }
  }, [authFetch]);

  // Cache-first on open: reuse valid snapshot, but auto-refresh if missing, expired (>30m), or pre-fix schema without breakdowns
  useEffect(() => {
    const now = Date.now();
    const cachedTenants = getCached('overview:tenants', null);
    const statsTs = getCachedTimestamp('overview:stats') || 0;
    const tenantsTs = getCachedTimestamp('overview:tenants') || 0;
    const hasBreakdownSchema =
      Array.isArray(cachedTenants?.ailegal?.first_feature_use?.features) &&
      typeof cachedTenants?.ailegal?.paid_page_visit?.unique_users_overall === 'number' &&
      cachedTenants?.ailegal?.signed_in_users?.strict_source === 'user_signed_in';
    const isExpired = (now - statsTs >= AUTO_REFRESH_INTERVAL_MS) || (now - tenantsTs >= AUTO_REFRESH_INTERVAL_MS);

    if (!hasCached('overview:stats') || !hasCached('overview:tenants') || !hasBreakdownSchema || isExpired) {
      fetchStats(false);
    } else {
      setLoading(false);
    }
  }, [fetchStats]);

  // Period change: serve cached period instantly (0ms), fetch only if that period isn't cached yet
  useEffect(() => {
    const cacheKey = `overview:trend:${trendPeriod}`;
    const cachedTrend = getCached(cacheKey, null);
    if (cachedTrend) {
      setRevenueTrend(cachedTrend);
    } else {
      fetchRevenueTrend(trendPeriod);
    }
  }, [trendPeriod, fetchRevenueTrend]);

  // Only 2 refresh triggers: (1) Manual Refresh button, (2) Silent 30-min auto-refresh
  useDashboardRefresh(({ source }) => {
    fetchStats(source === 'manual');
    fetchRevenueTrend(trendPeriod);
  });

  const chartData = useMemo(() => {
    const chartLabels = revenueTrend.length > 0
      ? revenueTrend.map((p) => p.label || (p.date ? p.date.slice(5) : ''))
      : ['Today'];
    const chartPoints = revenueTrend.length > 0
      ? revenueTrend.map((p) => p.gross || p.net || 0)
      : [stats?.total_revenue || 0];

    return {
      labels: chartLabels,
      datasets: [
        {
          label: 'Gross Revenue (₹)',
          data: chartPoints,
          borderColor: '#6366f1',
          backgroundColor: 'rgba(99, 102, 241, 0.15)',
          fill: true,
          tension: 0.35,
          pointBackgroundColor: '#8b5cf6',
          pointRadius: revenueTrend.length > 30 ? 1 : 3,
          pointHoverRadius: 6,
        },
      ],
    };
  }, [revenueTrend, stats?.total_revenue]);

  const chartOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color: '#94a3b8' } },
      tooltip: {
        callbacks: {
          label: (context) => ` Revenue: ₹${Number(context.raw || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
        }
      }
    },
    scales: {
      x: { ticks: { color: '#64748b', maxTicksLimit: 12 }, grid: { color: 'rgba(255,255,255,0.05)' } },
      y: {
        ticks: {
          color: '#64748b',
          callback: (val) => `₹${Number(val).toLocaleString('en-IN')}`
        },
        grid: { color: 'rgba(255,255,255,0.05)' }
      },
    },
  }), []);

  if (loading && !stats) {
    return <div style={{ color: 'var(--text-muted)' }}>Loading platform analytics...</div>;
  }

  const appTenants = [
    { code: 'ailegal', name: 'AI Legal', icon: '/images/ailegallogo.png', isImage: true },
    { code: 'aisa', name: 'AISA Assistant', icon: '/images/aisa-logo.png', isImage: true },
    { code: 'aiads', name: 'AI Ads Generator', icon: '/images/aiads-logo.png', isImage: true },
    { code: 'uwoconnect', name: 'UWO Connect', icon: '/images/uwoconnectlogo.png', isImage: true },
    { code: 'efvframework', name: 'EFV Framework', icon: '/images/efv-logo.png', isImage: true },
    { code: 'aimall', name: 'AI Mall', icon: '/images/aimall-logo.webp', isImage: true },
    { code: 'aieducation', name: 'AI Education', icon: '/images/ai-education-logo.png', isImage: true },
  ];

  const renderBreakdownPills = (items = [], accentColor = '#fbbf24', borderColor = 'rgba(251, 191, 36, 0.25)', bgColor = 'rgba(251, 191, 36, 0.1)') => {
    if (!Array.isArray(items) || items.length === 0) return null;
    const hasPeopleBreakdown = items.some((item) => typeof item.unique_users_overall === 'number' && item.unique_users_overall > 0);

    return (
      <div style={{
        marginTop: '10px',
        paddingTop: '8px',
        borderTop: '1px solid rgba(255, 255, 255, 0.06)',
        display: 'flex',
        flexDirection: hasPeopleBreakdown ? 'column' : 'row',
        flexWrap: hasPeopleBreakdown ? 'nowrap' : 'wrap',
        gap: '6px'
      }}>
        {items.slice(0, 4).map((item) => {
          const hasUsers = typeof item.unique_users_overall === 'number' && item.unique_users_overall > 0;
          const visitsSummary = item.today > 0
            ? `Today: ${item.today} · All-Time: ${item.overall}`
            : `All-Time: ${item.overall}`;

          if (hasUsers) {
            return (
              <div
                key={item.name}
                title={`${item.name}: ${item.unique_users_today || 0} people today (${item.unique_users_overall} all-time) · ${item.today} visits today (${item.overall} all-time)`}
                style={{
                  fontSize: '11px',
                  fontWeight: '600',
                  color: accentColor,
                  background: bgColor,
                  border: `1px solid ${borderColor}`,
                  borderRadius: '8px',
                  padding: '6px 9px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                  width: '100%',
                  boxSizing: 'border-box'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
                  <span style={{ overflowWrap: 'anywhere' }}>{item.label || item.name}</span>
                  <strong style={{ color: '#f8fafc', whiteSpace: 'nowrap' }}>{visitsSummary}</strong>
                </div>
                <div style={{ fontSize: '10px', color: '#cbd5e1', fontWeight: '500' }}>
                  People: <strong style={{ color: '#f8fafc' }}>{item.unique_users_today || 0}</strong> today · <strong style={{ color: '#f8fafc' }}>{item.unique_users_overall}</strong> all-time
                </div>
              </div>
            );
          }

          return (
            <span
              key={item.name}
              title={`${item.name}: ${item.today} today, ${item.overall} all-time`}
              style={{
                fontSize: '10.5px',
                fontWeight: '600',
                color: accentColor,
                background: bgColor,
                border: `1px solid ${borderColor}`,
                borderRadius: '6px',
                padding: '3px 8px',
                display: 'inline-flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '5px',
                maxWidth: '100%'
              }}
            >
              <span style={{ overflowWrap: 'anywhere' }}>{item.label || item.name}</span>
              <strong style={{ color: '#f8fafc', whiteSpace: 'nowrap' }}>{visitsSummary}</strong>
            </span>
          );
        })}
        {items.length > 4 && (
          <span style={{ fontSize: '10px', color: '#94a3b8', padding: '2px 4px' }}>
            +{items.length - 4} more
          </span>
        )}
      </div>
    );
  };

  const currentTenantMetrics = tenantMetrics[selectedTenant] || DEFAULT_TENANT_METRICS[selectedTenant] || DEFAULT_TENANT_METRICS.aisa;
  const currentTenantInfo = appTenants.find(a => a.code === selectedTenant) || appTenants[0];

  const todayFormatted = new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(new Date());

  return (
    <div>
      {/* Connected Applications Tenant Bar (Interactive) */}
      <div style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
          <h4 style={{ fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', color: '#94a3b8', letterSpacing: '0.1em', margin: 0 }}>
            Connected Application Tenants
          </h4>
          <span style={{ fontSize: '11px', color: '#6366f1', fontWeight: '600' }}>
            Click any tenant to inspect live telemetry & conversion metrics
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 155px), 1fr))', gap: '10px' }}>
          {appTenants.map((app) => {
            const isSelected = selectedTenant === app.code;
            const isConnected = Boolean(tenantMetrics[app.code]?.connected);
            return (
              <div
                key={app.code}
                onClick={() => {
                  setSelectedTenant(app.code);
                  setShowTenantPanel(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedTenant(app.code);
                    setShowTenantPanel(true);
                  }
                }}
                role="button"
                tabIndex={0}
                title={`Click to inspect ${app.name} metrics`}
                style={{
                  boxSizing: 'border-box',
                  minWidth: 0,
                  overflow: 'hidden',
                  padding: '11px 12px',
                  borderRadius: '14px',
                  backgroundColor: isSelected ? 'rgba(99, 102, 241, 0.16)' : 'rgba(255, 255, 255, 0.04)',
                  border: isSelected ? '1.5px solid #6366f1' : '1px solid rgba(255, 255, 255, 0.08)',
                  boxShadow: isSelected ? '0 0 16px rgba(99, 102, 241, 0.35)' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  cursor: 'pointer',
                  transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
                }}
              >
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '9px',
                    backgroundColor: 'rgba(255, 255, 255, 0.06)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  {app.isImage ? (
                    <img src={app.icon} alt={app.name} style={{ width: '20px', height: '20px', objectFit: 'contain' }} />
                  ) : (
                    <span style={{ fontSize: '16px' }}>{app.icon}</span>
                  )}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0, flex: 1 }}>
                  <span
                    style={{
                      fontSize: '12.5px',
                      fontWeight: '700',
                      color: isSelected ? '#a5b4fc' : '#f8fafc',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      lineHeight: '1.2'
                    }}
                  >
                    {app.name}
                  </span>
                  <span
                    style={{
                      alignSelf: 'flex-start',
                      fontSize: '9px',
                      fontWeight: '800',
                      color: isSelected ? '#ffffff' : (isConnected ? '#34d399' : '#f87171'),
                      backgroundColor: isSelected ? '#6366f1' : (isConnected ? 'rgba(52, 211, 153, 0.15)' : 'rgba(248, 113, 113, 0.12)'),
                      padding: '2px 7px',
                      borderRadius: '8px',
                      letterSpacing: '0.04em',
                      whiteSpace: 'nowrap',
                      lineHeight: '1.2'
                    }}
                  >
                    {isSelected ? 'SELECTED' : (isConnected ? 'ACTIVE' : 'NOT CONNECTED')}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Selected Tenant Metrics Inspector Panel */}
      {showTenantPanel && currentTenantMetrics && (
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(22, 30, 48, 0.94) 0%, rgba(15, 23, 42, 0.96) 100%)',
            border: '1px solid rgba(99, 102, 241, 0.3)',
            borderRadius: '20px',
            padding: '20px 24px',
            marginBottom: '24px',
            boxShadow: '0 12px 32px -8px rgba(0, 0, 0, 0.5)'
          }}
        >
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'rgba(255, 255, 255, 0.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(255, 255, 255, 0.12)' }}>
                {currentTenantInfo.isImage ? (
                  <img src={currentTenantInfo.icon} alt={currentTenantInfo.name} style={{ width: '28px', height: '28px', objectFit: 'contain' }} />
                ) : (
                  <span style={{ fontSize: '22px' }}>{currentTenantInfo.icon}</span>
                )}
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: '#f8fafc' }}>
                    {currentTenantInfo.name}
                  </h3>
                  {currentTenantMetrics.connected ? (
                    <span style={{ fontSize: '10px', fontWeight: '700', color: '#34d399', background: 'rgba(52, 211, 153, 0.15)', padding: '2px 8px', borderRadius: '8px', border: '1px solid rgba(52, 211, 153, 0.3)' }}>
                      ● Connected & Telemetry Synced
                    </span>
                  ) : (
                    <span style={{ fontSize: '10px', fontWeight: '700', color: '#f87171', background: 'rgba(248, 113, 113, 0.12)', padding: '2px 8px', borderRadius: '8px', border: '1px solid rgba(248, 113, 113, 0.3)' }}>
                      ● Not Connected
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
                  Live device conversions, application downloads & website view telemetry
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ fontSize: '12px', color: '#cbd5e1', background: 'rgba(255, 255, 255, 0.05)', padding: '6px 12px', borderRadius: '10px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                📅 <strong>Today:</strong> {todayFormatted}
              </div>
              <button
                onClick={() => setShowTenantPanel(false)}
                title="Hide details panel"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#64748b',
                  fontSize: '18px',
                  cursor: 'pointer',
                  padding: '4px 8px',
                  borderRadius: '6px'
                }}
              >
                ✕
              </button>
            </div>
          </div>

          {/* 6 Metrics Grid (Today & Overall Registered) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '14px' }}>
            {/* Metric 1: Android Downloads */}
            <div style={{
              background: currentTenantMetrics.android?.connected ? 'rgba(15, 23, 42, 0.65)' : 'rgba(15, 23, 42, 0.4)',
              border: currentTenantMetrics.android?.connected ? '1px solid rgba(52, 211, 153, 0.25)' : '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '16px',
              padding: '16px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span style={{ fontSize: '13px', fontWeight: '700', color: '#94a3b8' }}>Android Downloads</span>
                <span style={{ fontSize: '20px' }}>🤖</span>
              </div>
              <div style={{ fontSize: '26px', fontWeight: '800', color: currentTenantMetrics.android?.connected ? '#34d399' : '#94a3b8', letterSpacing: '-0.02em' }}>
                {currentTenantMetrics.android?.connected ? `+${Number(currentTenantMetrics.android?.today || 0).toLocaleString()}` : '0'}
                <span style={{ fontSize: '13px', fontWeight: '600', color: currentTenantMetrics.android?.connected ? '#6ee7b7' : '#64748b', marginLeft: '6px' }}>today</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                <span style={{ fontSize: '12px', color: currentTenantMetrics.android?.connected ? '#94a3b8' : '#64748b' }}>
                  Overall Installs:{' '}
                  <strong style={{ color: currentTenantMetrics.android?.connected ? '#f1f5f9' : '#94a3b8' }}>
                    {Number(currentTenantMetrics.android?.overall || 0).toLocaleString()}
                  </strong>
                </span>
                {!currentTenantMetrics.android?.connected && (
                  <span style={{ fontSize: '10px', color: '#f87171', background: 'rgba(248, 113, 113, 0.1)', padding: '2px 6px', borderRadius: '6px', border: '1px solid rgba(248, 113, 113, 0.25)' }}>
                    Not Connected
                  </span>
                )}
              </div>
              <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid rgba(255, 255, 255, 0.06)', fontSize: '11.5px', color: '#94a3b8' }}>
                {currentTenantMetrics.signed_in_users?.android?.connected ? (
                  <>
                    Signed-in users:{' '}
                    <strong style={{ color: '#6ee7b7' }}>{Number(currentTenantMetrics.signed_in_users.android.today || 0).toLocaleString()}</strong> today
                    {' · '}
                    <strong style={{ color: '#f1f5f9' }}>{Number(currentTenantMetrics.signed_in_users.android.overall || 0).toLocaleString()}</strong> all-time
                  </>
                ) : (
                  <span style={{ color: '#64748b' }}>Signed-in users: <strong style={{ color: '#f87171' }}>Not Connected</strong></span>
                )}
              </div>
            </div>

            {/* Metric 2: iOS Downloads */}
            <div style={{
              background: currentTenantMetrics.ios?.connected ? 'rgba(15, 23, 42, 0.65)' : 'rgba(15, 23, 42, 0.4)',
              border: currentTenantMetrics.ios?.connected ? '1px solid rgba(56, 189, 248, 0.25)' : '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '16px',
              padding: '16px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span style={{ fontSize: '13px', fontWeight: '700', color: '#94a3b8' }}>iOS Downloads</span>
                <span style={{ fontSize: '20px' }}>🍏</span>
              </div>
              <div style={{ fontSize: '26px', fontWeight: '800', color: currentTenantMetrics.ios?.connected ? '#38bdf8' : '#94a3b8', letterSpacing: '-0.02em' }}>
                {currentTenantMetrics.ios?.connected ? `+${Number(currentTenantMetrics.ios?.today || 0).toLocaleString()}` : '0'}
                <span style={{ fontSize: '13px', fontWeight: '600', color: currentTenantMetrics.ios?.connected ? '#7dd3fc' : '#64748b', marginLeft: '6px' }}>today</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                <span style={{ fontSize: '12px', color: currentTenantMetrics.ios?.connected ? '#94a3b8' : '#64748b' }}>
                  Overall Installs:{' '}
                  <strong style={{ color: currentTenantMetrics.ios?.connected ? '#f1f5f9' : '#94a3b8' }}>
                    {Number(currentTenantMetrics.ios?.overall || 0).toLocaleString()}
                  </strong>
                </span>
                {!currentTenantMetrics.ios?.connected && (
                  <span style={{ fontSize: '10px', color: '#f87171', background: 'rgba(248, 113, 113, 0.1)', padding: '2px 6px', borderRadius: '6px', border: '1px solid rgba(248, 113, 113, 0.25)' }}>
                    Not Connected
                  </span>
                )}
              </div>
              <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid rgba(255, 255, 255, 0.06)', fontSize: '11.5px', color: '#94a3b8' }}>
                {currentTenantMetrics.signed_in_users?.ios?.connected ? (
                  <>
                    Signed-in users:{' '}
                    <strong style={{ color: '#7dd3fc' }}>{Number(currentTenantMetrics.signed_in_users.ios.today || 0).toLocaleString()}</strong> today
                    {' · '}
                    <strong style={{ color: '#f1f5f9' }}>{Number(currentTenantMetrics.signed_in_users.ios.overall || 0).toLocaleString()}</strong> all-time
                  </>
                ) : (
                  <span style={{ color: '#64748b' }}>Signed-in users: <strong style={{ color: '#f87171' }}>Not Connected</strong></span>
                )}
              </div>
            </div>

            {/* Metric 3: Website Views */}
            <div style={{
              background: currentTenantMetrics.website_views?.connected ? 'rgba(15, 23, 42, 0.65)' : 'rgba(15, 23, 42, 0.4)',
              border: currentTenantMetrics.website_views?.connected ? '1px solid rgba(129, 140, 248, 0.25)' : '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '16px',
              padding: '16px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span style={{ fontSize: '13px', fontWeight: '700', color: '#94a3b8' }}>Website Views</span>
                <span style={{ fontSize: '20px' }}>🌐</span>
              </div>
              <div style={{ fontSize: '26px', fontWeight: '800', color: currentTenantMetrics.website_views?.connected ? '#818cf8' : '#94a3b8', letterSpacing: '-0.02em' }}>
                {Number(currentTenantMetrics.website_views?.today || 0).toLocaleString()}
                <span style={{ fontSize: '13px', fontWeight: '600', color: currentTenantMetrics.website_views?.connected ? '#a5b4fc' : '#64748b', marginLeft: '6px' }}>today</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                <span style={{ fontSize: '12px', color: currentTenantMetrics.website_views?.connected ? '#94a3b8' : '#64748b' }}>
                  Overall Views:{' '}
                  <strong style={{ color: currentTenantMetrics.website_views?.connected ? '#f1f5f9' : '#94a3b8' }}>
                    {Number(currentTenantMetrics.website_views?.overall || 0).toLocaleString()}
                  </strong>
                </span>
                {!currentTenantMetrics.website_views?.connected && (
                  <span style={{ fontSize: '10px', color: '#f87171', background: 'rgba(248, 113, 113, 0.1)', padding: '2px 6px', borderRadius: '6px', border: '1px solid rgba(248, 113, 113, 0.25)' }}>
                    Not Connected
                  </span>
                )}
              </div>
              <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid rgba(255, 255, 255, 0.06)', fontSize: '11.5px', color: '#94a3b8' }}>
                {currentTenantMetrics.signed_in_users?.web?.connected ? (
                  <>
                    Signed-in users:{' '}
                    <strong style={{ color: '#a5b4fc' }}>{Number(currentTenantMetrics.signed_in_users.web.today || 0).toLocaleString()}</strong> today
                    {' · '}
                    <strong style={{ color: '#f1f5f9' }}>{Number(currentTenantMetrics.signed_in_users.web.overall || 0).toLocaleString()}</strong> all-time
                  </>
                ) : (
                  <span style={{ color: '#64748b' }}>Signed-in users: <strong style={{ color: '#f87171' }}>Not Connected</strong></span>
                )}
              </div>
            </div>

            {/* Metric 4: First Feature Use */}
            <div style={{
              background: (currentTenantMetrics.first_feature_use?.overall || 0) > 0 ? 'rgba(15, 23, 42, 0.65)' : 'rgba(15, 23, 42, 0.4)',
              border: (currentTenantMetrics.first_feature_use?.overall || 0) > 0 ? '1px solid rgba(245, 158, 11, 0.25)' : '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '16px',
              padding: '16px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span style={{ fontSize: '13px', fontWeight: '700', color: '#94a3b8' }}>First Feature Use</span>
                <span style={{ fontSize: '20px' }}>⚡</span>
              </div>
              <div style={{ fontSize: '26px', fontWeight: '800', color: (currentTenantMetrics.first_feature_use?.today || 0) > 0 ? '#fbbf24' : '#94a3b8', letterSpacing: '-0.02em' }}>
                {Number(currentTenantMetrics.first_feature_use?.today || 0).toLocaleString()}
                <span style={{ fontSize: '13px', fontWeight: '600', color: '#64748b', marginLeft: '6px' }}>today</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                  Overall: <strong style={{ color: '#f1f5f9' }}>{Number(currentTenantMetrics.first_feature_use?.overall || 0).toLocaleString()}</strong>
                </span>
                {(currentTenantMetrics.first_feature_use?.connected || (currentTenantMetrics.first_feature_use?.overall || 0) > 0) ? (
                  <span style={{ fontSize: '10px', color: '#34d399', background: 'rgba(52, 211, 153, 0.12)', padding: '2px 6px', borderRadius: '6px', border: '1px solid rgba(52, 211, 153, 0.3)' }}>
                    Live Telemetry
                  </span>
                ) : (
                  <span style={{ fontSize: '10px', color: '#f87171', background: 'rgba(248, 113, 113, 0.1)', padding: '2px 6px', borderRadius: '6px', border: '1px solid rgba(248, 113, 113, 0.25)' }}>
                    Not Connected
                  </span>
                )}
              </div>
              {renderBreakdownPills(currentTenantMetrics.first_feature_use?.features, '#fcd34d', 'rgba(245, 158, 11, 0.3)', 'rgba(245, 158, 11, 0.12)')}
            </div>

            {/* Metric 5: Paid Page Visit */}
            <div style={{
              background: (currentTenantMetrics.paid_page_visit?.overall || 0) > 0 ? 'rgba(15, 23, 42, 0.65)' : 'rgba(15, 23, 42, 0.4)',
              border: (currentTenantMetrics.paid_page_visit?.overall || 0) > 0 ? '1px solid rgba(236, 72, 153, 0.25)' : '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '16px',
              padding: '16px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span style={{ fontSize: '13px', fontWeight: '700', color: '#94a3b8' }}>Paid Page Visits</span>
                <span style={{ fontSize: '20px' }}>💳</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', alignItems: 'end' }}>
                <div>
                  <div style={{ fontSize: '26px', fontWeight: '800', color: (currentTenantMetrics.paid_page_visit?.unique_users_today || 0) > 0 ? '#f472b6' : '#94a3b8', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
                    {Number(currentTenantMetrics.paid_page_visit?.unique_users_today || 0).toLocaleString()}
                    <span style={{ fontSize: '12px', fontWeight: '600', color: '#64748b', marginLeft: '5px' }}>
                      {(currentTenantMetrics.paid_page_visit?.unique_users_today || 0) === 1 ? 'person today' : 'people today'}
                    </span>
                  </div>
                  <div style={{ fontSize: '11.5px', color: '#94a3b8', marginTop: '4px' }}>
                    All-time people: <strong style={{ color: '#f1f5f9' }}>{Number(currentTenantMetrics.paid_page_visit?.unique_users_overall || 0).toLocaleString()}</strong>
                  </div>
                </div>
                <div style={{ borderLeft: '1px solid rgba(255, 255, 255, 0.08)', paddingLeft: '10px' }}>
                  <div style={{ fontSize: '22px', fontWeight: '800', color: (currentTenantMetrics.paid_page_visit?.today || 0) > 0 ? '#f9a8d4' : '#94a3b8', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
                    {Number(currentTenantMetrics.paid_page_visit?.today || 0).toLocaleString()}
                    <span style={{ fontSize: '12px', fontWeight: '600', color: '#64748b', marginLeft: '5px' }}>
                      {(currentTenantMetrics.paid_page_visit?.today || 0) === 1 ? 'visit today' : 'visits today'}
                    </span>
                  </div>
                  <div style={{ fontSize: '11.5px', color: '#94a3b8', marginTop: '4px' }}>
                    All-time visits: <strong style={{ color: '#f1f5f9' }}>{Number(currentTenantMetrics.paid_page_visit?.overall || 0).toLocaleString()}</strong>
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
                <span style={{ fontSize: '11px', color: '#64748b' }}>
                  Unique people vs. total page opens
                </span>
                {(currentTenantMetrics.paid_page_visit?.connected || (currentTenantMetrics.paid_page_visit?.overall || 0) > 0) ? (
                  <span style={{ fontSize: '10px', color: '#34d399', background: 'rgba(52, 211, 153, 0.12)', padding: '2px 6px', borderRadius: '6px', border: '1px solid rgba(52, 211, 153, 0.3)' }}>
                    Live Telemetry
                  </span>
                ) : (
                  <span style={{ fontSize: '10px', color: '#f87171', background: 'rgba(248, 113, 113, 0.1)', padding: '2px 6px', borderRadius: '6px', border: '1px solid rgba(248, 113, 113, 0.25)' }}>
                    Not Connected
                  </span>
                )}
              </div>
              {renderBreakdownPills(currentTenantMetrics.paid_page_visit?.pages, '#f9a8d4', 'rgba(236, 72, 153, 0.3)', 'rgba(236, 72, 153, 0.12)')}
            </div>

            {/* Metric 6: Conversations */}
            <div style={{
              background: (currentTenantMetrics.conversations?.overall || 0) > 0 ? 'rgba(15, 23, 42, 0.65)' : 'rgba(15, 23, 42, 0.4)',
              border: (currentTenantMetrics.conversations?.overall || 0) > 0 ? '1px solid rgba(167, 139, 250, 0.25)' : '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '16px',
              padding: '16px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span style={{ fontSize: '13px', fontWeight: '700', color: '#94a3b8' }}>Conversations</span>
                <span style={{ fontSize: '20px' }}>💬</span>
              </div>
              <div style={{ fontSize: '26px', fontWeight: '800', color: (currentTenantMetrics.conversations?.today || 0) > 0 ? '#a78bfa' : '#94a3b8', letterSpacing: '-0.02em' }}>
                {Number(currentTenantMetrics.conversations?.today || 0).toLocaleString()}
                <span style={{ fontSize: '13px', fontWeight: '600', color: '#64748b', marginLeft: '6px' }}>today</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                  Overall: <strong style={{ color: '#f1f5f9' }}>{Number(currentTenantMetrics.conversations?.overall || 0).toLocaleString()}</strong>
                </span>
                {(currentTenantMetrics.conversations?.connected || (currentTenantMetrics.conversations?.overall || 0) > 0) ? (
                  <span style={{ fontSize: '10px', color: '#34d399', background: 'rgba(52, 211, 153, 0.12)', padding: '2px 6px', borderRadius: '6px', border: '1px solid rgba(52, 211, 153, 0.3)' }}>
                    Live Telemetry
                  </span>
                ) : (
                  <span style={{ fontSize: '10px', color: '#f87171', background: 'rgba(248, 113, 113, 0.1)', padding: '2px 6px', borderRadius: '6px', border: '1px solid rgba(248, 113, 113, 0.25)' }}>
                    Not Connected
                  </span>
                )}
              </div>
              {renderBreakdownPills(currentTenantMetrics.conversations?.types, '#c4b5fd', 'rgba(139, 92, 246, 0.3)', 'rgba(139, 92, 246, 0.12)')}
            </div>
          </div>

          {/* Dedicated Signed-In Users Summary (Android, iOS & Web) */}
          <div style={{
            marginTop: '14px',
            background: (currentTenantMetrics.signed_in_users?.overall || 0) > 0 ? 'rgba(15, 23, 42, 0.65)' : 'rgba(15, 23, 42, 0.4)',
            border: (currentTenantMetrics.signed_in_users?.overall || 0) > 0 ? '1px solid rgba(45, 212, 191, 0.25)' : '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '16px',
            padding: '16px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '18px' }}>🔐</span>
                <span style={{ fontSize: '13px', fontWeight: '700', color: '#e2e8f0' }}>Signed-In Users (App & Web)</span>
                <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                  · <strong style={{ color: '#2dd4bf' }}>{Number(currentTenantMetrics.signed_in_users?.today || 0).toLocaleString()}</strong> today
                  {' · '}
                  <strong style={{ color: '#f1f5f9' }}>{Number(currentTenantMetrics.signed_in_users?.overall || 0).toLocaleString()}</strong> all-time unique users
                </span>
              </div>
              {(currentTenantMetrics.signed_in_users?.connected || (currentTenantMetrics.signed_in_users?.overall || 0) > 0) ? (
                <span style={{ fontSize: '10px', color: '#34d399', background: 'rgba(52, 211, 153, 0.12)', padding: '2px 7px', borderRadius: '6px', border: '1px solid rgba(52, 211, 153, 0.3)' }}>
                  Live Telemetry
                </span>
              ) : (
                <span style={{ fontSize: '10px', color: '#f87171', background: 'rgba(248, 113, 113, 0.1)', padding: '2px 7px', borderRadius: '6px', border: '1px solid rgba(248, 113, 113, 0.25)' }}>
                  Not Connected
                </span>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '10px' }}>
              {[
                { key: 'android', label: 'Android Signed-In', icon: '🤖', accent: '#34d399', border: 'rgba(52, 211, 153, 0.2)' },
                { key: 'ios', label: 'iOS Signed-In', icon: '🍏', accent: '#38bdf8', border: 'rgba(56, 189, 248, 0.2)' },
                { key: 'web', label: 'Web Signed-In', icon: '🌐', accent: '#818cf8', border: 'rgba(129, 140, 248, 0.2)' }
              ].map((plat) => {
                const metric = currentTenantMetrics.signed_in_users?.[plat.key] || { today: 0, overall: 0, connected: false };
                return (
                  <div
                    key={plat.key}
                    style={{
                      background: 'rgba(2, 6, 23, 0.45)',
                      border: `1px solid ${metric.connected ? plat.border : 'rgba(255, 255, 255, 0.06)'}`,
                      borderRadius: '12px',
                      padding: '10px 12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '12px', fontWeight: '600', color: '#94a3b8' }}>{plat.icon} {plat.label}</span>
                      <span style={{
                        fontSize: '10px',
                        color: metric.connected ? '#34d399' : '#64748b'
                      }}>
                        {metric.connected ? '● Active' : '○ No feed'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: '2px' }}>
                      <span style={{ fontSize: '18px', fontWeight: '800', color: metric.today > 0 ? plat.accent : '#94a3b8' }}>
                        {Number(metric.today || 0).toLocaleString()}
                        <span style={{ fontSize: '11px', fontWeight: '600', color: '#64748b', marginLeft: '4px' }}>today</span>
                      </span>
                      <span style={{ fontSize: '11.5px', color: '#94a3b8' }}>
                        All-time: <strong style={{ color: '#f1f5f9' }}>{Number(metric.overall || 0).toLocaleString()}</strong>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div style={{ marginTop: '14px', fontSize: '11px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>ℹ️</span>
            <span>
              Showing verified live telemetry for <strong>{currentTenantInfo.name}</strong> via store sync and <code>/api/telemetry/event</code>. Any metric labeled <strong>Not Connected</strong> has no active telemetry feed yet and reports 0.
            </span>
          </div>
        </div>
      )}

      {/* Main Metrics Grid */}
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-header">
            <span>Total Identities</span>
            <div className="metric-icon">👥</div>
          </div>
          <div className="metric-value">{stats?.total_users || 0}</div>
          <div className="metric-sub">{stats?.verified_users || 0} verified users</div>
        </div>

        <div className="metric-card">
          <div className="metric-header">
            <span>Total Revenue</span>
            <div className="metric-icon">💳</div>
          </div>
          <div className="metric-value">
            ₹{(stats?.total_revenue || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div className="metric-sub">{stats?.active_subscriptions || 0} active subscriptions</div>
        </div>

        <div className="metric-card">
          <div className="metric-header">
            <span>Google Play Installs</span>
            <div className="metric-icon">🤖</div>
          </div>
          <div className="metric-value">
            {((playAnalytics?.combined?.total_user_installs_latest > 0
              ? playAnalytics?.combined?.total_user_installs_latest
              : playAnalytics?.combined?.daily_device_installs) || telemetry?.total_downloads || 0).toLocaleString()}
          </div>
          <div className="metric-sub">Android Devices (Google Play)</div>
        </div>

        <div className="metric-card">
          <div className="metric-header">
            <span>App Store Downloads</span>
            <div className="metric-icon">🍏</div>
          </div>
          <div className="metric-value">{playAnalytics?.combined?.ios_total_downloads || 0}</div>
          <div className="metric-sub">iOS Devices (App Store Connect)</div>
        </div>

        <div className="metric-card">
          <div className="metric-header">
            <span>AI Tokens Consumed</span>
            <div className="metric-icon">🧠</div>
          </div>
          <div className="metric-value">{(telemetry?.total_tokens || 0).toLocaleString()}</div>
          <div className="metric-sub">{telemetry?.total_chat_sessions || 0} prompt sessions</div>
        </div>
      </div>

      <div className="card-section">
        <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <div className="section-title">Revenue & Subscription Activity</div>
            <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
              Real-time daily transaction volume & billing across all connected platforms
            </div>
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            {[
              { id: '7d', label: '7D' },
              { id: '30d', label: '30D' },
              { id: '90d', label: '90D' }
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => setTrendPeriod(p.id)}
                style={{
                  padding: '4px 10px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontWeight: '700',
                  border: trendPeriod === p.id ? '1px solid #6366f1' : '1px solid #334155',
                  background: trendPeriod === p.id ? 'rgba(99, 102, 241, 0.2)' : 'rgba(15, 23, 42, 0.6)',
                  color: trendPeriod === p.id ? '#a5b4fc' : '#94a3b8',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
        <div className="chart-container-responsive" style={{ height: '280px', marginTop: '12px' }}>
          <Line data={chartData} options={chartOptions} />
        </div>
      </div>
    </div>
  );
};
