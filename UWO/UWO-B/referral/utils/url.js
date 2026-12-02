function getReferralBaseUrl(req) {
  const host = req.get ? req.get('host') || '' : (req.headers ? req.headers.host || '' : '');
  if (host.includes('localhost') || host.includes('127.0.0.1')) {
    const proto = req.protocol || (req.headers && req.headers['x-forwarded-proto']) || 'http';
    return `${proto}://${host}`;
  }
  if (process.env.REFERRAL_BASE_URL && !process.env.REFERRAL_BASE_URL.includes('admin.uwo24.com')) {
    return process.env.REFERRAL_BASE_URL.replace(/\/+$/, '');
  }
  return 'https://uwo24.com';
}

module.exports = { getReferralBaseUrl };
