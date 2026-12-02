require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { getUnifiedDb, closeUnifiedDb } = require('../unified_routes/db');

const AI_LEGAL_WEB = 'https://ailegal.aisa24.com';
const AI_LEGAL_PLAY_BASE = 'https://play.google.com/store/apps/details?id=com.uwo.ailegal&pcampaignid=web_share';
const AI_LEGAL_IOS = 'https://apps.apple.com/app/id6797449251';

const CAMPAIGNS = [
  {
    slug: 'ai_legal',
    short_url: 'https://admin.uwo24.com/r/ai_legal',
    base_url: 'https://admin.uwo24.com',
    campaign_name: 'Manoj Sanpal',
    post_name: 'Manoj Sanpal',
    platform: 'influencer',
    forceName: true,
  },
  {
    slug: 'ailegal',
    short_url: 'https://admin.uwo24.com/r/ailegal',
    base_url: 'https://admin.uwo24.com',
    campaign_name: 'AI Legal Official',
    post_name: 'ailegal',
    platform: 'other',
  },
  {
    slug: 'ailegal_',
    short_url: 'https://admin.uwo24.com/r/ailegal_',
    base_url: 'https://admin.uwo24.com',
    campaign_name: 'AI Legal Promo',
    post_name: 'ailegal_',
    platform: 'other',
  },
  {
    slug: 'ailegall',
    short_url: 'https://admin.uwo24.com/r/ailegall',
    base_url: 'https://admin.uwo24.com',
    campaign_name: 'AI Legal Direct',
    post_name: 'ailegall',
    platform: 'other',
  },
  {
    slug: 'ailegall4',
    short_url: 'https://admin.uwo24.com/r/ailegall4',
    base_url: 'https://admin.uwo24.com',
    campaign_name: 'AI Legal Campaign 4',
    post_name: 'ailegall4',
    platform: 'other',
  },
  {
    slug: 'ailegall5',
    short_url: 'https://admin.uwo24.com/r/ailegall5',
    base_url: 'https://admin.uwo24.com',
    campaign_name: 'AI Legal Campaign 5',
    post_name: 'ailegall5',
    platform: 'other',
  },
  {
    slug: 'ai-legal',
    short_url: 'https://admin.uwo24.com/r/ai-legal',
    base_url: 'https://admin.uwo24.com',
    campaign_name: 'AI Legal Primary',
    post_name: 'ai-legal',
    platform: 'other',
  },
  {
    slug: 'ai-legal7',
    short_url: 'https://admin.uwo24.com/r/ai-legal7',
    base_url: 'https://admin.uwo24.com',
    campaign_name: 'AI Legal Campaign 7',
    post_name: 'ai-legal7',
    platform: 'other',
  },
  {
    slug: 'ai-legal8',
    short_url: 'https://admin.uwo24.com/r/ai-legal8',
    base_url: 'https://admin.uwo24.com',
    campaign_name: 'AI Legal Campaign 8',
    post_name: 'ai-legal8',
    platform: 'other',
  },
  {
    slug: 'ai-legal9',
    short_url: 'https://admin.uwo24.com/r/ai-legal9',
    base_url: 'https://admin.uwo24.com',
    campaign_name: 'AI Legal Campaign 9',
    post_name: 'ai-legal9',
    platform: 'other',
  },
  {
    slug: 'meta_ads_ailegal',
    short_url: 'https://ailegal.aisa24.com/r/meta_ads_ailegal',
    base_url: 'https://ailegal.aisa24.com',
    campaign_name: 'Meta Ads — AI Legal',
    post_name: 'meta_ads_ailegal',
    platform: 'meta_ads',
  },
  {
    slug: 'google_ads_ailegal',
    short_url: 'https://ailegal.aisa24.com/r/google_ads_ailegal',
    base_url: 'https://ailegal.aisa24.com',
    campaign_name: 'Google Ads — AI Legal',
    post_name: 'google_ads_ailegal',
    platform: 'google_ads',
  },
  {
    slug: 'google_ads_ailegal2',
    short_url: 'https://ailegal.aisa24.com/r/google_ads_ailegal2',
    base_url: 'https://ailegal.aisa24.com',
    campaign_name: 'Google Ads — AI Legal 2',
    post_name: 'google_ads_ailegal2',
    platform: 'google_ads',
  },
];

async function main() {
  const db = await getUnifiedDb();
  const now = new Date();

  // Also ensure existing active referral links have status='active'
  await db.collection('marketing_links').updateMany(
    { is_active: true, status: { $exists: false } },
    { $set: { status: 'active' } }
  );

  for (const item of CAMPAIGNS) {
    const androidUrl = `${AI_LEGAL_PLAY_BASE}&referrer=utm_source%3D${encodeURIComponent(item.platform)}%26utm_campaign%3D${encodeURIComponent(item.slug)}%26ref%3D${encodeURIComponent(item.slug)}`;

    const setFields = {
      slug: item.slug,
      code: item.slug,
      short_url: item.short_url,
      base_url: item.base_url,
      product_id: 'ailegal',
      product_code: 'ailegal',
      product_name: 'AI-Legal',
      target_url: AI_LEGAL_WEB,
      web_url: AI_LEGAL_WEB,
      full_destination_url: AI_LEGAL_WEB,
      android_url: androidUrl,
      ios_url: AI_LEGAL_IOS,
      is_smart_link: true,
      status: 'active',
      is_active: true,
      updated_at: now,
    };

    const setOnInsertFields = {
      platform: item.platform,
      utm_source: item.platform,
      utm_medium: item.platform.includes('ads') ? 'cpc' : 'referral',
      utm_campaign: item.campaign_name,
      created_at: now,
      clicks_count: 0,
      total_clicks: 0,
      unique_clicks: 0,
      installs_count: 0,
      total_downloads: 0,
      android_downloads: 0,
      ios_downloads: 0,
      unique_installs: 0,
      conversions_count: 0,
    };

    if (item.forceName) {
      setFields.campaign_name = item.campaign_name;
      setOnInsertFields.post_name = item.post_name;
    } else {
      setOnInsertFields.campaign_name = item.campaign_name;
      setOnInsertFields.post_name = item.post_name;
    }

    const res = await db.collection('marketing_links').updateOne(
      { slug: item.slug },
      {
        $set: setFields,
        $setOnInsert: setOnInsertFields,
      },
      { upsert: true }
    );

    console.log(`✅ Activated [${item.slug}] -> ${item.short_url} (Campaign: "${item.campaign_name}") [upserted=${Boolean(res.upsertedId)}, modified=${res.modifiedCount}]`);
  }

  const totalActive = await db.collection('marketing_links').countDocuments({ status: 'active' });
  console.log(`\n🎉 Done! Total active marketing_links in unified_service_db: ${totalActive}`);
  await closeUnifiedDb();
}

main().catch((err) => {
  console.error('❌ Error activating campaigns:', err);
  process.exit(1);
});

