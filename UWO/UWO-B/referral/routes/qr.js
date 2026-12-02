const express = require('express');
const router = express.Router();
const QRCode = require('qrcode');
const RefUser = require('../models/RefUser');
const RefProduct = require('../models/RefProduct');
const { getReferralBaseUrl } = require('../utils/url');

// Helper to escape HTML characters in templates
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Helper to determine initial device type from User-Agent
function detectDevice(userAgent = '') {
  if (/iPad|iPhone|iPod/i.test(userAgent)) return 'ios';
  if (/Android/i.test(userAgent)) return 'android';
  return 'desktop';
}

// @route   GET /u/:userId or /qr/:userId
// @desc    Public, mobile-first Ecosystem Product Showcase page for a user
async function renderShowcasePage(req, res) {
  try {
    const { userId } = req.params;
    const cleanUserId = String(userId || '').trim();

    if (!cleanUserId) {
      return res.status(400).send('User ID is required');
    }

    // Look up user (case-insensitive)
    const user = await RefUser.findOne({ userId: new RegExp(`^${cleanUserId}$`, 'i') });
    if (!user) {
      return res.status(404).send(`
        <!DOCTYPE html>
        <html lang="en">
          <head>
            <meta charset="UTF-8" />
            <meta name="viewport" content="width=device-width, initial-scale=1.0" />
            <title>User Not Found - UWO Ecosystem</title>
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #020617; color: #f8fafc; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; box-sizing: border-box; }
              .card { background: #0f172a; border: 1px solid #1e293b; border-radius: 16px; padding: 32px; max-width: 440px; text-align: center; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5); }
              h1 { font-size: 20px; margin: 0 0 10px; color: #f43f5e; }
              p { font-size: 14px; color: #94a3b8; line-height: 1.5; margin: 0 0 20px; }
              a { display: inline-block; background: #4f46e5; color: white; padding: 10px 20px; border-radius: 10px; text-decoration: none; font-size: 13px; font-weight: 600; }
            </style>
          </head>
          <body>
            <div class="card">
              <h1>Showcase Not Found</h1>
              <p>The referral user <strong>${escapeHtml(cleanUserId)}</strong> does not exist or may have been deactivated.</p>
              <a href="https://uwo24.com">Go to UWO Home</a>
            </div>
          </body>
        </html>
      `);
    }

    // Fetch active products
    const products = await RefProduct.find({ active: true }).sort({ createdAt: -1 }).lean();

    const baseUrl = getReferralBaseUrl(req);
    const showcaseUrl = `${baseUrl}/u/${encodeURIComponent(user.userId)}`;
    const userAgent = req.headers['user-agent'] || '';
    const deviceType = detectDevice(userAgent);

    // Generate QR code data URL for in-page display/modal
    let qrDataUrl = '';
    try {
      qrDataUrl = await QRCode.toDataURL(showcaseUrl, {
        margin: 2,
        scale: 8,
        color: { dark: '#020617', light: '#ffffff' }
      });
    } catch (e) {
      console.warn('[QR] DataURL generation warning:', e.message);
    }

    // Render HTML page
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>${escapeHtml(user.name)} - Official UWO Ecosystem Products</title>
  <meta name="description" content="Explore official UWO ecosystem products recommended by ${escapeHtml(user.name)} (${escapeHtml(user.userId)}). Smart device routing for iOS, Android, and Web." />
  
  <!-- OpenGraph / Social Sharing -->
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${escapeHtml(user.name)}'s UWO Ecosystem Showcase" />
  <meta property="og:description" content="Explore official UWO ecosystem applications (AISA, AI Legal, AI Ads, AI CashFlow, EFV, and corporate platforms)." />
  <meta property="og:url" content="${showcaseUrl}" />
  <meta property="og:site_name" content="UWO Universal Ecosystem" />
  
  <style>
    :root {
      --bg-dark: #020617;
      --card-bg: rgba(15, 23, 42, 0.85);
      --card-border: #1e293b;
      --accent: #6366f1;
      --accent-hover: #4f46e5;
      --text-main: #f8fafc;
      --text-muted: #94a3b8;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
    body {
      background-color: var(--bg-dark);
      background-image: 
        radial-gradient(at 0% 0%, rgba(99, 102, 241, 0.15) 0px, transparent 50%),
        radial-gradient(at 100% 100%, rgba(168, 85, 247, 0.12) 0px, transparent 50%);
      background-attachment: fixed;
      color: var(--text-main);
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 16px 16px 40px;
    }
    .container {
      width: 100%;
      max-width: 680px;
      margin: 0 auto;
    }
    .header-card {
      background: var(--card-bg);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid var(--card-border);
      border-radius: 20px;
      padding: 24px;
      text-align: center;
      box-shadow: 0 10px 30px rgba(0,0,0,0.5);
      margin-bottom: 18px;
      position: relative;
      overflow: hidden;
    }
    .header-card::before {
      content: "";
      position: absolute;
      top: 0; left: 0; right: 0; height: 3px;
      background: linear-gradient(90deg, #6366f1, #a855f7, #ec4899);
    }
    .brand-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 12px;
      background: rgba(99, 102, 241, 0.15);
      border: 1px solid rgba(99, 102, 241, 0.3);
      border-radius: 100px;
      color: #818cf8;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      margin-bottom: 12px;
    }
    .user-avatar {
      width: 60px;
      height: 60px;
      background: linear-gradient(135deg, #4f46e5, #9333ea);
      border-radius: 18px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
      font-weight: bold;
      color: white;
      margin: 0 auto 12px;
      box-shadow: 0 8px 16px rgba(79, 70, 229, 0.3);
    }
    h1 {
      font-size: 22px;
      font-weight: 800;
      letter-spacing: -0.02em;
      margin-bottom: 4px;
    }
    .user-badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      background: #1e293b;
      padding: 3px 10px;
      border-radius: 8px;
      font-family: monospace;
      font-size: 12px;
      color: #cbd5e1;
      margin-bottom: 10px;
    }
    .verified-icon {
      color: #38bdf8;
      font-size: 13px;
    }
    p.subtitle {
      font-size: 13px;
      color: var(--text-muted);
      line-height: 1.5;
      max-width: 480px;
      margin: 0 auto 16px;
    }
    .actions-bar {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .btn-secondary {
      background: #1e293b;
      border: 1px solid #334155;
      color: #e2e8f0;
      font-size: 12px;
      font-weight: 600;
      padding: 8px 14px;
      border-radius: 10px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      text-decoration: none;
      transition: all 0.2s ease;
    }
    .btn-secondary:hover {
      background: #334155;
      color: white;
    }
    .device-pill {
      background: rgba(15, 23, 42, 0.6);
      border: 1px solid rgba(51, 65, 85, 0.6);
      border-radius: 12px;
      padding: 10px 14px;
      font-size: 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 18px;
      color: #cbd5e1;
    }
    .device-indicator {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-weight: 600;
    }
    .status-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #10b981;
      box-shadow: 0 0 8px #10b981;
    }
    .section-title {
      font-size: 14px;
      font-weight: 700;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-bottom: 12px;
      padding-left: 4px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .product-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .product-card {
      background: var(--card-bg);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border: 1px solid var(--card-border);
      border-radius: 16px;
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
      position: relative;
    }
    .product-card:hover {
      border-color: rgba(99, 102, 241, 0.5);
      transform: translateY(-2px);
      box-shadow: 0 12px 24px -6px rgba(0, 0, 0, 0.4);
    }
    .product-header {
      display: flex;
      align-items: flex-start;
      gap: 14px;
    }
    .product-icon {
      width: 44px;
      height: 44px;
      background: linear-gradient(135deg, rgba(99, 102, 241, 0.2), rgba(168, 85, 247, 0.2));
      border: 1px solid rgba(99, 102, 241, 0.3);
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      flex-shrink: 0;
    }
    .product-info {
      flex: 1;
      min-width: 0;
    }
    .product-name {
      font-size: 16px;
      font-weight: 700;
      color: white;
      margin-bottom: 4px;
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .product-desc {
      font-size: 12.5px;
      color: #94a3b8;
      line-height: 1.45;
    }
    .platform-tags {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      margin-top: 4px;
    }
    .badge {
      font-size: 10px;
      font-weight: 600;
      padding: 2.5px 7px;
      border-radius: 6px;
      border: 1px solid transparent;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .badge-web { background: rgba(59, 130, 246, 0.15); border-color: rgba(59, 130, 246, 0.3); color: #60a5fa; }
    .badge-android { background: rgba(34, 197, 94, 0.15); border-color: rgba(34, 197, 94, 0.3); color: #4ade80; }
    .badge-ios { background: rgba(248, 250, 252, 0.12); border-color: rgba(248, 250, 252, 0.25); color: #f1f5f9; }
    
    .btn-action {
      background: linear-gradient(135deg, #4f46e5, #6366f1);
      color: white;
      border: none;
      padding: 12px 18px;
      border-radius: 12px;
      font-size: 13.5px;
      font-weight: 700;
      text-align: center;
      text-decoration: none;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(79, 70, 229, 0.35);
      transition: all 0.2s ease;
      width: 100%;
    }
    .btn-action:hover {
      background: linear-gradient(135deg, #4338ca, #4f46e5);
      box-shadow: 0 6px 20px rgba(79, 70, 229, 0.5);
      transform: translateY(-1px);
    }
    .footer {
      text-align: center;
      margin-top: 32px;
      color: #64748b;
      font-size: 12px;
      line-height: 1.6;
    }
    .footer a {
      color: #818cf8;
      text-decoration: none;
    }
    .footer a:hover {
      text-decoration: underline;
    }

    /* Modal for QR Code */
    .modal-overlay {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.75);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      z-index: 100;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    .modal-card {
      background: #0f172a;
      border: 1px solid #334155;
      border-radius: 20px;
      padding: 24px;
      max-width: 380px;
      width: 100%;
      text-align: center;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7);
      position: relative;
    }
    .modal-close {
      position: absolute;
      top: 14px;
      right: 14px;
      background: #1e293b;
      border: none;
      color: #94a3b8;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      cursor: pointer;
      font-size: 18px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .qr-frame {
      background: white;
      padding: 14px;
      border-radius: 16px;
      display: inline-block;
      margin: 16px auto;
      box-shadow: 0 8px 20px rgba(0,0,0,0.4);
    }
    .qr-frame img {
      width: 200px;
      height: 200px;
      display: block;
    }
  </style>
</head>
<body>
  <div class="container">
    <!-- Header Card -->
    <div class="header-card">
      <div class="brand-pill">
        <span>✨ UWO Universal Ecosystem</span>
      </div>
      <div class="user-avatar">
        ${escapeHtml((user.name || 'U').charAt(0).toUpperCase())}
      </div>
      <h1>${escapeHtml(user.name)}</h1>
      <div class="user-badge">
        <span>${escapeHtml(user.userId)}</span>
        <span class="verified-icon">✓</span>
      </div>
      <p class="subtitle">
        Explore official technology, AI, and enterprise applications in the UWO ecosystem. Tap any product to launch directly on your device.
      </p>
      
      <div class="actions-bar">
        <button class="btn-secondary" onclick="shareShowcase()">
          <span>📤 Share Showcase</span>
        </button>
        <button class="btn-secondary" onclick="copyShowcaseLink()">
          <span id="copy-btn-text">📋 Copy Link</span>
        </button>
        <button class="btn-secondary" onclick="openQrModal()">
          <span>📱 View QR</span>
        </button>
      </div>
    </div>

    <!-- Live Device Detection Pill -->
    <div class="device-pill">
      <div class="device-indicator">
        <span class="status-dot"></span>
        <span id="device-label">Detecting device...</span>
      </div>
      <span style="font-size: 11px; color: #94a3b8;">Smart Device Routing Active</span>
    </div>

    <!-- Products Catalog -->
    <div class="section-title">
      <span>Official Ecosystem Products (${products.length})</span>
      <span style="font-size: 11px; font-weight: normal; text-transform: none; color: #64748b;">Tap to open</span>
    </div>

    <div class="product-list">
      ${products.length === 0 ? `
        <div class="product-card" style="text-align: center; padding: 32px 16px;">
          <p style="color: #94a3b8; font-size: 14px;">No active products are currently configured in this ecosystem.</p>
        </div>
      ` : products.map((prod) => {
        const hasWeb = Boolean(prod.webUrl && prod.webUrl.trim());
        const hasAndroid = Boolean(prod.androidUrl && prod.androidUrl.trim());
        const hasIos = Boolean(prod.iosUrl && prod.iosUrl.trim());
        
        // Product slug or id
        const prodSlug = prod.slug || String(prod._id);
        const redirectUrl = `${baseUrl}/r/u/${encodeURIComponent(user.userId)}/${encodeURIComponent(prodSlug)}`;

        // Initial server-rendered button label based on detected device
        let buttonLabel = 'Launch Web App';
        let buttonIcon = '🌐';
        if (deviceType === 'android') {
          if (hasAndroid) {
            buttonLabel = 'Get on Google Play';
            buttonIcon = '🤖';
          } else {
            buttonLabel = 'Launch Web App';
            buttonIcon = '🌐';
          }
        } else if (deviceType === 'ios') {
          if (hasIos) {
            buttonLabel = 'Download on App Store';
            buttonIcon = '🍎';
          } else {
            buttonLabel = 'Launch Web App';
            buttonIcon = '🌐';
          }
        }

        return `
        <div class="product-card">
          <div class="product-header">
            <div class="product-icon">
              <span>${escapeHtml((prod.name || 'P').slice(0, 2).toUpperCase())}</span>
            </div>
            <div class="product-info">
              <div class="product-name">
                <span>${escapeHtml(prod.name)}</span>
              </div>
              <p class="product-desc">${escapeHtml(prod.description || 'Official UWO Ecosystem Application')}</p>
              
              <div class="platform-tags">
                ${hasWeb ? '<span class="badge badge-web">🌐 Web</span>' : ''}
                ${hasAndroid ? '<span class="badge badge-android">🤖 Android</span>' : ''}
                ${hasIos ? '<span class="badge badge-ios">🍎 iOS</span>' : ''}
              </div>
            </div>
          </div>

          <a 
            href="${redirectUrl}"
            class="btn-action dynamic-action-btn"
            data-has-web="${hasWeb}"
            data-has-android="${hasAndroid}"
            data-has-ios="${hasIos}"
          >
            <span class="btn-icon">${buttonIcon}</span>
            <span class="btn-text">${buttonLabel}</span>
            <span style="margin-left: auto; font-size: 16px;">→</span>
          </a>
        </div>
        `;
      }).join('')}
    </div>

    <!-- Footer -->
    <div class="footer">
      <p>Powered by <a href="https://uwo24.com" target="_blank" rel="noopener">UWO™ Universal Ecosystem</a></p>
      <p style="margin-top: 4px; font-size: 11px;">Centralized referral & app attribution router • All rights reserved</p>
    </div>
  </div>

  <!-- QR Code Modal -->
  <div id="qrModal" class="modal-overlay" onclick="closeQrModal(event)">
    <div class="modal-card" onclick="event.stopPropagation()">
      <button class="modal-close" onclick="closeQrModal()">&times;</button>
      <h3 style="font-size: 16px; font-weight: 700; margin-bottom: 4px;">Ecosystem Referral QR</h3>
      <p style="font-size: 12px; color: #94a3b8;">Scan with any phone camera to view all products</p>
      
      <div class="qr-frame">
        <img src="${qrDataUrl}" alt="UWO Ecosystem QR Code" />
      </div>

      <div style="font-size: 11px; font-family: monospace; color: #94a3b8; word-break: break-all; margin-bottom: 16px;">
        ${showcaseUrl}
      </div>

      <a href="${baseUrl}/api/qr/image/${encodeURIComponent(user.userId)}?download=true" class="btn-secondary" style="width: 100%; justify-content: center; background: #4f46e5; border-color: #4f46e5; color: white;">
        <span>📥 Download QR Code (PNG)</span>
      </a>
    </div>
  </div>

  <script>
    // Client-side precise device detection and button adaptation
    (function() {
      const ua = navigator.userAgent || '';
      let detected = 'desktop';
      let label = '💻 Detected: Web / Desktop';

      if (/iPad|iPhone|iPod/i.test(ua)) {
        detected = 'ios';
        label = '📱 Detected: Apple iOS (App Store links active)';
      } else if (/Android/i.test(ua)) {
        detected = 'android';
        label = '🤖 Detected: Android (Google Play links active)';
      } else {
        label = '💻 Detected: Desktop / Web (Web application links active)';
      }

      const deviceLabelEl = document.getElementById('device-label');
      if (deviceLabelEl) {
        deviceLabelEl.textContent = label;
      }

      // Update action buttons dynamically according to visitor device
      const buttons = document.querySelectorAll('.dynamic-action-btn');
      buttons.forEach(btn => {
        const hasWeb = btn.getAttribute('data-has-web') === 'true';
        const hasAndroid = btn.getAttribute('data-has-android') === 'true';
        const hasIos = btn.getAttribute('data-has-ios') === 'true';

        const iconEl = btn.querySelector('.btn-icon');
        const textEl = btn.querySelector('.btn-text');

        if (detected === 'android') {
          if (hasAndroid) {
            if (iconEl) iconEl.textContent = '🤖';
            if (textEl) textEl.textContent = 'Get on Google Play';
          } else if (hasWeb) {
            if (iconEl) iconEl.textContent = '🌐';
            if (textEl) textEl.textContent = 'Launch Web App';
          }
        } else if (detected === 'ios') {
          if (hasIos) {
            if (iconEl) iconEl.textContent = '🍎';
            if (textEl) textEl.textContent = 'Download on App Store';
          } else if (hasWeb) {
            if (iconEl) iconEl.textContent = '🌐';
            if (textEl) textEl.textContent = 'Launch Web App';
          }
        } else {
          if (hasWeb) {
            if (iconEl) iconEl.textContent = '🌐';
            if (textEl) textEl.textContent = 'Launch Web App';
          } else if (hasAndroid) {
            if (iconEl) iconEl.textContent = '🤖';
            if (textEl) textEl.textContent = 'View on Google Play';
          } else if (hasIos) {
            if (iconEl) iconEl.textContent = '🍎';
            if (textEl) textEl.textContent = 'View on App Store';
          }
        }
      });
    })();

    // Copy link function
    function copyShowcaseLink() {
      const url = "${showcaseUrl}";
      navigator.clipboard.writeText(url).then(() => {
        const textEl = document.getElementById('copy-btn-text');
        if (textEl) {
          textEl.textContent = '✓ Copied!';
          setTimeout(() => { textEl.textContent = '📋 Copy Link'; }, 2000);
        }
      }).catch(() => {
        prompt('Copy this link:', url);
      });
    }

    // Share showcase function
    function shareShowcase() {
      const url = "${showcaseUrl}";
      if (navigator.share) {
        navigator.share({
          title: "${escapeHtml(user.name)} - UWO Ecosystem",
          text: "Check out all official UWO ecosystem products recommended by ${escapeHtml(user.name)}:",
          url: url
        }).catch(() => {});
      } else {
        const whatsappUrl = "https://api.whatsapp.com/send?text=" + encodeURIComponent("Check out official UWO ecosystem apps: " + url);
        window.open(whatsappUrl, '_blank');
      }
    }

    // Modal controls
    function openQrModal() {
      const modal = document.getElementById('qrModal');
      if (modal) modal.style.display = 'flex';
    }
    function closeQrModal() {
      const modal = document.getElementById('qrModal');
      if (modal) modal.style.display = 'none';
    }
  </script>
</body>
</html>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    return res.send(html);
  } catch (error) {
    console.error('Showcase page error:', error);
    res.status(500).send('Internal Server Error rendering showcase');
  }
}

// @route   GET /api/qr/user/:userId
// @desc    Get user referral QR code data and showcase metadata in JSON
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const cleanUserId = String(userId || '').trim();

    const user = await RefUser.findOne({ userId: new RegExp(`^${cleanUserId}$`, 'i') });
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const baseUrl = getReferralBaseUrl(req);
    const showcaseUrl = `${baseUrl}/u/${encodeURIComponent(user.userId)}`;

    const qrDataUrl = await QRCode.toDataURL(showcaseUrl, {
      margin: 2,
      scale: 10,
      color: { dark: '#020617', light: '#ffffff' },
    });

    res.json({
      success: true,
      user: {
        userId: user.userId,
        name: user.name,
        email: user.email,
      },
      showcaseUrl,
      qrDataUrl,
      downloadPngUrl: `${baseUrl}/api/qr/image/${encodeURIComponent(user.userId)}?download=true`,
      downloadSvgUrl: `${baseUrl}/api/qr/svg/${encodeURIComponent(user.userId)}?download=true`,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @route   GET /api/qr/image/:userId
// @desc    Stream or download PNG QR code image
router.get('/image/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const cleanUserId = String(userId || '').trim();

    const user = await RefUser.findOne({ userId: new RegExp(`^${cleanUserId}$`, 'i') });
    if (!user) {
      return res.status(404).send('User not found');
    }

    const baseUrl = getReferralBaseUrl(req);
    const showcaseUrl = `${baseUrl}/u/${encodeURIComponent(user.userId)}`;
    const size = parseInt(req.query.size, 10) || 512;

    const buffer = await QRCode.toBuffer(showcaseUrl, {
      type: 'png',
      width: size,
      margin: 2,
      color: { dark: '#020617', light: '#ffffff' },
    });

    res.setHeader('Content-Type', 'image/png');
    if (req.query.download === 'true') {
      res.setHeader('Content-Disposition', `attachment; filename="uwo-ecosystem-qr-${user.userId}.png"`);
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.send(buffer);
  } catch (error) {
    res.status(500).send('Error generating QR image');
  }
});

// @route   GET /api/qr/svg/:userId
// @desc    Stream or download SVG QR code
router.get('/svg/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const cleanUserId = String(userId || '').trim();

    const user = await RefUser.findOne({ userId: new RegExp(`^${cleanUserId}$`, 'i') });
    if (!user) {
      return res.status(404).send('User not found');
    }

    const baseUrl = getReferralBaseUrl(req);
    const showcaseUrl = `${baseUrl}/u/${encodeURIComponent(user.userId)}`;

    const svgString = await QRCode.toString(showcaseUrl, {
      type: 'svg',
      margin: 2,
      color: { dark: '#020617', light: '#ffffff' },
    });

    res.setHeader('Content-Type', 'image/svg+xml');
    if (req.query.download === 'true') {
      res.setHeader('Content-Disposition', `attachment; filename="uwo-ecosystem-qr-${user.userId}.svg"`);
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.send(svgString);
  } catch (error) {
    res.status(500).send('Error generating QR SVG');
  }
});

// @route   GET /api/qr/showcase/:userId
// @desc    JSON endpoint returning products list and user-attributed links
router.get('/showcase/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const cleanUserId = String(userId || '').trim();

    const user = await RefUser.findOne({ userId: new RegExp(`^${cleanUserId}$`, 'i') });
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const products = await RefProduct.find({ active: true }).sort({ createdAt: -1 }).lean();
    const baseUrl = getReferralBaseUrl(req);

    const items = products.map((prod) => ({
      _id: prod._id,
      name: prod.name,
      slug: prod.slug,
      description: prod.description,
      hasWeb: Boolean(prod.webUrl && prod.webUrl.trim()),
      hasAndroid: Boolean(prod.androidUrl && prod.androidUrl.trim()),
      hasIos: Boolean(prod.iosUrl && prod.iosUrl.trim()),
      webUrl: prod.webUrl,
      androidUrl: prod.androidUrl,
      iosUrl: prod.iosUrl,
      smartRedirectUrl: `${baseUrl}/r/u/${encodeURIComponent(user.userId)}/${encodeURIComponent(prod.slug || String(prod._id))}`,
    }));

    res.json({
      success: true,
      user: {
        userId: user.userId,
        name: user.name,
      },
      showcaseUrl: `${baseUrl}/u/${encodeURIComponent(user.userId)}`,
      products: items,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Mount HTML showcase renderers
router.get('/:userId', renderShowcasePage);

module.exports = router;
