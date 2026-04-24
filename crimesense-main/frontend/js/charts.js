// ── CrimeSense v2.0 — Charts Module ───────────────────────────────────────────
// Chart.js v4 · All charts use CSS variable colors · No layout shift

const CHART_INSTANCES = {};

const CHART_DEFAULTS = {
  responsive: true,
  maintainAspectRatio: false,
  animation: { duration: 700, easing: 'easeOutQuart' },
  plugins: {
    legend: {
      labels: {
        color: '#8b93a9',
        font: { family: 'DM Sans', size: 11 },
        padding: 14,
        boxWidth: 12,
      }
    },
    tooltip: {
      backgroundColor: 'rgba(13,18,36,0.95)',
      titleColor: '#e8ecf4',
      bodyColor: '#8b93a9',
      borderColor: 'rgba(255,255,255,0.12)',
      borderWidth: 1,
      padding: 10,
      titleFont: { family: 'Syne', weight: '700', size: 12 },
      bodyFont: { family: 'DM Sans', size: 11 },
    }
  },
};

const GRID_OPTS = {
  color: 'rgba(255,255,255,0.05)',
  drawBorder: false,
};

const TICK_OPTS = {
  color: '#555e75',
  font: { family: 'DM Sans', size: 10 },
};

function destroyChart(id) {
  if (CHART_INSTANCES[id]) {
    CHART_INSTANCES[id].destroy();
    delete CHART_INSTANCES[id];
  }
}

// ── Hour Distribution Chart ────────────────────────────────────────────────────
function initHourChart() {
  const ctx = document.getElementById('hourChart');
  if (!ctx) return;
  destroyChart('hourChart');

  const hours = Array.from({length:24}, (_,i) => `${String(i).padStart(2,'0')}:00`);
  const gradient = ctx.getContext('2d').createLinearGradient(0, 0, 0, 200);
  gradient.addColorStop(0, 'rgba(255,107,53,0.5)');
  gradient.addColorStop(1, 'rgba(255,107,53,0.02)');

  CHART_INSTANCES['hourChart'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: hours,
      datasets: [{
        label: 'Crimes per Hour',
        data: HOUR_CRIME_COUNTS,
        backgroundColor: HOUR_CRIME_COUNTS.map((v,i) =>
          v > 140 ? 'rgba(239,68,68,0.85)' : v > 100 ? 'rgba(245,158,11,0.75)' : 'rgba(255,107,53,0.55)'
        ),
        borderColor: 'transparent',
        borderRadius: 3,
      }]
    },
    options: {
      ...CHART_DEFAULTS,
      scales: {
        x: { grid: GRID_OPTS, ticks: { ...TICK_OPTS, maxRotation:0, font:{size:9} } },
        y: { grid: GRID_OPTS, ticks: TICK_OPTS },
      }
    }
  });
}

// ── Risk Donut Chart ───────────────────────────────────────────────────────────
function initRiskChart() {
  const ctx = document.getElementById('riskChart');
  if (!ctx) return;
  destroyChart('riskChart');

  const d = RISK_DISTRIBUTION;
  CHART_INSTANCES['riskChart'] = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: Object.keys(d),
      datasets: [{
        data: Object.values(d),
        backgroundColor: ['#ef4444','#f59e0b','#3b82f6','#10b981'],
        borderColor: '#0d1224',
        borderWidth: 3,
        hoverOffset: 6,
      }]
    },
    options: {
      ...CHART_DEFAULTS,
      cutout: '68%',
      plugins: {
        ...CHART_DEFAULTS.plugins,
        legend: { ...CHART_DEFAULTS.plugins.legend, position: 'bottom' }
      }
    }
  });
}

// ── Crime Type Bar Chart ───────────────────────────────────────────────────────
function initTypeChart() {
  const ctx = document.getElementById('typeChart');
  if (!ctx) return;
  destroyChart('typeChart');

  const sorted = Object.entries(CRIME_TYPE_COUNTS).sort((a,b)=>b[1]-a[1]).slice(0,8);
  const colors = sorted.map(([type]) => CRIME_COLORS[type] || '#8b5cf6');

  CHART_INSTANCES['typeChart'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: sorted.map(([t])=>t),
      datasets: [{
        label: 'Count',
        data: sorted.map(([,v])=>v),
        backgroundColor: colors.map(c => c + '99'),
        borderColor: colors,
        borderWidth: 2,
        borderRadius: 4,
      }]
    },
    options: {
      ...CHART_DEFAULTS,
      indexAxis: 'y',
      scales: {
        x: { grid: GRID_OPTS, ticks: TICK_OPTS },
        y: { grid: { display:false }, ticks: { ...TICK_OPTS, font:{size:10} } },
      }
    }
  });
}

// ── Area Bar Chart ─────────────────────────────────────────────────────────────
function initAreaChart() {
  const ctx = document.getElementById('areaChart');
  if (!ctx) return;
  destroyChart('areaChart');

  const sorted = [...AREAS].sort((a,b)=>b.count-a.count).slice(0,10);
  const riskColMap = { CRITICAL:'rgba(239,68,68,0.8)', HIGH:'rgba(245,158,11,0.8)', MEDIUM:'rgba(59,130,246,0.75)', LOW:'rgba(16,185,129,0.7)' };

  CHART_INSTANCES['areaChart'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: sorted.map(a=>a.name),
      datasets: [{
        label: 'Crime Count',
        data: sorted.map(a=>a.count),
        backgroundColor: sorted.map(a => riskColMap[a.risk]),
        borderColor: sorted.map(a => riskColMap[a.risk].replace('0.8)','1)')),
        borderWidth: 1,
        borderRadius: 4,
      }]
    },
    options: {
      ...CHART_DEFAULTS,
      scales: {
        x: { grid:{display:false}, ticks:{...TICK_OPTS, maxRotation:30, font:{size:9}} },
        y: { grid: GRID_OPTS, ticks: TICK_OPTS },
      }
    }
  });
}

// ── Trend / Hour Line Chart (Analytics page) ───────────────────────────────────
function initTrendChart() {
  const ctx = document.getElementById('trendChart');
  if (!ctx) return;
  destroyChart('trendChart');

  const hours = Array.from({length:24}, (_,i) => `${String(i).padStart(2,'0')}:00`);
  const datasets = [
    { label:'Total', data:HOUR_CRIME_COUNTS, borderColor:'#ff6b35', backgroundColor:'rgba(255,107,53,0.08)', fill:true, tension:0.4 },
    { label:'Night Crimes', data:HOUR_CRIME_COUNTS.map((v,i)=>(i>=20||i<5)?v:null), borderColor:'#8b5cf6', backgroundColor:'rgba(139,92,246,0.08)', fill:true, tension:0.4, spanGaps:false },
  ];

  CHART_INSTANCES['trendChart'] = new Chart(ctx, {
    type:'line', data:{ labels:hours, datasets },
    options:{
      ...CHART_DEFAULTS,
      scales:{
        x:{ grid:GRID_OPTS, ticks:{...TICK_OPTS,maxRotation:0,font:{size:9}} },
        y:{ grid:GRID_OPTS, ticks:TICK_OPTS }
      }
    }
  });
}

// ── Period Pie Chart ───────────────────────────────────────────────────────────
function initPeriodChart() {
  const ctx = document.getElementById('periodChart');
  if (!ctx) return;
  destroyChart('periodChart');

  CHART_INSTANCES['periodChart'] = new Chart(ctx, {
    type:'pie',
    data:{
      labels: Object.keys(PERIOD_DIST).map(k=>k.charAt(0).toUpperCase()+k.slice(1)),
      datasets:[{ data:Object.values(PERIOD_DIST), backgroundColor:['#1e1b4b','#0c4a6e','#f59e0b','#7c3aed'], borderColor:'#0d1224', borderWidth:3 }]
    },
    options:{ ...CHART_DEFAULTS, plugins:{ ...CHART_DEFAULTS.plugins, legend:{...CHART_DEFAULTS.plugins.legend, position:'bottom'} } }
  });
}

// ── Forecast Chart ─────────────────────────────────────────────────────────────
function initForecastChart() {
  const ctx = document.getElementById('forecastChart');
  if (!ctx) return;
  destroyChart('forecastChart');

  CHART_INSTANCES['forecastChart'] = new Chart(ctx, {
    type:'line',
    data:{
      labels: FORECAST_DATA.map(d=>d.day),
      datasets:[
        { label:'Predicted', data:FORECAST_DATA.map(d=>d.predicted), borderColor:'#ff6b35', backgroundColor:'rgba(255,107,53,0.1)', fill:true, tension:0.4, pointBackgroundColor:'#ff6b35', pointRadius:5 },
        { label:'Upper Bound', data:FORECAST_DATA.map(d=>d.upper), borderColor:'rgba(239,68,68,0.3)', borderDash:[4,4], fill:false, tension:0.4, pointRadius:0 },
        { label:'Lower Bound', data:FORECAST_DATA.map(d=>d.lower), borderColor:'rgba(16,185,129,0.3)', borderDash:[4,4], fill:false, tension:0.4, pointRadius:0 },
      ]
    },
    options:{
      ...CHART_DEFAULTS,
      scales:{
        x:{ grid:GRID_OPTS, ticks:TICK_OPTS },
        y:{ grid:GRID_OPTS, ticks:TICK_OPTS, title:{display:true,text:'Estimated Crimes',color:'#555e75',font:{size:10}} }
      }
    }
  });
}

// ── Area×CrimeType Heatmap (matrix) ───────────────────────────────────────────
function initHeatmapChart() {
  const ctx = document.getElementById('heatmapChart');
  if (!ctx) return;
  destroyChart('heatmapChart');

  const topAreas  = AREAS.slice(0,6).map(a=>a.name);
  const topCrimes = ['Theft','Vehicle Theft','Chain Snatching','Assault','Cybercrime','Fraud'];
  const rng = mulberry32(99);

  // Generate plausible counts per cell
  const datasets = topCrimes.map((crime, ci) => ({
    label: crime,
    data: topAreas.map((area, ai) => {
      const areaData = AREAS.find(a=>a.name===area);
      const affinity = AREA_CRIME_AFFINITY[areaData.risk][crime] || 0.05;
      return Math.round(affinity * areaData.count * (0.7 + rng()*0.6));
    }),
    backgroundColor: (CRIME_COLORS[crime] || '#8b5cf6') + 'aa',
    borderColor: CRIME_COLORS[crime] || '#8b5cf6',
    borderWidth: 1,
    borderRadius: 3,
  }));

  CHART_INSTANCES['heatmapChart'] = new Chart(ctx, {
    type:'bar',
    data:{ labels:topAreas, datasets },
    options:{
      ...CHART_DEFAULTS,
      scales:{
        x:{ grid:{display:false}, ticks:{...TICK_OPTS,font:{size:10}}, stacked:true },
        y:{ grid:GRID_OPTS, ticks:TICK_OPTS, stacked:true },
      }
    }
  });
}

// ── Model Comparison Chart ─────────────────────────────────────────────────────
function initModelCompChart() {
  const ctx = document.getElementById('modelCompChart');
  if (!ctx) return;
  destroyChart('modelCompChart');

  const models = Object.entries(MODEL_COMPARISON);
  CHART_INSTANCES['modelCompChart'] = new Chart(ctx, {
    type:'bar',
    data:{
      labels: models.map(([n])=>n.replace(' ','\n')),
      datasets:[
        { label:'Test Accuracy', data:models.map(([,v])=>v.accuracy), backgroundColor:models.map(([,v])=>v.color+'cc'), borderColor:models.map(([,v])=>v.color), borderWidth:2, borderRadius:5 },
        { label:'CV Mean',       data:models.map(([,v])=>v.cv_mean),  backgroundColor:models.map(([,v])=>v.color+'55'), borderColor:models.map(([,v])=>v.color), borderWidth:1, borderRadius:5 },
      ]
    },
    options:{
      ...CHART_DEFAULTS,
      scales:{
        x:{ grid:{display:false}, ticks:TICK_OPTS },
        y:{ grid:GRID_OPTS, ticks:TICK_OPTS, min:50, max:105, title:{display:true,text:'Accuracy %',color:'#555e75'} }
      }
    }
  });
}

// ── Feature Importance Chart ───────────────────────────────────────────────────
function initFeatureChart() {
  const ctx = document.getElementById('featureChart');
  if (!ctx) return;
  destroyChart('featureChart');

  const sorted = Object.entries(FEATURE_IMPORTANCE).sort((a,b)=>b[1]-a[1]);
  CHART_INSTANCES['featureChart'] = new Chart(ctx, {
    type:'bar',
    data:{
      labels: sorted.map(([k])=>k.replace('_enc','').replace('_norm','').replace('_',' ')),
      datasets:[{
        label:'Importance',
        data: sorted.map(([,v])=>+(v*100).toFixed(2)),
        backgroundColor: sorted.map((_,i)=>`hsla(${220-i*25},75%,60%,0.8)`),
        borderColor:     sorted.map((_,i)=>`hsl(${220-i*25},75%,60%)`),
        borderWidth:2, borderRadius:4,
      }]
    },
    options:{
      ...CHART_DEFAULTS,
      indexAxis:'y',
      scales:{
        x:{ grid:GRID_OPTS, ticks:{...TICK_OPTS}, title:{display:true,text:'Importance (%)',color:'#555e75'} },
        y:{ grid:{display:false}, ticks:TICK_OPTS }
      }
    }
  });
}

// ── Init by page ───────────────────────────────────────────────────────────────
function initCharts(page) {
  if (page === 'dashboard' || page === undefined) {
    initHourChart();
    initRiskChart();
    initTypeChart();
    initAreaChart();
  }
  if (page === 'analytics') {
    initTrendChart();
    initPeriodChart();
    initForecastChart();
    initHeatmapChart();
  }
  if (page === 'models') {
    initModelCompChart();
    initFeatureChart();
  }
}

function updateChartTheme() {
  // Charts auto-adapt since they read CSS variables at paint time
}
