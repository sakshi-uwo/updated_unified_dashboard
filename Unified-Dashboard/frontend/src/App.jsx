import React, { useState, useEffect, lazy, Suspense, startTransition } from 'react';
import { useAuth } from './context/AuthContext';
import { Login } from './components/Login';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { startSilentAutoRefresh, triggerManualRefresh } from './utils/dashboardCache';

// Lazy-load tabs so initial bundle is small and switching tabs stays fast
const Overview = lazy(() => import('./components/Overview').then(m => ({ default: m.Overview })));
const OverlapAnalytics = lazy(() => import('./components/OverlapAnalytics').then(m => ({ default: m.OverlapAnalytics })));
const ApplicationKeys = lazy(() => import('./components/ApplicationKeys').then(m => ({ default: m.ApplicationKeys })));
const UserDirectory = lazy(() => import('./components/UserDirectory').then(m => ({ default: m.UserDirectory })));
const RevenuePlans = lazy(() => import('./components/RevenuePlans').then(m => ({ default: m.RevenuePlans })));
const CentralLogs = lazy(() => import('./components/CentralLogs').then(m => ({ default: m.CentralLogs })));
const ApiSandbox = lazy(() => import('./components/ApiSandbox').then(m => ({ default: m.ApiSandbox })));
const ChatTrackingTab = lazy(() => import('./components/ChatTrackingTab').then(m => ({ default: m.ChatTrackingTab })));
const AppDownloadsTab = lazy(() => import('./components/AppDownloadsTab').then(m => ({ default: m.AppDownloadsTab })));
const UnifiedAnalytics = lazy(() => import('./components/UnifiedAnalytics').then(m => ({ default: m.UnifiedAnalytics })));
const AuthTokenTester = lazy(() => import('./components/AuthTokenTester').then(m => ({ default: m.AuthTokenTester })));
const MarketingCampaignsTab = lazy(() => import('./components/MarketingCampaignsTab').then(m => ({ default: m.MarketingCampaignsTab })));

export function App() {
  const { token } = useAuth();
  const [currentTab, setTab] = useState('unified_analytics');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Silent 30-minute auto-refresh scheduler (invisible in UI)
  useEffect(() => {
    if (!token) return;
    return startSilentAutoRefresh();
  }, [token]);

  if (!token) {
    return <Login />;
  }

  const tabTitles = {
    unified_analytics: { title: 'Unified Analytics & Intelligence', subtitle: 'Centralized Multi-Platform Telemetry: GA4 Web, Google Play & GCP Monitoring' },
    overview: { title: 'Dashboard Overview', subtitle: 'Centralized platform analytics and activity monitoring' },
    marketing: { title: 'Marketing Campaigns & Referral Tracking', subtitle: 'Multi-platform UTM link generator, short URLs, QR codes & post reach telemetry across all products' },
    overlap: { title: 'Cross-App Analytics', subtitle: 'Analyze joint user downloads and engagement overlap between apps' },
    auth_tester: { title: 'Unified Auth Service Tester', subtitle: 'Test Central Registration, Login, Token Refresh Rotation & Token Validation' },
    applications: { title: 'Application API Keys', subtitle: 'Manage API credentials for connected standalone applications' },
    chat_tracking: { title: 'AI Chat & User Session Analytics', subtitle: 'Real-time AI prompt tracking, token consumption & user interaction history across Web & Mobile App' },
    app_downloads: { title: 'App Downloads & Installs', subtitle: 'Platform distribution across Android, iOS, Windows and Web PWA' },
    users: { title: 'Central User Directory', subtitle: 'View registered user identities across applications' },
    revenue: { title: 'Revenue & Subscriptions', subtitle: 'Payment transactions (₹ INR) and application subscriptions' },
    logs: { title: 'Central Application Logs', subtitle: 'Real-time security and audit logs from connected apps' },
    sandbox: { title: 'API Sandbox Tester', subtitle: 'Test Unified Backend REST endpoints interactively' },
  };

  const currentActiveTab = tabTitles[currentTab] ? currentTab : 'unified_analytics';
  const activeTabInfo = tabTitles[currentActiveTab];

  const handleTabChange = (newTab) => {
    startTransition(() => {
      setTab(newTab);
    });
    setMobileMenuOpen(false); // Close mobile drawer when user picks a tab
  };

  const handleGlobalRefresh = () => {
    triggerManualRefresh(currentActiveTab);
  };

  // Only show the Header "Refresh Data" button on tabs that do not already have their own Sync/Refresh button
  const tabsWithHeaderRefresh = new Set(['overview', 'overlap', 'users', 'logs', 'applications']);
  const showHeaderRefresh = tabsWithHeaderRefresh.has(currentActiveTab);

  return (
    <div className="app-layout">
      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
        />
      )}

      <Sidebar
        currentTab={currentActiveTab}
        setTab={handleTabChange}
        mobileOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      <div className="main-wrapper">
        <Header
          title={activeTabInfo.title}
          subtitle={activeTabInfo.subtitle}
          onRefresh={showHeaderRefresh ? handleGlobalRefresh : null}
          mobileMenuOpen={mobileMenuOpen}
          onToggleMobileMenu={() => setMobileMenuOpen(prev => !prev)}
        />

        <main className="main-content">
          <Suspense fallback={<div style={{ color: 'var(--text-muted)', padding: '20px' }}>Opening view...</div>}>
            {currentActiveTab === 'unified_analytics' && <UnifiedAnalytics />}
            {currentActiveTab === 'overview' && <Overview />}
            {currentActiveTab === 'marketing' && <MarketingCampaignsTab />}
            {currentActiveTab === 'overlap' && <OverlapAnalytics />}
            {currentActiveTab === 'auth_tester' && <AuthTokenTester />}
            {currentActiveTab === 'applications' && <ApplicationKeys />}
            {currentActiveTab === 'chat_tracking' && <ChatTrackingTab />}
            {currentActiveTab === 'app_downloads' && <AppDownloadsTab />}
            {currentActiveTab === 'users' && <UserDirectory />}
            {currentActiveTab === 'revenue' && <RevenuePlans />}
            {currentActiveTab === 'logs' && <CentralLogs />}
            {currentActiveTab === 'sandbox' && <ApiSandbox />}
          </Suspense>
        </main>
      </div>
    </div>
  );
}

export default App;

