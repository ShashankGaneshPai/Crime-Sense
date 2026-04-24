// ── CrimeSense v2.0 — Maps Module ─────────────────────────────────────────────
// FIX: Uses OpenStreetMap (no API key, no billing, no CORS issues)
// FIX: Layout-stable maps with ResizeObserver, no height shift on click

let crimeMap = null, markerLayer = null, clusterGroup = null, heatLayer = null;
let heatmapActive = false, clusterActive = false;
const hotspotCircles = [];

// ── Tile layer: OpenStreetMap (free, no API key, no CORS) ──────────────────────
function createTileLayer() {
  // Primary: Carto Dark (beautiful dark theme, no key required)
  return L.tileLayer(
    'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 20,
      // CRITICAL: crossOrigin allows tiles to load without CORS blocking
      crossOrigin: true,
    }
  );
}

// Fallback: standard OSM if Carto fails
function createFallbackTileLayer() {
  return L.tileLayer(
    'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
      crossOrigin: true,
    }
  );
}

function riskColor(risk) {
  return { CRITICAL:'#ef4444', HIGH:'#f59e0b', MEDIUM:'#3b82f6', LOW:'#10b981' }[risk] || '#8b5cf6';
}

// ── MAIN CRIME MAP ─────────────────────────────────────────────────────────────
function initCrimeMap() {
  if (crimeMap) {
    // FIX: only invalidate, never re-init — prevents layout jump
    setTimeout(() => crimeMap.invalidateSize(false), 50);
    return;
  }

  const container = document.getElementById('crimeMap');
  if (!container) return;

  // FIX: ensure container has explicit dimensions before init
  container.style.height = '100%';
  container.style.width  = '100%';

  crimeMap = L.map('crimeMap', {
    center: [12.9716, 77.5946],
    zoom: 12,
    zoomControl: true,
    attributionControl: true,
    preferCanvas: true,    // FIX: canvas renderer = no SVG flicker on click
    tap: false,            // FIX: prevents tap double-fire on mobile
    fadeAnimation: false,  // FIX: prevents height recalc during tile fade
    zoomAnimation: true,
  });

  // Try Carto dark, fallback to OSM on error
  const tileLayer = createTileLayer();
  tileLayer.on('tileerror', () => {
    crimeMap.removeLayer(tileLayer);
    createFallbackTileLayer().addTo(crimeMap);
  });
  tileLayer.addTo(crimeMap);

  // Hotspot circles
  for (const hs of HOTSPOTS) {
    const c = riskColor(hs.risk);
    const circle = L.circle([hs.lat, hs.lon], {
      radius: hs.radius,
      color: c, fillColor: c,
      fillOpacity: 0.08, weight: 1.5, dashArray: '6,4',
      interactive: true,
    }).addTo(crimeMap);
    circle.bindTooltip(
      `<b>${hs.area}</b><br>${hs.risk} · ${hs.count} crimes · ${hs.dominant}`,
      { className:'dark-tooltip', sticky:true, direction:'top' }
    );
    hotspotCircles.push(circle);
  }

  // Init marker layer
  clusterGroup = L.markerClusterGroup({ chunkedLoading: true, maxClusterRadius: 60 });
  renderCrimeMarkers(ALL_CRIMES);
  buildCrimeFeed(ALL_CRIMES);
  buildLegend();
  updateMapStats(ALL_CRIMES);

  // FIX: ResizeObserver handles container resize without map jump
  const observer = new ResizeObserver(() => {
    requestAnimationFrame(() => crimeMap.invalidateSize(false));
  });
  observer.observe(container);
}

function renderCrimeMarkers(crimes) {
  if (!crimeMap) return;

  // Clear existing
  if (markerLayer) crimeMap.removeLayer(markerLayer);
  if (clusterGroup) clusterGroup.clearLayers();

  const ageColor = { recent:'#ff3b3b', medium:'#ff9500', old:'#5ac8fa' };
  const markers  = [];

  for (const c of crimes) {
    const age  = c.daysAgo <= 2 ? 'recent' : c.daysAgo <= 7 ? 'medium' : 'old';
    const fill = CRIME_COLORS[c.type] || '#8b5cf6';

    const marker = L.circleMarker([c.lat, c.lon], {
      radius: (c.severity || 3) + 3,
      fillColor: fill,
      color: ageColor[age],
      weight: 1.5,
      fillOpacity: 0.78,
      opacity: 1,
      bubblingMouseEvents: false, // FIX: prevents click from propagating to map
    });

    const riskClass = c.riskLevel || 'MEDIUM';
    marker.bindPopup(`
      <div class="popup-title">${c.type}</div>
      <div class="popup-row"><span class="popup-label">Area</span><span class="popup-val">${c.area}</span></div>
      <div class="popup-row"><span class="popup-label">Case ID</span><span class="popup-val">${c.id}</span></div>
      <div class="popup-row"><span class="popup-label">Hour</span><span class="popup-val">${String(c.hour).padStart(2,'0')}:00</span></div>
      <div class="popup-row"><span class="popup-label">Status</span><span class="popup-val">${c.status}</span></div>
      <div class="popup-row"><span class="popup-label">Severity</span><span class="popup-val">${'★'.repeat(c.severity||3)}${'☆'.repeat(5-(c.severity||3))}</span></div>
      <span class="popup-risk ${riskClass}">${riskClass}</span>
    `, { maxWidth:240, closeOnClick:false });

    marker.bindTooltip(`${c.type} · ${c.area}`, {
      direction:'top', offset:[0,-5], className:'dark-tooltip',
    });

    markers.push(marker);
    if (clusterActive) clusterGroup.addLayer(marker);
  }

  if (clusterActive) {
    crimeMap.addLayer(clusterGroup);
  } else {
    markerLayer = L.layerGroup(markers).addTo(crimeMap);
  }
}

function updateMapStats(crimes) {
  const t = document.getElementById('ms-total');
  const cr = document.getElementById('ms-critical');
  const h  = document.getElementById('ms-high');
  if (t)  t.textContent  = crimes.length;
  if (cr) cr.textContent = crimes.filter(c=>c.riskLevel==='CRITICAL').length;
  if (h)  h.textContent  = crimes.filter(c=>c.riskLevel==='HIGH').length;
}

function buildCrimeFeed(crimes) {
  const el = document.getElementById('feed-list');
  if (!el) return;
  const sorted = [...crimes].sort((a,b)=>a.daysAgo-b.daysAgo).slice(0,20);
  el.innerHTML = sorted.map(c => {
    const t = c.daysAgo < 0.04 ? 'Just now' : c.daysAgo < 1 ? Math.round(c.daysAgo*24)+'h ago' : Math.floor(c.daysAgo)+'d ago';
    const dotColor = c.status==='Open'?'#ef4444':c.status==='Under Investigation'?'#f59e0b':'#10b981';
    return `<div class="feed-item" onclick="flyToMarker(${c.lat},${c.lon})">
      <div class="feed-type"><span class="feed-dot" style="background:${dotColor}"></span>${c.type}</div>
      <div class="feed-meta">${c.area} · ${t}</div>
    </div>`;
  }).join('');
}

function buildLegend() {
  const el = document.getElementById('legend-items');
  if (!el) return;
  const items = [
    { color:'#ef4444', label:'Critical Risk' },
    { color:'#f59e0b', label:'High Risk' },
    { color:'#3b82f6', label:'Medium Risk' },
    { color:'#10b981', label:'Low Risk' },
    { color:'#8b5cf6', label:'Hotspot Zone' },
  ];
  el.innerHTML = items.map(i=>`
    <div class="legend-item">
      <span class="legend-dot" style="background:${i.color}"></span>
      <span>${i.label}</span>
    </div>
  `).join('');
}

// ── Filters ────────────────────────────────────────────────────────────────────
function applyMapFilters() {
  if (!crimeMap) return;
  const type = document.getElementById('mapFilterType')?.value || 'all';
  const risk = document.getElementById('mapFilterRisk')?.value || 'all';

  let filtered = ALL_CRIMES;
  if (type !== 'all') filtered = filtered.filter(c => c.type === type);
  if (risk !== 'all') filtered = filtered.filter(c => c.riskLevel === risk);

  renderCrimeMarkers(filtered);
  buildCrimeFeed(filtered);
  updateMapStats(filtered);

  // Update heatmap if active
  if (heatmapActive && heatLayer) {
    crimeMap.removeLayer(heatLayer);
    heatLayer = L.heatLayer(
      filtered.map(c => [c.lat, c.lon, (c.severity||3)/5]),
      { radius:28, blur:20, maxZoom:15, gradient:{0.4:'blue',0.65:'lime',0.8:'orange',1:'red'} }
    ).addTo(crimeMap);
  }
}

// ── Heatmap toggle ─────────────────────────────────────────────────────────────
function toggleHeatmap() {
  if (!crimeMap) return;
  const btn = document.getElementById('heatmap-btn');

  if (heatmapActive) {
    if (heatLayer) crimeMap.removeLayer(heatLayer);
    heatLayer = null;
    heatmapActive = false;
    btn?.classList.remove('active');
    // Show markers again
    renderCrimeMarkers(ALL_CRIMES);
  } else {
    // Hide markers
    if (markerLayer) crimeMap.removeLayer(markerLayer);
    if (clusterGroup) crimeMap.removeLayer(clusterGroup);

    heatLayer = L.heatLayer(
      ALL_CRIMES.map(c => [c.lat, c.lon, (c.severity||3)/5]),
      {
        radius:28, blur:20, maxZoom:15,
        gradient:{'0.3':'#3b82f6','0.55':'#8b5cf6','0.7':'#f59e0b','0.85':'#ef4444','1':'#dc2626'}
      }
    ).addTo(crimeMap);
    heatmapActive = true;
    btn?.classList.add('active');
  }
}

// ── Cluster toggle ─────────────────────────────────────────────────────────────
function toggleCluster() {
  if (!crimeMap) return;
  clusterActive = !clusterActive;
  const btn = document.getElementById('cluster-btn');
  btn?.classList.toggle('active', clusterActive);
  renderCrimeMarkers(ALL_CRIMES);
}

function flyToMarker(lat, lon) {
  if (crimeMap) crimeMap.flyTo([lat, lon], 15, { animate:true, duration:0.8 });
}

// ── PREDICT MAP ────────────────────────────────────────────────────────────────
let predictMap = null, predictPin = null;

function initPredictMap() {
  if (predictMap) {
    setTimeout(() => predictMap.invalidateSize(false), 50);
    return;
  }

  const container = document.getElementById('predictMap');
  if (!container) return;

  predictMap = L.map('predictMap', {
    center: [12.9716, 77.5946], zoom: 12,
    zoomControl: true, attributionControl: false,
    preferCanvas: true, tap: false, fadeAnimation: false,
  });

  createTileLayer().addTo(predictMap);

  // Hotspot overlays
  for (const hs of HOTSPOTS) {
    const c = riskColor(hs.risk);
    L.circle([hs.lat, hs.lon], {
      radius: hs.radius * 0.8, color: c, fillColor: c,
      fillOpacity: 0.06, weight: 1, dashArray:'4,4', interactive:false,
    }).addTo(predictMap)
    .bindTooltip(`${hs.area}: ${hs.risk}`, { className:'dark-tooltip', sticky:true });
  }

  predictMap.on('click', e => setPredictLocation(e.latlng.lat, e.latlng.lng));
  setPredictLocation(12.9352, 77.6245); // default: Koramangala

  const observer = new ResizeObserver(() => predictMap.invalidateSize(false));
  observer.observe(container);
}

function setPredictLocation(lat, lon) {
  const latEl = document.getElementById('pred-lat');
  const lonEl = document.getElementById('pred-lon');
  if (latEl) latEl.value = lat.toFixed(4);
  if (lonEl) lonEl.value = lon.toFixed(4);

  if (predictPin) predictMap.removeLayer(predictPin);

  predictPin = L.marker([lat, lon], {
    icon: L.divIcon({
      className: '',
      html: `<div style="width:32px;height:32px;background:rgba(255,107,53,0.9);border:2.5px solid #fff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(255,107,53,0.6)">
               <span style="transform:rotate(45deg);font-size:13px">📍</span>
             </div>`,
      iconSize:[32,32], iconAnchor:[16,32],
    }),
    keyboard: false, // FIX: prevents map jump when marker is keyboard-focused
  }).addTo(predictMap);

  predictMap.panTo([lat, lon], { animate:true, duration:0.4 });

  // Show nearest area
  let nearest = AREAS[0], best = Infinity;
  for (const a of AREAS) {
    const d = Math.hypot(a.lat-lat, a.lon-lon);
    if (d < best) { best=d; nearest=a; }
  }
  const el = document.getElementById('pred-area-name');
  if (el) el.textContent = `${nearest.name} (${nearest.risk})`;
}

function syncPredPin() {
  const lat = parseFloat(document.getElementById('pred-lat')?.value);
  const lon = parseFloat(document.getElementById('pred-lon')?.value);
  if (!isNaN(lat) && !isNaN(lon)) setPredictLocation(lat, lon);
}
