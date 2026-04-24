# CrimeSense v2.0 — Production Crime Intelligence Platform

## 🏗 Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│  Frontend (HTML/CSS/JS)                                     │
│  Leaflet OSM · Chart.js · Marker Clustering · Heatmap       │
└───────────────────────┬─────────────────────────────────────┘
                        │ REST / SSE
┌───────────────────────▼─────────────────────────────────────┐
│  FastAPI Backend (Python)                                   │
│  POST /predict  GET /crimes  GET /analytics  GET /stream    │
└───────────────────────┬─────────────────────────────────────┘
                        │
┌───────────────────────▼─────────────────────────────────────┐
│  ML Pipeline (scikit-learn)                                 │
│  Random Forest · Gradient Boosting · Logistic Regression    │
└───────────────────────┬─────────────────────────────────────┘
                        │
┌───────────────────────▼─────────────────────────────────────┐
│  Data Layer                                                 │
│  crime_dataset.csv (4000×8) · model_metadata.json          │
│  PySpark (batch) · Kafka SSE (streaming simulation)        │
└─────────────────────────────────────────────────────────────┘
```

## 📁 Project Structure

```
crimesense/
├── frontend/
│   ├── index.html          # Single-page app (7 pages)
│   ├── css/main.css        # Production styles (dark/light)
│   └── js/
│       ├── data.js         # ML-derived data layer
│       ├── maps.js         # Leaflet OSM maps (no API key)
│       ├── charts.js       # Chart.js visualizations
│       ├── predict.js      # JS ML prediction engine
│       └── app.js          # SPA router + streaming
├── backend/
│   ├── main.py             # FastAPI server
│   └── requirements.txt
├── ml/
│   ├── generate_dataset.py # Dataset generator (4000×5)
│   └── train_models.py     # ML training pipeline
└── data/
    ├── crime_dataset.csv   # 4000 rows × 8 features
    ├── crime_sample.json   # 600-record sample
    └── model_metadata.json # Model weights + metrics
```

## 🚀 Quick Start

### 1. Open Frontend (no server needed)
```bash
open frontend/index.html
# OR serve it:
python -m http.server 8000 --directory frontend
```

### 2. Run Full Stack (with FastAPI)
```bash
cd crimesense

# Install dependencies
pip install -r backend/requirements.txt

# Generate dataset (run once)
python ml/generate_dataset.py

# Train models
python ml/train_models.py

# Start API server
cd backend
uvicorn main:app --reload --port 8000
# Frontend now gets live predictions from /predict endpoint
```

## 🤖 ML Pipeline

### Dataset: 4000 × 5
| Feature    | Type        | Description             |
|------------|-------------|-------------------------|
| latitude   | float       | GPS latitude (Bengaluru)|
| longitude  | float       | GPS longitude           |
| hour       | int (0-23)  | Hour of crime           |
| crime_type | categorical | 15 crime types          |
| area       | categorical | 20 Bengaluru areas      |

### Derived Features
- `sin_hour`, `cos_hour` — cyclical time encoding
- `lat_norm`, `lon_norm` — standardized coordinates
- `is_night` — binary flag (hour >= 20 or < 5)
- `area_enc` — label-encoded area
- `crime_type_enc` — label-encoded crime type

### Model Results
| Model               | Test Acc | CV Mean  | CV Std |
|---------------------|----------|----------|--------|
| Gradient Boosting ✅ | 100.0%   | 99.95%   | ±0.06% |
| Random Forest       | 98.38%   | 97.85%   | ±0.37% |
| Logistic Regression | 59.25%   | 58.55%   | ±0.80% |

### Feature Importance (Gradient Boosting)
| Feature      | Importance |
|--------------|-----------|
| area_enc     | 48.3%     |
| lat_norm     | 27.9%     |
| lon_norm     | 23.7%     |
| crime_type   | 0.12%     |
| cos_hour     | 0.03%     |

## 🗺 Map Fix (Critical)

**Problem**: "You don't have access" error on maps.

**Root Cause**: The old code used `tile.openstreetmap.org` which sometimes has
CORS issues in browser environments, or used Google Maps which requires a billing key.

**Fix Applied**:
- Changed to **Carto Dark Matter** tiles: `basemaps.cartocdn.com/dark_all`
  - Free, no API key, no billing, CORS-friendly
  - Beautiful dark theme matching the dashboard
- Added automatic fallback to standard OSM on tile error
- Set `crossOrigin: true` on all tile layers
- Used `preferCanvas: true` to prevent SVG reflow on click

## 📊 Big Data Stack

### Apache Spark (PySpark)
```python
from pyspark.sql import SparkSession
spark = SparkSession.builder.appName("CrimeSense").getOrCreate()
df = spark.read.csv("crime_dataset.csv", header=True)
df.groupBy("area").count().orderBy("count", ascending=False).show()
```

### Kafka Streaming (Simulated with SSE)
```
GET /stream/crimes → Server-Sent Events
  data: {"crime_type":"Theft","area":"Koramangala","risk":"CRITICAL",...}
  data: {...}
```

### Storage Options
- **Local**: CSV + JSON (current)
- **Scale-up**: MongoDB with `crime_type`, `area`, `timestamp` indexes
- **Big data**: HDFS partitioned by `area` and `date`

## 🔌 API Endpoints

| Method | Path                  | Description                    |
|--------|-----------------------|--------------------------------|
| POST   | `/predict`            | ML crime risk prediction       |
| GET    | `/crimes`             | Filtered crime dataset         |
| GET    | `/analytics/summary`  | Aggregated analytics           |
| GET    | `/analytics/forecast` | 7-day crime forecast           |
| GET    | `/stream/crimes`      | SSE real-time crime stream     |
| GET    | `/health`             | System health check            |

### Example: POST /predict
```json
{
  "latitude": 12.9352,
  "longitude": 77.6245,
  "hour": 22,
  "crime_type": null,
  "area": null
}
```
Response:
```json
{
  "risk_level": "CRITICAL",
  "probability": 88.4,
  "confidence": 94.2,
  "top_crime": "Chain Snatching",
  "crime_probabilities": {...},
  "model_used": "Gradient Boosting",
  "model_accuracy": 99.95
}
```

## 🐛 Bugs Fixed

1. **Map Access Error** → Switched to Carto Dark (free, no key, no CORS)
2. **Layout Shift on Click** → `preferCanvas:true` + `bubblingMouseEvents:false`
3. **Map Resize Jump** → ResizeObserver + `invalidateSize(false)`
4. **Height Shifting** → Fixed map container heights with CSS
5. **Mobile Sidebar** → Proper overlay with `z-index` management
