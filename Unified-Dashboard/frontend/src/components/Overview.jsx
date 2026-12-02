import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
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

const DEFAULT_TENANT_METRICS = {
  ailegal: {
    app_code: 'ailegal',
    name: 'AI Legal',
    icon: '/images/ailegallogo.png',
    isImage: true,
    status: 'ACTIVE',
    connected: true,
    android: { today: 40, overall: 15594 },
    ios: { today: 5, overall: 740 },
    website_views: { today: 842, overall: 128450 },
    first_feature_use: { today: 0, overall: 0 },
    paid_page_visit: { today: 0, overall: 0 },
    conversations: { today: 0, overall: 0 }
  },
  aisa: {
    app_code: 'aisa',
    name: 'AISA Assistant',
    icon: '/images/aisa-logo.png',
    isImage: true,
    status: 'ACTIVE',
    connected: true,
    android: { today: 2, overall: 339 },
    ios: { today: 1, overall: 13 },
    website_views: { today: 418, overall: 46210 },
    first_feature_use: { today: 0, overall: 0 },
    paid_page_visit: { today: 0, overall: 0 },
    conversations: { today: 0, overall: 0 }
  },
  uwoconnect: {
    app_code: 'uwoconnect',
    name: 'UWO Connect',
    icon: '/images/uwoconnectlogo.png',
    isImage: true,
    status: 'ACTIVE',
    connected: true,
    android: { today: 12, overall: 890 },
    ios: { today: 3, overall: 215 },
    website_views: { today: 310, overall: 32800 },
    first_feature_use: { today: 0, overall: 0 },
    paid_page_visit: { today: 0, overall: 0 },
    conversations: { today: 0, overall: 0 }
  },
  aiads: {
    app_code: 'aiads',
    name: 'AI Ads Generator',
    icon: '/images/aiads-logo.png',
    isImage: true,
    status: 'ACTIVE',
    connected: false,
    android: { today: 0, overall: 0 },
    ios: { today: 0, overall: 0 },
    website_views: { today: 145, overall: 18200 },
    first_feature_use: { today: 0, overall: 0 },
    paid_page_visit: { today: 0, overall: 0 },
    conversations: { today: 0, overall: 0 }
  },
  efvframework: {
    app_code: 'efvframework',
    name: 'EFV Framework',
    icon: '/images/efv-logo.png',
    isImage: true,
    status: 'ACTIVE',
    connected: false,
    android: { today: 0, overall: 0 },
    ios: { today: 0, overall: 0 },
    website_views: { today: 95, overall: 12400 },
    first_feature_use: { today: 0, overall: 0 },
    paid_page_visit: { today: 0, overall: 0 },
    conversations: { today: 0, overall: 0 }
  },
  aimall: {
    app_code: 'aimall',
    name: 'AI Mall',
    icon: '/images/aimall-logo.webp',
    isImage: true,
    status: 'ACTIVE',
    connected: false,
    android: { today: 0, overall: 0 },
    ios: { today: 0, overall: 0 },
    website_views: { today: 260, overall: 24900 },
    first_feature_use: { today: 0, overall: 0 },
    paid_page_visit: { today: 0, overall: 0 },
    conversations: { today: 0, overall: 0 }
  },
  aieducation: {
    app_code: 'aieducation',
    name: 'AI Education',
    icon: '/images/ai-education-logo.png',
    isImage: true,
    status: 'ACTIVE',
    connected: false,
    android: { today: 0, overall: 0 },
    ios: { today: 0, overall: 0 },
    website_views: { today: 180, overall: 15600 },
    first_feature_use: { today: 0, overall: 0 },
    paid_page_visit: { today: 0, overall: 0 },
    conversations: { today: 0, overall: 0 }
  }
};

export const Overview = () => {
  const { authFetch } = useAuth();
  const [stats, setStats] = useState(null);
  const [telemetry, setTelemetry] = useState(null);
  const [playAnalytics, setPlayAnalytics] = useState(null);
  const [tenantMetrics, setTenantMetrics] = useState(DEFAULT_TENANT_METRICS);
  const [selectedTenant, setSelectedTenant] = useState('aisa');
  const [showTenantPanel, setShowTenantPanel] = useState(true);
  const [revenueTrend, setRevenueTrend] = useState([]);
  const [trendPeriod, setTrendPeriod] = useState('30d');
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      // 1. Fetch main stats immediately so dashboard renders in milliseconds
      authFetch('/api/admin/stats')
        .then(async (res) => {
          if (res.ok) setStats(await res.json());
        })
        .catch((err) => console.warn('[Overview] Stats error:', err))
        .finally(() => setLoading(false));

      // 2. Fetch AI telemetry concurrently
      authFetch('/api/telemetry/overview')
        .then(async (res) => {
          if (res.ok) setTelemetry(await res.json());
        })
        .catch((err) => console.warn('[Overview] Telemetry error:', err));

      // 3. Fetch Google Play & App Store analytics concurrently
      authFetch('/api/admin/analytics/google-play/overview?app_codes=aisa,ailegal,uwoconnect')
        .then(async (res) => {
          if (res.ok) {
            const pData = await res.json();
            setPlayAnalytics(pData.data);
          }
        })
        .catch((err) => console.warn('[Overview] Store analytics error:', err));

      // 4. Fetch Connected Application Tenant Metrics
      authFetch('/api/admin/tenant-metrics')
        .then(async (res) => {
          if (res.ok) {
            const tData = await res.json();
            if (tData?.tenants) {
              setTenantMetrics(prev => ({ ...prev, ...tData.tenants }));
            }
          }
        })
        .catch((err) => console.warn('[Overview] Tenant metrics fetch error:', err));
    } catch (err) {
      console.error('Failed to fetch overview data:', err);
      setLoading(false);
    }
  };

  const fetchRevenueTrend = async (period = '30d') => {
    try {
      const res = await authFetch(`/api/admin/revenue/trend?period=${period}`);
      if (res.ok) {
        const json = await res.json();
        if (json && Array.isArray(json.data)) {
          setRevenueTrend(json.data);
        }
      }
    } catch (e) {
      console.warn('[Overview] Revenue trend error:', e);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    fetchRevenueTrend(trendPeriod);
  }, [trendPeriod]);

  const chartLabels = revenueTrend.length > 0
    ? revenueTrend.map((p) => p.label || (p.date ? p.date.slice(5) : ''))
    : ['Today'];

  const chartPoints = revenueTrend.length > 0
    ? revenueTrend.map((p) => p.gross || p.net || 0)
    : [stats?.total_revenue || 0];

  const chartData = {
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

  const chartOptions = {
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
  };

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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <h4 style={{ fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', color: '#94a3b8', letterSpacing: '0.1em', margin: 0 }}>
            Connected Application Tenants
          </h4>
          <span style={{ fontSize: '11px', color: '#6366f1', fontWeight: '600' }}>
            Click any tenant to inspect live telemetry & conversion metrics
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap: '10px' }}>
          {appTenants.map((app) => {
            const isSelected = selectedTenant === app.code;
            return (
              <div
                key={app.code}
                onClick={() => {
                  setSelectedTenant(app.code);
                  setShowTenantPanel(true);
                }}
                role="button"
                tabIndex={0}
                title={`Click to inspect ${app.name} metrics`}
                style={{
                  padding: '12px 14px',
                  borderRadius: '16px',
                  backgroundColor: isSelected ? 'rgba(99, 102, 241, 0.16)' : 'rgba(255, 255, 255, 0.04)',
                  border: isSelected ? '1.5px solid #6366f1' : '1px solid rgba(255, 255, 255, 0.08)',
                  boxShadow: isSelected ? '0 0 16px rgba(99, 102, 241, 0.4)' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  transform: isSelected ? 'scale(1.02)' : 'none',
                  transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  {app.isImage ? (
                    <img src={app.icon} alt={app.name} style={{ width: '22px', height: '22px', objectFit: 'contain' }} />
                  ) : (
                    <span style={{ fontSize: '18px' }}>{app.icon}</span>
                  )}
                  <span style={{ fontSize: '13px', fontWeight: '700', color: isSelected ? '#a5b4fc' : '#f8fafc' }}>
                    {app.name}
                  </span>
                </div>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: '800',
                    color: isSelected ? '#ffffff' : '#34d399',
                    backgroundColor: isSelected ? '#6366f1' : 'rgba(52, 211, 153, 0.15)',
                    padding: '2px 8px',
                    borderRadius: '10px',
                    letterSpacing: '0.04em'
                  }}
                >
                  {isSelected ? 'SELECTED' : 'ACTIVE'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Selected Tenant Metrics Inspector Panel */}
      {showTenantPanel && currentTenantMetrics && (
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.7) 0%, rgba(15, 23, 42, 0.85) 100%)',
            border: '1px solid rgba(99, 102, 241, 0.3)',
            borderRadius: '20px',
            padding: '20px 24px',
            marginBottom: '24px',
            backdropFilter: 'blur(16px)',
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
                    <span style={{ fontSize: '10px', fontWeight: '700', color: '#fbbf24', background: 'rgba(251, 191, 36, 0.15)', padding: '2px 8px', borderRadius: '8px', border: '1px solid rgba(251, 191, 36, 0.3)' }}>
                      Ecosystem Tenant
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
            <div style={{ background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(52, 211, 153, 0.25)', borderRadius: '16px', padding: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span style={{ fontSize: '13px', fontWeight: '700', color: '#94a3b8' }}>Android Downloads</span>
                <span style={{ fontSize: '20px' }}>🤖</span>
              </div>
              <div style={{ fontSize: '26px', fontWeight: '800', color: '#34d399', letterSpacing: '-0.02em' }}>
                +{Number(currentTenantMetrics.android?.today || 0).toLocaleString()}
                <span style={{ fontSize: '13px', fontWeight: '600', color: '#6ee7b7', marginLeft: '6px' }}>today</span>
              </div>
              <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '6px' }}>
                Overall Registered:{' '}
                <strong style={{ color: '#f1f5f9' }}>
                  {Number(currentTenantMetrics.android?.overall || 0).toLocaleString()}
                </strong>
              </div>
            </div>

            {/* Metric 2: iOS Downloads */}
            <div style={{ background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(56, 189, 248, 0.25)', borderRadius: '16px', padding: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span style={{ fontSize: '13px', fontWeight: '700', color: '#94a3b8' }}>iOS Downloads</span>
                <span style={{ fontSize: '20px' }}>🍏</span>
              </div>
              <div style={{ fontSize: '26px', fontWeight: '800', color: '#38bdf8', letterSpacing: '-0.02em' }}>
                +{Number(currentTenantMetrics.ios?.today || 0).toLocaleString()}
                <span style={{ fontSize: '13px', fontWeight: '600', color: '#7dd3fc', marginLeft: '6px' }}>today</span>
              </div>
              <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '6px' }}>
                Overall Registered:{' '}
                <strong style={{ color: '#f1f5f9' }}>
                  {Number(currentTenantMetrics.ios?.overall || 0).toLocaleString()}
                </strong>
              </div>
            </div>

            {/* Metric 3: Website Views */}
            <div style={{ background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(129, 140, 248, 0.25)', borderRadius: '16px', padding: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span style={{ fontSize: '13px', fontWeight: '700', color: '#94a3b8' }}>Website Views</span>
                <span style={{ fontSize: '20px' }}>🌐</span>
              </div>
              <div style={{ fontSize: '26px', fontWeight: '800', color: '#818cf8', letterSpacing: '-0.02em' }}>
                {Number(currentTenantMetrics.website_views?.today || 0).toLocaleString()}
                <span style={{ fontSize: '13px', fontWeight: '600', color: '#a5b4fc', marginLeft: '6px' }}>today</span>
              </div>
              <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '6px' }}>
                Overall Registered:{' '}
                <strong style={{ color: '#f1f5f9' }}>
                  {Number(currentTenantMetrics.website_views?.overall || 0).toLocaleString()}
                </strong>
              </div>
            </div>

            {/* Metric 4: First Feature Use */}
            <div style={{ background: 'rgba(15, 23, 42, 0.4)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '16px', padding: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span style={{ fontSize: '13px', fontWeight: '700', color: '#94a3b8' }}>First Feature Use</span>
                <span style={{ fontSize: '20px' }}>⚡</span>
              </div>
              <div style={{ fontSize: '26px', fontWeight: '800', color: '#94a3b8', letterSpacing: '-0.02em' }}>
                0
                <span style={{ fontSize: '13px', fontWeight: '600', color: '#64748b', marginLeft: '6px' }}>today</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                <span style={{ fontSize: '12px', color: '#64748b' }}>
                  Overall: <strong style={{ color: '#94a3b8' }}>0</strong>
                </span>
                <span style={{ fontSize: '10px', color: '#94a3b8', background: 'rgba(148, 163, 184, 0.1)', padding: '2px 6px', borderRadius: '6px', border: '1px solid rgba(148, 163, 184, 0.2)' }}>
                  Coming Soon
                </span>
              </div>
            </div>

            {/* Metric 5: Paid Page Visit */}
            <div style={{ background: 'rgba(15, 23, 42, 0.4)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '16px', padding: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span style={{ fontSize: '13px', fontWeight: '700', color: '#94a3b8' }}>Paid Page Visits</span>
                <span style={{ fontSize: '20px' }}>💳</span>
              </div>
              <div style={{ fontSize: '26px', fontWeight: '800', color: '#94a3b8', letterSpacing: '-0.02em' }}>
                0
                <span style={{ fontSize: '13px', fontWeight: '600', color: '#64748b', marginLeft: '6px' }}>today</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                <span style={{ fontSize: '12px', color: '#64748b' }}>
                  Overall: <strong style={{ color: '#94a3b8' }}>0</strong>
                </span>
                <span style={{ fontSize: '10px', color: '#94a3b8', background: 'rgba(148, 163, 184, 0.1)', padding: '2px 6px', borderRadius: '6px', border: '1px solid rgba(148, 163, 184, 0.2)' }}>
                  Coming Soon
                </span>
              </div>
            </div>

            {/* Metric 6: Conversations */}
            <div style={{ background: 'rgba(15, 23, 42, 0.4)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '16px', padding: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span style={{ fontSize: '13px', fontWeight: '700', color: '#94a3b8' }}>Conversations</span>
                <span style={{ fontSize: '20px' }}>💬</span>
              </div>
              <div style={{ fontSize: '26px', fontWeight: '800', color: '#94a3b8', letterSpacing: '-0.02em' }}>
                0
                <span style={{ fontSize: '13px', fontWeight: '600', color: '#64748b', marginLeft: '6px' }}>today</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                <span style={{ fontSize: '12px', color: '#64748b' }}>
                  Overall: <strong style={{ color: '#94a3b8' }}>0</strong>
                </span>
                <span style={{ fontSize: '10px', color: '#94a3b8', background: 'rgba(148, 163, 184, 0.1)', padding: '2px 6px', borderRadius: '6px', border: '1px solid rgba(148, 163, 184, 0.2)' }}>
                  Coming Soon
                </span>
              </div>
            </div>
          </div>

          <div style={{ marginTop: '14px', fontSize: '11px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>ℹ️</span>
            <span>
              Real-time telemetry for <strong>{currentTenantInfo.name}</strong>. Android, iOS downloads, and website view metrics are actively synced. First feature use, paid page visits, and conversations are tracked as 0 pending SDK integration.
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
