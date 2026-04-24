// ── CrimeSense v2.0 — App Bootstrap ───────────────────────────────────────────
// SPA Router · Streaming sim · Intersection animations · Theme

let currentPage = 'dashboard';
let streamInterval = null, streamCount = 0;

// ── Navigation ────────────────────────────────────────────────────────────────
function navigate(pageId, clickedEl) {
  if (currentPage === pageId) return;
  currentPage = pageId;

  // FIX: hide all pages, show target — no height recalc, no layout shift
  document.querySelectorAll('.page').forEach(p => {
    p.classList.remove('active');
    p.style.display = '';
  });

  const target = document.getElementById('page-' + pageId);
  if (target) target.classList.add('active');

  // Map pages use flex layout
  const mapPages = ['map'];
  if (target) {
    if (mapPages.includes(pageId)) target.classList.add('map-page');
    else target.classList.remove('map-page');
  }

  // Sync nav
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  if (clickedEl) clickedEl.classList.add('active');
  else {
    const el = document.querySelector(`[data-page="${pageId}"]`);
    if (el) el.classList.add('active');
  }

  // Topbar
  const titles = {
    dashboard:'Overview', map:'Crime Map', predict:'ML Prediction',
    analytics:'Analytics', models:'ML Models', bigdata:'Big Data Architecture'
  };
  const crumbs = {
    dashboard:'Dashboard', map:'Dashboard / Map', predict:'Dashboard / Prediction',
    analytics:'Dashboard / Analytics', models:'Dashboard / Models', bigdata:'Dashboard / Big Data'
  };
  const tb = document.getElementById('topbar-title');
  const cr = document.getElementById('topbar-crumb');
  if (tb) tb.textContent = titles[pageId] || pageId;
  if (cr) cr.textContent = crumbs[pageId] || pageId;

  closeMobileSidebar();

  // Lazy init — delay so page transition completes first
  requestAnimationFrame(() => {
    setTimeout(() => {
      if (pageId === 'map')       initCrimeMap();
      if (pageId === 'predict')   initPredictMap();
      if (['dashboard','analytics','models'].includes(pageId)) initCharts(pageId);
      // Trigger animations for new page
      triggerAnimations();
    }, 80);
  });
}

// ── Sidebar ───────────────────────────────────────────────────────────────────
function toggleSidebar() {
  const sb = document.getElementById('sidebar');
  if (!sb) return;
  if (window.innerWidth <= 768) toggleMobileSidebar();
  else {
    sb.classList.toggle('collapsed');
    const btn = document.getElementById('collapse-btn');
    if (btn) btn.style.transform = sb.classList.contains('collapsed')
      ? 'translateY(-50%) scaleX(-1)' : 'translateY(-50%)';
    // Invalidate maps after sidebar transition
    setTimeout(() => {
      if (crimeMap)   crimeMap.invalidateSize(false);
      if (predictMap) predictMap.invalidateSize(false);
    }, 220);
  }
}
function toggleMobileSidebar() {
  const sb = document.getElementById('sidebar');
  const ov = document.getElementById('sidebar-overlay');
  sb?.classList.toggle('mobile-open');
  ov?.classList.toggle('active', sb?.classList.contains('mobile-open'));
}
function closeMobileSidebar() {
  document.getElementById('sidebar')?.classList.remove('mobile-open');
  document.getElementById('sidebar-overlay')?.classList.remove('active');
}

// ── Theme ─────────────────────────────────────────────────────────────────────
function initTheme() {
  const saved = localStorage.getItem('cs-theme') || 'dark';
  applyTheme(saved);
}
function toggleTheme() {
  applyTheme(document.documentElement.classList.contains('light') ? 'dark' : 'light');
}
function applyTheme(theme) {
  document.documentElement.classList.toggle('light', theme === 'light');
  localStorage.setItem('cs-theme', theme);
  const btn = document.getElementById('theme-btn');
  if (btn) btn.textContent = theme === 'light' ? '🌙' : '☀️';
}

// ── Clock ─────────────────────────────────────────────────────────────────────
function startClock() {
  const el = document.getElementById('topbar-time');
  function tick() {
    if (el) el.textContent = new Date().toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit', second:'2-digit' });
  }
  tick();
  setInterval(tick, 1000);
}

// ── Simulate real-time crime stream (Kafka-style SSE simulation) ──────────────
const STREAM_CRIMES = ALL_CRIMES.slice();
let streamIndex = 0;

function startStreamSimulation() {
  const feedEl = document.getElementById('stream-feed');
  const countEl = document.getElementById('stream-count');

  streamInterval = setInterval(() => {
    if (!feedEl) return;

    const crime = STREAM_CRIMES[streamIndex % STREAM_CRIMES.length];
    streamIndex++;
    streamCount++;

    if (countEl) countEl.textContent = streamCount;

    const eventId = `EVT-${Math.floor(Math.random()*90000)+10000}`;
    const timeStr = new Date().toLocaleTimeString('en-IN', {hour:'2-digit',minute:'2-digit',second:'2-digit'});

    const el = document.createElement('div');
    el.className = `stream-event ${crime.riskLevel}`;
    el.innerHTML = `
      <div style="flex:1">
        <div class="se-type">${crime.type} <span style="color:var(--text3);font-size:10px;font-weight:400">${eventId}</span></div>
        <div class="se-meta">${crime.area} · ${timeStr} · Hour ${String(crime.hour).padStart(2,'0')}:00</div>
      </div>
      <span class="se-risk ${crime.riskLevel}">${crime.riskLevel}</span>
    `;

    feedEl.insertBefore(el, feedEl.firstChild);

    // Keep feed to 20 items
    while (feedEl.children.length > 20) feedEl.removeChild(feedEl.lastChild);

  }, 1800 + Math.random()*800);
}

// ── Intersection Observer for animations ──────────────────────────────────────
function triggerAnimations() {
  const els = document.querySelectorAll('[data-animate]:not(.visible)');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e, i) => {
        if (e.isIntersecting) {
          setTimeout(() => e.target.classList.add('visible'), i * 60);
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.1 });
    els.forEach(el => io.observe(el));
  } else {
    els.forEach(el => el.classList.add('visible'));
  }
}

// ── KPI animation on load ─────────────────────────────────────────────────────
function animateKPI(id, target, suffix='', duration=1200) {
  const el = document.getElementById(id);
  if (!el) return;
  const start = Date.now();
  const startVal = 0;
  function frame() {
    const prog = Math.min(1, (Date.now()-start)/duration);
    const ease = 1-Math.pow(1-prog,3);
    const val = Math.round(startVal + (target-startVal)*ease);
    el.textContent = val.toLocaleString() + suffix;
    if (prog < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// ── Boot ──────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  startClock();
  initCharts('dashboard');
  startStreamSimulation();
  triggerAnimations();

  // Animate KPIs
  setTimeout(() => {
    animateKPI('kpi-total', 4000);
    animateKPI('kpi-open', 441);
  }, 300);

  // Default page: navigate to dashboard (sets active states)
  navigate('dashboard', document.querySelector('[data-page="dashboard"]'));
});

// ── Window resize: invalidate maps ────────────────────────────────────────────
window.addEventListener('resize', () => {
  if (crimeMap)   setTimeout(() => crimeMap.invalidateSize(false),   100);
  if (predictMap) setTimeout(() => predictMap.invalidateSize(false), 100);
});
