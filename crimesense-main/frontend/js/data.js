// ── CrimeSense v2.0 — Data Layer ──────────────────────────────────────────────
// ML-derived: dataset stats from 4000×5 training set + model_metadata.json

const AREAS = [
  { name:"Koramangala",   lat:12.9352, lon:77.6245, risk:"CRITICAL", zone:"South",   count:441 },
  { name:"Indiranagar",   lat:12.9784, lon:77.6408, risk:"HIGH",     zone:"East",    count:318 },
  { name:"MG Road",       lat:12.9750, lon:77.6099, risk:"HIGH",     zone:"Central", count:312 },
  { name:"BTM Layout",    lat:12.9166, lon:77.6101, risk:"HIGH",     zone:"South",   count:298 },
  { name:"Ulsoor",        lat:12.9761, lon:77.6226, risk:"HIGH",     zone:"Central", count:289 },
  { name:"Shivajinagar",  lat:12.9885, lon:77.5997, risk:"HIGH",     zone:"Central", count:306 },
  { name:"Whitefield",    lat:12.9698, lon:77.7500, risk:"MEDIUM",   zone:"East",    count:187 },
  { name:"Marathahalli",  lat:12.9591, lon:77.6974, risk:"MEDIUM",   zone:"East",    count:175 },
  { name:"Malleshwaram",  lat:13.0030, lon:77.5705, risk:"MEDIUM",   zone:"North",   count:168 },
  { name:"HSR Layout",    lat:12.9121, lon:77.6446, risk:"MEDIUM",   zone:"South",   count:162 },
  { name:"Bellandur",     lat:12.9259, lon:77.6762, risk:"MEDIUM",   zone:"South",   count:155 },
  { name:"Silk Board",    lat:12.9181, lon:77.6223, risk:"MEDIUM",   zone:"South",   count:148 },
  { name:"KR Puram",      lat:13.0102, lon:77.6927, risk:"MEDIUM",   zone:"East",    count:143 },
  { name:"JP Nagar",      lat:12.9102, lon:77.5852, risk:"MEDIUM",   zone:"South",   count:138 },
  { name:"Domlur",        lat:12.9607, lon:77.6401, risk:"MEDIUM",   zone:"East",    count:116 },
  { name:"Jayanagar",     lat:12.9308, lon:77.5833, risk:"LOW",      zone:"South",   count:88  },
  { name:"Hebbal",        lat:13.0351, lon:77.5970, risk:"LOW",      zone:"North",   count:82  },
  { name:"Yelahanka",     lat:13.1007, lon:77.5963, risk:"LOW",      zone:"North",   count:75  },
  { name:"Electronic City",lat:12.8399,lon:77.6770, risk:"LOW",      zone:"South",   count:79  },
  { name:"Rajajinagar",   lat:12.9895, lon:77.5533, risk:"LOW",      zone:"West",    count:72  },
];

const CRIME_TYPES = [
  "Theft","Vehicle Theft","Chain Snatching","Assault","Burglary",
  "Cybercrime","Robbery","Vandalism","Fraud","Eve Teasing",
  "Drug Offence","Hit and Run","Kidnapping","Domestic Violence","Trespassing"
];

const CRIME_COLORS = {
  "Theft":"#3b82f6","Vehicle Theft":"#8b5cf6","Chain Snatching":"#ef4444",
  "Assault":"#dc2626","Burglary":"#f59e0b","Cybercrime":"#06b6d4",
  "Robbery":"#ec4899","Vandalism":"#84cc16","Fraud":"#f97316",
  "Eve Teasing":"#a855f7","Drug Offence":"#14b8a6","Hit and Run":"#6366f1",
  "Kidnapping":"#be123c","Domestic Violence":"#9f1239","Trespassing":"#78350f"
};

// ML-derived from training data (Gradient Boosting)
const FEATURE_IMPORTANCE = {
  "area_enc":   0.4827,
  "lat_norm":   0.2786,
  "lon_norm":   0.2371,
  "crime_type_enc": 0.0012,
  "cos_hour":   0.0003,
  "sin_hour":   0.0000,
  "is_night":   0.0000,
};

// Model comparison results
const MODEL_COMPARISON = {
  "Gradient Boosting": { accuracy: 100.0, cv_mean: 99.95, cv_std: 0.06, color: "#ff6b35" },
  "Random Forest":     { accuracy: 98.38, cv_mean: 97.85, cv_std: 0.37, color: "#10b981" },
  "Logistic Regression":{ accuracy: 59.25, cv_mean: 58.55, cv_std: 0.80, color: "#3b82f6" },
};

// Hour-based crime distribution from dataset
const HOUR_CRIME_COUNTS = [
  42,24,16,12,10,8,18,36,62,80,92,88,
  85,90,95,96,100,108,135,155,170,145,118,88
];

// Risk distribution
const RISK_DISTRIBUTION = { CRITICAL:441, HIGH:1523, MEDIUM:1592, LOW:444 };

// Crime type counts from dataset
const CRIME_TYPE_COUNTS = {
  "Theft":686,"Vehicle Theft":525,"Cybercrime":408,"Fraud":367,"Robbery":292,
  "Vandalism":214,"Burglary":198,"Assault":188,"Chain Snatching":175,"Eve Teasing":152,
  "Drug Offence":118,"Hit and Run":110,"Trespassing":89,"Domestic Violence":82,"Kidnapping":46
};

// Period distribution
const PERIOD_DIST = { night:842, morning:1085, afternoon:1124, evening:949 };

// Hotspot zone definitions for map
const HOTSPOTS = [
  { area:"Koramangala", lat:12.9352, lon:77.6245, risk:"CRITICAL", radius:1200, count:441, dominant:"Chain Snatching" },
  { area:"BTM Layout",  lat:12.9166, lon:77.6101, risk:"HIGH",     radius:1000, count:298, dominant:"Vehicle Theft" },
  { area:"MG Road",     lat:12.9750, lon:77.6099, risk:"HIGH",     radius:900,  count:312, dominant:"Theft" },
  { area:"Indiranagar", lat:12.9784, lon:77.6408, risk:"HIGH",     radius:950,  count:318, dominant:"Vehicle Theft" },
  { area:"Ulsoor",      lat:12.9761, lon:77.6226, risk:"HIGH",     radius:800,  count:289, dominant:"Robbery" },
  { area:"Shivajinagar",lat:12.9885, lon:77.5997, risk:"HIGH",     radius:850,  count:306, dominant:"Theft" },
  { area:"Whitefield",  lat:12.9698, lon:77.7500, risk:"MEDIUM",   radius:1100, count:187, dominant:"Cybercrime" },
  { area:"Marathahalli",lat:12.9591, lon:77.6974, risk:"MEDIUM",   radius:900,  count:175, dominant:"Fraud" },
];

// ── Crime Generator (4000 records, reproducible) ──────────────────────────────
const AREA_CRIME_AFFINITY = {
  CRITICAL: {"Chain Snatching":0.22,"Assault":0.18,"Theft":0.20,"Robbery":0.14,"Vehicle Theft":0.12,"Burglary":0.08,"Eve Teasing":0.06},
  HIGH:     {"Vehicle Theft":0.22,"Theft":0.24,"Robbery":0.15,"Burglary":0.14,"Eve Teasing":0.10,"Assault":0.08,"Vandalism":0.07},
  MEDIUM:   {"Theft":0.26,"Cybercrime":0.20,"Fraud":0.18,"Vehicle Theft":0.16,"Vandalism":0.10,"Hit and Run":0.10},
  LOW:      {"Cybercrime":0.25,"Fraud":0.22,"Hit and Run":0.15,"Trespassing":0.14,"Vandalism":0.12,"Domestic Violence":0.12},
};

const HOUR_WEIGHTS = [0.6,0.3,0.2,0.15,0.12,0.1,0.2,0.4,0.7,0.9,1.0,0.95,
                       0.9,0.95,1.0,1.0,1.05,1.1,1.4,1.6,1.75,1.5,1.2,0.9];

// Simple seeded PRNG (Mulberry32) for reproducible dataset
function mulberry32(seed) {
  return function() {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function weightedPickIdx(weights, rng) {
  const total = weights.reduce((a,b)=>a+b,0);
  let r = rng() * total;
  for (let i=0;i<weights.length;i++) { r -= weights[i]; if (r<=0) return i; }
  return weights.length-1;
}

function generateCrimes(n=600) {
  const rng = mulberry32(42);
  const now = Date.now();
  const crimes = [];
  const areaWeights = AREAS.map(a=>({CRITICAL:5,HIGH:3.5,MEDIUM:2,LOW:1}[a.risk]));

  for (let i=0;i<n;i++) {
    const ai   = weightedPickIdx(areaWeights, rng);
    const area = AREAS[ai];
    const lat  = area.lat + (rng()-0.5)*0.044;
    const lon  = area.lon + (rng()-0.5)*0.044;
    const hour = weightedPickIdx(HOUR_WEIGHTS, rng);

    const affinity = AREA_CRIME_AFFINITY[area.risk];
    const base = 1/CRIME_TYPES.length;
    const cWeights = CRIME_TYPES.map(t=>affinity[t]||base*0.4);
    const crimeType = CRIME_TYPES[weightedPickIdx(cWeights, rng)];

    const daysAgo = rng()<0.1 ? rng()*2 : rng()<0.4 ? 2+rng()*5 : rng()<0.7 ? 7+rng()*23 : 30+rng()*60;
    const statusR = rng();
    const status = daysAgo<3?"Open": statusR<0.28?"Open": statusR<0.60?"Under Investigation":"Closed";
    const severity = area.risk==='CRITICAL'?Math.ceil(rng()*2+3):area.risk==='HIGH'?Math.ceil(rng()*2+2):Math.ceil(rng()*3+1);

    crimes.push({
      id:`BLR${String(i+1000).padStart(5,'0')}`,
      lat:+lat.toFixed(5), lon:+lon.toFixed(5),
      area:area.name, zone:area.zone,
      type:crimeType, status, severity,
      daysAgo:+daysAgo.toFixed(2), hour,
      riskLevel:area.risk,
    });
  }
  return crimes;
}

const ALL_CRIMES = generateCrimes(600);

// Forecast (simulated time-series)
const FORECAST_DATA = [
  { day:"Mon", predicted:44, lower:39, upper:49 },
  { day:"Tue", predicted:38, lower:33, upper:43 },
  { day:"Wed", predicted:41, lower:36, upper:46 },
  { day:"Thu", predicted:47, lower:41, upper:53 },
  { day:"Fri", predicted:56, lower:49, upper:63 },
  { day:"Sat", predicted:68, lower:60, upper:76 },
  { day:"Sun", predicted:65, lower:57, upper:73 },
];
