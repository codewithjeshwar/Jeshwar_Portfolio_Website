/**
 * JESHWAR D — PORTFOLIO
 * analytics.js — Privacy-first, non-blocking visitor analytics via Supabase
 *
 * Tracks: visitor session, page views, scroll depth, click count,
 * resume downloads, referrer, UTM params, device/browser info.
 * Does NOT use fingerprinting or collect PII beyond what's noted.
 */

'use strict';

// ── Supabase Initialization ────────────────────────────────────────────────
// Supabase JS CDN is loaded via a <script> tag in the HTML or injected below.
// Values come from environment variables replaced at build/deploy time,
// or from window globals set before this script loads.
(function bootstrapSupabase() {
  const url = window.SUPABASE_URL;
  const key = window.SUPABASE_ANON_KEY;
  if (!url || !key || typeof window.supabase === 'undefined') return;

  try {
    window.supabaseClient = window.supabase.createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true },
    });
  } catch (e) {
    console.warn('[Analytics] Supabase init failed:', e.message);
  }
})();

// ── Utility Helpers ────────────────────────────────────────────────────────
const Analytics = {

  // Generate or retrieve a persistent visitor ID (UUID v4)
  getOrCreateVisitorId() {
    const KEY = 'jd_portfolio_vid';
    let vid = localStorage.getItem(KEY);
    if (!vid) {
      vid = crypto.randomUUID ? crypto.randomUUID()
          : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
              const r = Math.random() * 16 | 0;
              return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
            });
      localStorage.setItem(KEY, vid);
    }
    window._visitorId = vid;
    return vid;
  },

  // Detect whether returning or new visitor
  isReturningVisitor() {
    const KEY = 'jd_portfolio_visit_count';
    const count = parseInt(localStorage.getItem(KEY) || '0', 10) + 1;
    localStorage.setItem(KEY, count);
    return count > 1;
  },

  // Parse UTM parameters from URL
  getUTMParams() {
    const params = new URLSearchParams(window.location.search);
    return {
      utm_source:   params.get('utm_source')   || null,
      utm_medium:   params.get('utm_medium')   || null,
      utm_campaign: params.get('utm_campaign') || null,
    };
  },

  // Detect device type based on userAgent + screen size
  getDeviceType() {
    const ua = navigator.userAgent;
    if (/tablet|ipad|playbook|silk/i.test(ua)) return 'tablet';
    if (/mobile|android|iphone|ipod|windows phone/i.test(ua)) return 'mobile';
    return 'desktop';
  },

  // Detect OS
  getOS() {
    const ua = navigator.userAgent;
    if (/windows/i.test(ua)) return 'Windows';
    if (/macintosh|mac os x/i.test(ua)) return 'macOS';
    if (/linux/i.test(ua)) return 'Linux';
    if (/android/i.test(ua)) return 'Android';
    if (/iphone|ipad|ipod/i.test(ua)) return 'iOS';
    return 'Unknown';
  },

  // Detect browser name + version
  getBrowser() {
    const ua = navigator.userAgent;
    let name = 'Unknown', version = '';
    const pairs = [
      [/edg\/(\d+)/i,          'Edge'],
      [/opr\/(\d+)/i,          'Opera'],
      [/chrome\/(\d+)/i,       'Chrome'],
      [/firefox\/(\d+)/i,      'Firefox'],
      [/safari\/(\d+)/i,       'Safari'],
      [/msie (\d+)/i,          'IE'],
      [/trident.*rv:(\d+)/i,   'IE'],
    ];
    for (const [re, n] of pairs) {
      const m = ua.match(re);
      if (m) { name = n; version = m[1]; break; }
    }
    return { name, version };
  },

  // Collect all session data in one object
  buildSessionData(visitorId) {
    const browser   = this.getBrowser();
    const utm       = this.getUTMParams();
    const returning = this.isReturningVisitor();

    return {
      visitor_id:         visitorId,
      is_returning:       returning,
      referrer:           document.referrer || null,
      landing_page:       window.location.pathname,
      browser:            browser.name,
      browser_version:    browser.version,
      os:                 this.getOS(),
      device_type:        this.getDeviceType(),
      screen_resolution:  `${screen.width}x${screen.height}`,
      language:           navigator.language || null,
      timezone:           Intl.DateTimeFormat().resolvedOptions().timeZone || null,
      color_scheme:       window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
      utm_source:         utm.utm_source,
      utm_medium:         utm.utm_medium,
      utm_campaign:       utm.utm_campaign,
      session_start:      new Date().toISOString(),
    };
  },

  // Write session to Supabase
  // Note: anon role only has INSERT (not SELECT) RLS on sessions, so we generate
  // the UUID client-side and insert without .select() to avoid 401/42501 RLS errors.
  async saveSession(data) {
    if (!window.supabaseClient) return null;
    try {
      const sessionId = crypto.randomUUID
        ? crypto.randomUUID()
        : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
            const r = Math.random() * 16 | 0;
            return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
          });
      const { error } = await window.supabaseClient
        .from('sessions')
        .insert([{ id: sessionId, ...data }]);
      if (!error) {
        window._sessionId = sessionId;
        return sessionId;
      }
      console.warn('[Analytics] Session insert failed:', error.message);
    } catch (e) {
      // Silently fail — analytics must not affect UX
    }
    return null;
  },

  // Record a page view
  async recordPageView(sessionId, visitorId) {
    if (!window.supabaseClient) return;
    try {
      await window.supabaseClient.from('page_views').insert([{
        session_id:  sessionId,
        visitor_id:  visitorId,
        page_path:   window.location.pathname,
        page_title:  document.title,
        referrer:    document.referrer || null,
        viewed_at:   new Date().toISOString(),
      }]);
    } catch (_) {}
  },

  // Update session end time & final metrics on page unload
  async updateSessionEnd(sessionId, metrics) {
    if (!window.supabaseClient || !sessionId) return;
    try {
      const body = {
        session_end:       new Date().toISOString(),
        session_duration:  metrics.duration,
        pages_visited:     metrics.pagesVisited,
        max_scroll_depth:  metrics.maxScroll,
        click_count:       metrics.clickCount,
        resume_downloaded: metrics.resumeDownloaded,
        contact_submitted: metrics.contactSubmitted,
      };
      // Use sendBeacon for reliability on unload
      if (navigator.sendBeacon) {
        const payload = JSON.stringify({ sessionId, ...body });
        navigator.sendBeacon(
          `${window.SUPABASE_URL}/functions/v1/update-session`,
          new Blob([payload], { type: 'application/json' })
        );
      } else {
        await window.supabaseClient.from('sessions').update(body).eq('id', sessionId);
      }
    } catch (_) {}
  },
};

// ── Session Metrics Tracker ────────────────────────────────────────────────
const Metrics = {
  startTime:         Date.now(),
  maxScroll:         0,
  clickCount:        0,
  resumeDownloaded:  false,
  contactSubmitted:  false,
  pagesVisited:      [window.location.pathname],

  get duration() {
    return Math.round((Date.now() - this.startTime) / 1000);
  },

  trackScroll() {
    const handler = () => {
      const scrolled = (window.scrollY + window.innerHeight) / document.documentElement.scrollHeight * 100;
      this.maxScroll = Math.max(this.maxScroll, Math.round(scrolled));
    };
    window.addEventListener('scroll', handler, { passive: true });
  },

  trackClicks() {
    document.addEventListener('click', () => this.clickCount++, { capture: true, passive: true });
  },

  trackResumeDownload() {
    document.addEventListener('click', (e) => {
      if (e.target.closest('[download]') || e.target.closest('#downloadResumeBtn, #heroResumeBtn, #navResumeBtn')) {
        this.resumeDownloaded = true;
        // Also record a download event in Supabase
        if (window.supabaseClient && window._sessionId) {
          window.supabaseClient.from('downloads').insert([{
            session_id:  window._sessionId,
            visitor_id:  window._visitorId,
            downloaded_at: new Date().toISOString(),
            source: e.target.id || 'unknown',
          }]).then(() => {}).catch(() => {});
        }
      }
    }, { passive: true });
  },

  trackContactSubmit() {
    document.addEventListener('submit', (e) => {
      if (e.target.id === 'contactForm') this.contactSubmitted = true;
    }, { passive: true });
  },

  snapshot() {
    return {
      duration:          this.duration,
      maxScroll:         this.maxScroll,
      clickCount:        this.clickCount,
      resumeDownloaded:  this.resumeDownloaded,
      contactSubmitted:  this.contactSubmitted,
      pagesVisited:      this.pagesVisited,
    };
  },
};

// ── Main Analytics Init ────────────────────────────────────────────────────
async function initAnalytics() {
  // Run fully async — never block rendering
  await new Promise(r => setTimeout(r, 0));

  const visitorId = Analytics.getOrCreateVisitorId();
  window._visitorCountry = null; // Will be set by server-side if available

  // Build & save session
  const sessionData = Analytics.buildSessionData(visitorId);
  const sessionId   = await Analytics.saveSession(sessionData);

  // Record initial page view
  if (sessionId) {
    await Analytics.recordPageView(sessionId, visitorId);
  }

  // Start metric tracking
  Metrics.trackScroll();
  Metrics.trackClicks();
  Metrics.trackResumeDownload();
  Metrics.trackContactSubmit();

  // Save session metrics on page unload
  window.addEventListener('beforeunload', () => {
    Analytics.updateSessionEnd(sessionId, Metrics.snapshot());
  });

  // Also try to save on visibility hidden (mobile tab switch)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      Analytics.updateSessionEnd(sessionId, Metrics.snapshot());
    }
  });

  console.debug('[Analytics] Session started:', sessionId || 'local-only');
}

// ── Boot ──────────────────────────────────────────────────────────────────
// Use requestIdleCallback if available for minimal performance impact
if (window.requestIdleCallback) {
  window.requestIdleCallback(initAnalytics, { timeout: 3000 });
} else {
  setTimeout(initAnalytics, 500);
}
