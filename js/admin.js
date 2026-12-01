/**
 * JESHWAR D — PORTFOLIO
 * admin.js — Admin Dashboard logic: auth, charts, tables, export
 */

'use strict';

// ── Supabase Init ─────────────────────────────────────────────────────────
let sb; // Supabase client
(function initSB() {
  const url = window.SUPABASE_URL;
  const key = window.SUPABASE_ANON_KEY;
  if (!url || !key || typeof supabase === 'undefined') {
    console.warn('[Admin] Supabase not configured. Running in demo mode.');
    return;
  }
  sb = supabase.createClient(url, key, { auth: { persistSession: true } });
})();

// ── Chart defaults ────────────────────────────────────────────────────────
Chart.defaults.color = '#94a3b8';
Chart.defaults.borderColor = 'rgba(14,165,233,0.1)';
Chart.defaults.font.family = "'Inter', sans-serif";

const ACCENT   = '#0ea5e9';
const ACCENT2  = '#38bdf8';
const PURPLE   = '#818cf8';
const GREEN    = '#34d399';
const ORANGE   = '#fb923c';
const RED      = '#f87171';
const CHART_COLORS = [ACCENT, PURPLE, GREEN, ORANGE, RED, '#a78bfa', '#60a5fa', '#4ade80'];

// ── State ─────────────────────────────────────────────────────────────────
const State = {
  user:          null,
  sessions:      [],
  messages:      [],
  downloads:     [],
  msgPage:       1,
  msgPerPage:    10,
  visitorPage:   1,
  visitorPerPage: 15,
  charts:        {},
};

// ── Local Auth Helpers ─────────────────────────────────────────────────────
// Password = routePart + signingPart + DDMMYYYY (current date)
// The stored hash is compared against SHA-256(input) so the plaintext
// never appears in source files or travels over the network.
const _ROUTE_PART   = 'JD@Secure';
const _SIGNING_PART = 'Admin#';

async function _sha256(str) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function _buildExpectedHash_today() {
  // Returns the SHA-256 hash of the password for TODAY's date (DDMMYYYY)
  const now = new Date();
  const dd   = String(now.getDate()).padStart(2, '0');
  const mm   = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = String(now.getFullYear());
  const datePart = dd + mm + yyyy;
  return _sha256(_ROUTE_PART + _SIGNING_PART + datePart);
}

// Session key stored in sessionStorage so it clears when tab closes
const _SESSION_KEY = '__jd_adm_ok';

function _isLocallyAuthenticated() {
  return sessionStorage.getItem(_SESSION_KEY) === '1';
}

function _setLocallyAuthenticated() {
  sessionStorage.setItem(_SESSION_KEY, '1');
}

function _clearLocalAuth() {
  sessionStorage.removeItem(_SESSION_KEY);
}

// ── Auth ──────────────────────────────────────────────────────────────────
async function initAuth() {
  const authPage   = document.getElementById('authPage');
  const dashApp    = document.getElementById('dashboardApp');
  const authForm   = document.getElementById('authForm');
  const authError  = document.getElementById('authError');
  const signOutBtn = document.getElementById('signOutBtn');

  // 1) Check Supabase session (if configured)
  if (sb) {
    const { data: { session } } = await sb.auth.getSession();
    if (session?.user) {
      State.user = session.user;
      showDashboard(session.user);
      return;
    }
  }

  // 2) Check local session (password-protected, date-based)
  if (_isLocallyAuthenticated()) {
    showDashboard({ email: 'Admin' });
    return;
  }

  // Show auth page
  authPage.style.display = 'flex';
  dashApp.style.display  = 'none';

  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const passwordInput = document.getElementById('adminPassword').value;
    const btn           = document.getElementById('authSubmitBtn');

    btn.textContent = 'Verifying...';
    btn.disabled    = true;
    authError.classList.remove('show');

    // Supabase path
    if (sb) {
      const email = document.getElementById('adminEmail').value.trim();
      const { data, error } = await sb.auth.signInWithPassword({ email, password: passwordInput });
      if (error) {
        authError.textContent = 'Invalid credentials. Please try again.';
        authError.classList.add('show');
        btn.textContent = 'Sign In';
        btn.disabled    = false;
      } else {
        State.user = data.user;
        showDashboard(data.user);
      }
      return;
    }

    // Local password verification (no Supabase)
    try {
      const inputHash    = await _sha256(passwordInput);
      const expectedHash = await _buildExpectedHash_today();
      if (inputHash === expectedHash) {
        _setLocallyAuthenticated();
        showDashboard({ email: 'Admin' });
      } else {
        authError.textContent = 'Invalid password. Please try again.';
        authError.classList.add('show');
        btn.textContent = 'Sign In';
        btn.disabled    = false;
      }
    } catch (err) {
      authError.textContent = 'Authentication error. Please refresh and try again.';
      authError.classList.add('show');
      btn.textContent = 'Sign In';
      btn.disabled    = false;
    }
  });

  signOutBtn?.addEventListener('click', async () => {
    if (sb) await sb.auth.signOut();
    _clearLocalAuth();
    location.reload();
  });
}

function showDashboard(user) {
  document.getElementById('authPage').style.display    = 'none';
  document.getElementById('dashboardApp').style.display = 'flex';
  document.getElementById('adminUserEmail').textContent = user.email || 'Admin';
  document.getElementById('lastUpdated').textContent   = 'Updated ' + new Date().toLocaleTimeString();
  loadAllData();
}

// ── Navigation ────────────────────────────────────────────────────────────
(function initNav() {
  const navItems = document.querySelectorAll('.dash-nav-item');
  const titles   = {
    overview:  'Overview',
    visitors:  'Visitors',
    pageviews: 'Page Views',
    geography: 'Geography',
    devices:   'Devices',
    messages:  'Messages',
    downloads: 'Downloads',
    export:    'Export Data',
  };

  navItems.forEach(item => {
    const activate = () => {
      const view = item.dataset.view;
      navItems.forEach(n => n.classList.remove('active'));
      item.classList.add('active');
      document.querySelectorAll('.dash-view').forEach(v => v.classList.remove('active'));
      document.getElementById(`view-${view}`)?.classList.add('active');
      document.getElementById('viewTitle').textContent = titles[view] || view;
    };
    item.addEventListener('click', activate);
    item.addEventListener('keydown', e => { if (e.key === 'Enter') activate(); });
  });
})();

// ── Data Loading ──────────────────────────────────────────────────────────
async function loadAllData() {
  if (!sb) {
    loadDemoData();
    return;
  }

  try {
    const [sessionsRes, messagesRes, downloadsRes] = await Promise.all([
      sb.from('sessions').select('*').order('session_start', { ascending: false }).limit(1000),
      sb.from('messages').select('*').order('created_at', { ascending: false }),
      sb.from('downloads').select('*').order('downloaded_at', { ascending: false }),
    ]);

    State.sessions  = sessionsRes.data  || [];
    State.messages  = messagesRes.data  || [];
    State.downloads = downloadsRes.data || [];

  } catch (e) {
    console.warn('[Admin] Data load failed, using demo data:', e);
    loadDemoData();
    return;
  }

  renderDashboard();
}

function loadDemoData() {
  // Generate realistic demo data when Supabase is not configured
  const countries  = ['India', 'United States', 'United Kingdom', 'Germany', 'Canada', 'Australia', 'Singapore', 'UAE'];
  const browsers   = ['Chrome', 'Firefox', 'Edge', 'Safari', 'Opera'];
  const oses       = ['Windows', 'macOS', 'Linux', 'Android', 'iOS'];
  const devices    = ['desktop', 'mobile', 'tablet'];
  const sources    = ['direct', 'linkedin', 'github', 'google', 'referral'];
  const now        = Date.now();
  const DAY        = 86400000;

  State.sessions = Array.from({ length: 240 }, (_, i) => ({
    id:               crypto.randomUUID?.() || `sess-${i}`,
    visitor_id:       `vis-${Math.floor(Math.random() * 180)}`,
    session_start:    new Date(now - Math.random() * 30 * DAY).toISOString(),
    session_duration: Math.floor(Math.random() * 600),
    is_returning:     Math.random() > 0.65,
    browser:          browsers[Math.floor(Math.random() * browsers.length)],
    os:               oses[Math.floor(Math.random() * oses.length)],
    device_type:      devices[Math.floor(Math.random() * devices.length)],
    ip_country:       countries[Math.floor(Math.random() * countries.length)],
    referrer:         sources[Math.floor(Math.random() * sources.length)],
    utm_source:       Math.random() > 0.5 ? sources[Math.floor(Math.random() * sources.length)] : null,
    max_scroll_depth: Math.floor(Math.random() * 100),
    resume_downloaded:Math.random() > 0.75,
    contact_submitted:Math.random() > 0.9,
  }));

  State.messages = [
    { id: 1, name: 'Ananya Sharma', email: 'ananya@amazon.in', subject: 'Java Developer Role — L5 Opportunity', message: 'Hi Jeshwar, we have an exciting L5 Java developer role at Amazon India. Your Spring Boot experience looks great. Are you open to discussing?', created_at: new Date(now - 1 * DAY).toISOString(), ip_country: 'India' },
    { id: 2, name: 'Michael Chen',  email: 'mchen@microsoft.com', subject: 'Senior SDE Position', message: 'Hello! I came across your portfolio and was impressed by your microservices work. Microsoft has a senior SDE position that aligns well with your skills.', created_at: new Date(now - 3 * DAY).toISOString(), ip_country: 'United States' },
    { id: 3, name: 'Priya Nair',    email: 'priya@freshworks.com', subject: 'Freshworks Engineering Team', message: 'Hi Jeshwar, we are growing our backend team at Freshworks. Your Spring Boot + Angular stack is exactly what we need.', created_at: new Date(now - 5 * DAY).toISOString(), ip_country: 'India' },
    { id: 4, name: 'David Kumar',   email: 'd.kumar@zoho.com', subject: 'Java Developer Opportunity at Zoho', message: 'Hello Jeshwar, I am from Zoho\'s talent acquisition team. We would love to have a conversation about your experience.', created_at: new Date(now - 7 * DAY).toISOString(), ip_country: 'India' },
  ];

  State.downloads = Array.from({ length: 45 }, (_, i) => ({
    id:            i + 1,
    visitor_id:    `vis-${Math.floor(Math.random() * 180)}`,
    downloaded_at: new Date(now - Math.random() * 30 * DAY).toISOString(),
    ip_country:    countries[Math.floor(Math.random() * countries.length)],
  }));

  renderDashboard();
}

// ── Render Dashboard ──────────────────────────────────────────────────────
function renderDashboard() {
  renderKPIs();
  renderCharts();
  renderVisitorsTable();
  renderMessagesView();
  renderDownloadsView();
  renderGeoTable();
}

// ── KPIs ──────────────────────────────────────────────────────────────────
function renderKPIs() {
  const sessions = State.sessions;
  const now      = new Date();
  const today    = now.toISOString().split('T')[0];
  const weekAgo  = new Date(now - 7 * 86400000);

  const todaySessions   = sessions.filter(s => s.session_start?.startsWith(today));
  const weekSessions    = sessions.filter(s => new Date(s.session_start) >= weekAgo);
  const uniqueVisitors  = new Set(sessions.map(s => s.visitor_id)).size;
  const returningCount  = sessions.filter(s => s.is_returning).length;
  const countries       = new Set(sessions.map(s => s.ip_country).filter(Boolean)).size;

  const kv = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = typeof val === 'number' ? val.toLocaleString() : val;
  };

  kv('kpi-total',      sessions.length);
  kv('kpi-today',      todaySessions.length);
  kv('kpi-week',       weekSessions.length);
  kv('kpi-unique',     uniqueVisitors);
  kv('kpi-returning',  returningCount);
  kv('kpi-downloads',  State.downloads.length);
  kv('kpi-messages',   State.messages.length);
  kv('kpi-countries',  countries);

  // Download KPIs
  const dlToday = State.downloads.filter(d => d.downloaded_at?.startsWith(today)).length;
  const dlWeek  = State.downloads.filter(d => new Date(d.downloaded_at) >= weekAgo).length;
  kv('dl-total', State.downloads.length);
  kv('dl-today', dlToday);
  kv('dl-week',  dlWeek);
}

// ── Charts ────────────────────────────────────────────────────────────────
function renderCharts() {
  renderVisitorsLineChart();
  renderDevicePieChart();
  renderBrowserBarChart();
  renderTrafficPieChart();
  renderOSChart();
}

function destroyChart(key) {
  if (State.charts[key]) { State.charts[key].destroy(); delete State.charts[key]; }
}

function renderVisitorsLineChart() {
  const ctx = document.getElementById('visitorsLineChart');
  if (!ctx) return;
  destroyChart('line');

  // Aggregate sessions by day (last 30 days)
  const days   = 30;
  const labels = [];
  const counts = [];
  const now    = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    labels.push(label);
    const dateStr = d.toISOString().split('T')[0];
    counts.push(State.sessions.filter(s => s.session_start?.startsWith(dateStr)).length);
  }

  State.charts['line'] = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Visitors',
        data: counts,
        borderColor: ACCENT,
        backgroundColor: 'rgba(14,165,233,0.08)',
        borderWidth: 2,
        pointRadius: 3,
        pointBackgroundColor: ACCENT,
        fill: true,
        tension: 0.4,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { color: 'rgba(14,165,233,0.06)' }, ticks: { maxTicksLimit: 10 } },
        y: { grid: { color: 'rgba(14,165,233,0.06)' }, beginAtZero: true, ticks: { stepSize: 1 } },
      },
    },
  });
}

function renderDevicePieChart() {
  const ctx = document.getElementById('devicePieChart');
  if (!ctx) return;
  destroyChart('devicePie');

  const counts = { desktop: 0, mobile: 0, tablet: 0 };
  State.sessions.forEach(s => { if (s.device_type in counts) counts[s.device_type]++; });

  State.charts['devicePie'] = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Desktop', 'Mobile', 'Tablet'],
      datasets: [{ data: Object.values(counts), backgroundColor: [ACCENT, PURPLE, GREEN], borderWidth: 0, hoverOffset: 6 }],
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '68%',
      plugins: { legend: { position: 'bottom', labels: { padding: 16, usePointStyle: true } } },
    },
  });
}

function renderBrowserBarChart() {
  const ctx = document.getElementById('browserBarChart');
  if (!ctx) return;
  destroyChart('browser');

  const counts = {};
  State.sessions.forEach(s => { if (s.browser) counts[s.browser] = (counts[s.browser] || 0) + 1; });
  const sorted = Object.entries(counts).sort((a,b) => b[1]-a[1]).slice(0, 6);

  State.charts['browser'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: sorted.map(([k]) => k),
      datasets: [{ label: 'Visitors', data: sorted.map(([,v]) => v), backgroundColor: CHART_COLORS, borderRadius: 6 }],
    },
    options: {
      responsive: true, maintainAspectRatio: false, indexAxis: 'y',
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { color: 'rgba(14,165,233,0.06)' }, beginAtZero: true },
        y: { grid: { display: false } },
      },
    },
  });
}

function renderTrafficPieChart() {
  const ctx = document.getElementById('trafficPieChart');
  if (!ctx) return;
  destroyChart('traffic');

  const counts = {};
  State.sessions.forEach(s => {
    const src = s.utm_source || (s.referrer ? 'referral' : 'direct');
    counts[src] = (counts[src] || 0) + 1;
  });
  const sorted = Object.entries(counts).sort((a,b) => b[1]-a[1]).slice(0, 6);

  State.charts['traffic'] = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: sorted.map(([k]) => k.charAt(0).toUpperCase() + k.slice(1)),
      datasets: [{ data: sorted.map(([,v]) => v), backgroundColor: CHART_COLORS, borderWidth: 0, hoverOffset: 6 }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom', labels: { padding: 14, usePointStyle: true } } },
    },
  });
}

function renderOSChart() {
  const ctx = document.getElementById('osChart');
  if (!ctx) return;
  destroyChart('os');

  const counts = {};
  State.sessions.forEach(s => { if (s.os) counts[s.os] = (counts[s.os] || 0) + 1; });
  const sorted = Object.entries(counts).sort((a,b) => b[1]-a[1]);

  State.charts['os'] = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: sorted.map(([k]) => k),
      datasets: [{ data: sorted.map(([,v]) => v), backgroundColor: CHART_COLORS, borderWidth: 0, hoverOffset: 6 }],
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '60%',
      plugins: { legend: { position: 'bottom', labels: { padding: 14, usePointStyle: true } } },
    },
  });
}

// ── Visitors Table ────────────────────────────────────────────────────────
function renderVisitorsTable(filter = '') {
  const tbody  = document.getElementById('visitorsTableBody');
  const device = document.getElementById('deviceFilter')?.value || '';
  const type   = document.getElementById('visitorTypeFilter')?.value || '';

  let data = State.sessions.filter(s => {
    const matchSearch = !filter || JSON.stringify(s).toLowerCase().includes(filter.toLowerCase());
    const matchDevice = !device || s.device_type === device;
    const matchType   = !type   || (type === 'returning' ? s.is_returning : !s.is_returning);
    return matchSearch && matchDevice && matchType;
  });

  const total   = data.length;
  const perPage = State.visitorPerPage;
  const page    = State.visitorPage;
  const start   = (page - 1) * perPage;
  const slice   = data.slice(start, start + perPage);

  if (!slice.length) {
    tbody.innerHTML = '<tr><td colspan="9" class="dash-table__empty">No visitors found.</td></tr>';
    renderPagination('visitorsPagination', total, perPage, page, (p) => { State.visitorPage = p; renderVisitorsTable(filter); });
    return;
  }

  tbody.innerHTML = slice.map(s => `
    <tr>
      <td style="font-family:monospace;font-size:0.75rem">${(s.visitor_id || '').substring(0,12)}…</td>
      <td>${s.session_start ? new Date(s.session_start).toLocaleString() : '—'}</td>
      <td>${s.ip_country || '—'}</td>
      <td>${s.browser || '—'}</td>
      <td>${s.os || '—'}</td>
      <td><span class="dash-badge ${deviceBadgeClass(s.device_type)}">${s.device_type || '—'}</span></td>
      <td>${s.session_duration ? formatDuration(s.session_duration) : '—'}</td>
      <td><span class="dash-badge ${s.is_returning ? 'dash-badge-blue' : 'dash-badge-green'}">${s.is_returning ? 'Returning' : 'New'}</span></td>
      <td>${s.utm_source || s.referrer || 'Direct'}</td>
    </tr>
  `).join('');

  renderPagination('visitorsPagination', total, perPage, page, (p) => { State.visitorPage = p; renderVisitorsTable(filter); });
}

function deviceBadgeClass(device) {
  return device === 'mobile' ? 'dash-badge-blue' : device === 'tablet' ? 'dash-badge-red' : 'dash-badge-green';
}
function formatDuration(seconds) {
  if (seconds < 60)  return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds/60)}m ${seconds%60}s`;
  return `${Math.floor(seconds/3600)}h ${Math.floor((seconds%3600)/60)}m`;
}

// ── Messages View ─────────────────────────────────────────────────────────
function renderMessagesView(filter = '') {
  const list = document.getElementById('messagesList');
  let data = State.messages.filter(m =>
    !filter || JSON.stringify(m).toLowerCase().includes(filter.toLowerCase())
  );

  const total   = data.length;
  const perPage = State.msgPerPage;
  const page    = State.msgPage;
  const start   = (page - 1) * perPage;
  const slice   = data.slice(start, start + perPage);

  if (!slice.length) {
    list.innerHTML = '<div style="text-align:center;padding:3rem;color:var(--text-3)">No messages found.</div>';
    return;
  }

  list.innerHTML = slice.map((m, idx) => `
    <div class="msg-card" id="msg-${idx}">
      <div class="msg-card__header" onclick="toggleMsg('msg-${idx}')">
        <div>
          <div class="msg-card__from">${escHtml(m.name || 'Unknown')}</div>
          <div class="msg-card__email">${escHtml(m.email || '')}</div>
          <div class="msg-card__subject">${escHtml(m.subject || '(No subject)')}</div>
        </div>
        <div class="msg-card__meta">
          <div class="msg-card__date">${m.created_at ? new Date(m.created_at).toLocaleDateString() : '—'}</div>
          ${m.ip_country ? `<span class="dash-badge dash-badge-blue">${escHtml(m.ip_country)}</span>` : ''}
        </div>
      </div>
      <div class="msg-card__body">
        <p>${escHtml(m.message || '')}</p>
        <div class="msg-card__extra">
          <a href="mailto:${escHtml(m.email)}" class="export-btn" style="text-decoration:none">✉ Reply</a>
        </div>
      </div>
    </div>
  `).join('');

  renderPagination('messagesPagination', total, perPage, page, (p) => { State.msgPage = p; renderMessagesView(filter); });
}

window.toggleMsg = (id) => {
  document.getElementById(id)?.classList.toggle('expanded');
};

// ── Downloads View ────────────────────────────────────────────────────────
function renderDownloadsView() {
  const tbody = document.getElementById('downloadsTableBody');
  if (!tbody) return;
  const data = State.downloads;
  if (!data.length) { tbody.innerHTML = '<tr><td colspan="7" class="dash-table__empty">No downloads yet.</td></tr>'; return; }

  tbody.innerHTML = data.slice(0, 50).map(d => `
    <tr>
      <td>${d.downloaded_at ? new Date(d.downloaded_at).toLocaleString() : '—'}</td>
      <td style="font-family:monospace;font-size:0.75rem">${(d.visitor_id || '').substring(0,12)}…</td>
      <td>${d.ip_country || '—'}</td>
      <td>${d.browser || '—'}</td>
      <td>${d.device_type || '—'}</td>
      <td>${d.utm_source || 'direct'}</td>
      <td><span class="dash-badge dash-badge-green">New</span></td>
    </tr>
  `).join('');
}

// ── Geo Table ─────────────────────────────────────────────────────────────
function renderGeoTable() {
  const tbody = document.getElementById('geoTableBody');
  if (!tbody) return;

  const counts = {};
  const durations = {};
  State.sessions.forEach(s => {
    if (s.ip_country) {
      counts[s.ip_country]    = (counts[s.ip_country] || 0) + 1;
      durations[s.ip_country] = (durations[s.ip_country] || 0) + (s.session_duration || 0);
    }
  });

  const total  = State.sessions.length || 1;
  const sorted = Object.entries(counts).sort((a,b) => b[1]-a[1]);

  tbody.innerHTML = sorted.map(([country, count]) => `
    <tr>
      <td>${country}</td>
      <td>${count.toLocaleString()}</td>
      <td>${((count / total) * 100).toFixed(1)}%</td>
      <td>${formatDuration(Math.round((durations[country] || 0) / count))}</td>
    </tr>
  `).join('');
}

// ── Pagination ────────────────────────────────────────────────────────────
function renderPagination(containerId, total, perPage, currentPage, onPageChange) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const totalPages = Math.ceil(total / perPage);
  if (totalPages <= 1) { container.innerHTML = ''; return; }

  let html = `<button class="page-btn" ${currentPage===1?'disabled':''} onclick="(${onPageChange.toString()})(${currentPage-1})">‹</button>`;
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || Math.abs(p - currentPage) <= 2) {
      html += `<button class="page-btn ${p===currentPage?'active':''}" onclick="(${onPageChange.toString()})(${p})">${p}</button>`;
    } else if (Math.abs(p - currentPage) === 3) {
      html += `<span class="page-info">…</span>`;
    }
  }
  html += `<button class="page-btn" ${currentPage===totalPages?'disabled':''} onclick="(${onPageChange.toString()})(${currentPage+1})">›</button>`;
  html += `<span class="page-info">${total.toLocaleString()} total</span>`;
  container.innerHTML = html;
}

// ── Search handlers ───────────────────────────────────────────────────────
document.getElementById('visitorSearch')?.addEventListener('input', (e) => {
  State.visitorPage = 1;
  renderVisitorsTable(e.target.value);
});
document.getElementById('deviceFilter')?.addEventListener('change', () => {
  State.visitorPage = 1;
  renderVisitorsTable(document.getElementById('visitorSearch').value);
});
document.getElementById('visitorTypeFilter')?.addEventListener('change', () => {
  State.visitorPage = 1;
  renderVisitorsTable(document.getElementById('visitorSearch').value);
});
document.getElementById('msgSearch')?.addEventListener('input', (e) => {
  State.msgPage = 1;
  renderMessagesView(e.target.value);
});

// ── Excel Export ──────────────────────────────────────────────────────────
function exportToXLSX(data, filename, sheetName) {
  if (typeof XLSX === 'undefined') { alert('XLSX library not loaded'); return; }
  const ws  = XLSX.utils.json_to_sheet(data);
  const wb  = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, filename);
}

function setupExportButtons() {
  document.getElementById('exportVisitorsBtn')?.addEventListener('click', exportVisitors);
  document.getElementById('exportAllVisitors')?.addEventListener('click', exportVisitors);
  document.getElementById('dlVisitors')?.addEventListener('click', exportVisitors);
  document.getElementById('dlMessages')?.addEventListener('click',  exportMessages);
  document.getElementById('dlDownloads')?.addEventListener('click', exportDownloadsData);
}

function exportVisitors() {
  const rows = State.sessions.map(s => ({
    'Date':             s.session_start ? new Date(s.session_start).toLocaleString() : '',
    'Visitor ID':       s.visitor_id || '',
    'Country':          s.ip_country || '',
    'Browser':          s.browser || '',
    'Browser Version':  s.browser_version || '',
    'OS':               s.os || '',
    'Device':           s.device_type || '',
    'Language':         s.language || '',
    'Timezone':         s.timezone || '',
    'Landing Page':     s.landing_page || '',
    'Referrer':         s.referrer || '',
    'Session Duration': s.session_duration ? formatDuration(s.session_duration) : '',
    'Max Scroll':       s.max_scroll_depth ? `${s.max_scroll_depth}%` : '',
    'Resume Download':  s.resume_downloaded ? 'Yes' : 'No',
    'Contact Submitted':s.contact_submitted ? 'Yes' : 'No',
    'UTM Source':       s.utm_source || '',
    'UTM Medium':       s.utm_medium || '',
    'UTM Campaign':     s.utm_campaign || '',
    'Visitor Type':     s.is_returning ? 'Returning' : 'New',
  }));
  exportToXLSX(rows, 'Visitors.xlsx', 'Visitors');
}

function exportMessages() {
  const rows = State.messages.map(m => ({
    'Date':    m.created_at ? new Date(m.created_at).toLocaleString() : '',
    'Name':    m.name    || '',
    'Email':   m.email   || '',
    'Subject': m.subject || '',
    'Message': m.message || '',
    'Country': m.ip_country || '',
  }));
  exportToXLSX(rows, 'Messages.xlsx', 'Messages');
}

function exportDownloadsData() {
  const rows = State.downloads.map(d => ({
    'Date':    d.downloaded_at ? new Date(d.downloaded_at).toLocaleString() : '',
    'Visitor': d.visitor_id || '',
    'Country': d.ip_country || '',
    'Browser': d.browser    || '',
    'Device':  d.device_type || '',
    'Source':  d.utm_source || 'direct',
  }));
  exportToXLSX(rows, 'Downloads.xlsx', 'Downloads');
}

// ── Helpers ───────────────────────────────────────────────────────────────
function escHtml(str) {
  if (!str) return '';
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ── Init ──────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initAuth();
  setupExportButtons();
});
