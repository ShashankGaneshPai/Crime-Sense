"""
CrimeSense ML — Dataset Generator (4000 × 5 structure)
Features: latitude, longitude, hour, crime_type, area
"""
import pandas as pd
import numpy as np
import json, os

np.random.seed(42)

AREAS = [
    {"name":"Koramangala","lat":12.9352,"lon":77.6245,"risk":"CRITICAL"},
    {"name":"Indiranagar","lat":12.9784,"lon":77.6408,"risk":"HIGH"},
    {"name":"MG Road","lat":12.9750,"lon":77.6099,"risk":"HIGH"},
    {"name":"BTM Layout","lat":12.9166,"lon":77.6101,"risk":"HIGH"},
    {"name":"Whitefield","lat":12.9698,"lon":77.7500,"risk":"MEDIUM"},
    {"name":"Marathahalli","lat":12.9591,"lon":77.6974,"risk":"MEDIUM"},
    {"name":"Malleshwaram","lat":13.0030,"lon":77.5705,"risk":"MEDIUM"},
    {"name":"HSR Layout","lat":12.9121,"lon":77.6446,"risk":"MEDIUM"},
    {"name":"Jayanagar","lat":12.9308,"lon":77.5833,"risk":"LOW"},
    {"name":"Hebbal","lat":13.0351,"lon":77.5970,"risk":"LOW"},
    {"name":"Yelahanka","lat":13.1007,"lon":77.5963,"risk":"LOW"},
    {"name":"Electronic City","lat":12.8399,"lon":77.6770,"risk":"LOW"},
    {"name":"Bellandur","lat":12.9259,"lon":77.6762,"risk":"MEDIUM"},
    {"name":"Rajajinagar","lat":12.9895,"lon":77.5533,"risk":"LOW"},
    {"name":"Silk Board","lat":12.9181,"lon":77.6223,"risk":"MEDIUM"},
    {"name":"KR Puram","lat":13.0102,"lon":77.6927,"risk":"MEDIUM"},
    {"name":"Ulsoor","lat":12.9761,"lon":77.6226,"risk":"HIGH"},
    {"name":"Shivajinagar","lat":12.9885,"lon":77.5997,"risk":"HIGH"},
    {"name":"JP Nagar","lat":12.9102,"lon":77.5852,"risk":"MEDIUM"},
    {"name":"Domlur","lat":12.9607,"lon":77.6401,"risk":"MEDIUM"},
]

CRIME_TYPES = [
    "Theft","Vehicle Theft","Chain Snatching","Assault","Burglary",
    "Cybercrime","Robbery","Vandalism","Fraud","Eve Teasing",
    "Drug Offence","Hit and Run","Kidnapping","Domestic Violence","Trespassing"
]

RISK_AFFINITY = {
    "CRITICAL": {"Chain Snatching":0.22,"Assault":0.18,"Theft":0.20,"Robbery":0.14,"Vehicle Theft":0.12,"Burglary":0.08,"Eve Teasing":0.06},
    "HIGH":     {"Vehicle Theft":0.22,"Theft":0.24,"Robbery":0.15,"Burglary":0.14,"Eve Teasing":0.10,"Assault":0.08,"Vandalism":0.07},
    "MEDIUM":   {"Theft":0.26,"Cybercrime":0.20,"Fraud":0.18,"Vehicle Theft":0.16,"Vandalism":0.10,"Hit and Run":0.10},
    "LOW":      {"Cybercrime":0.25,"Fraud":0.22,"Hit and Run":0.15,"Trespassing":0.14,"Vandalism":0.12,"Domestic Violence":0.12},
}

HOUR_WEIGHTS = [0.6,0.3,0.2,0.15,0.12,0.1,0.2,0.4,0.7,0.9,1.0,0.95,
                0.9,0.95,1.0,1.0,1.05,1.1,1.4,1.6,1.75,1.5,1.2,0.9]
AREA_WEIGHTS = {"CRITICAL":5,"HIGH":3.5,"MEDIUM":2,"LOW":1}

def weighted_pick(items, weights):
    weights = np.array(weights, dtype=float)
    weights /= weights.sum()
    return np.random.choice(len(items), p=weights)

def pick_crime(risk):
    affinity = RISK_AFFINITY[risk]
    base = 1/len(CRIME_TYPES)
    types = list(affinity.keys()) + [t for t in CRIME_TYPES if t not in affinity]
    wts   = [affinity.get(t, base*0.4) for t in types]
    wts = np.array(wts, dtype=float)
    wts /= wts.sum()
    return types[np.random.choice(len(types), p=wts)]

rows = []
area_weights_list = [AREA_WEIGHTS[a["risk"]] for a in AREAS]
aw = np.array(area_weights_list, dtype=float)
aw /= aw.sum()
hw = np.array(HOUR_WEIGHTS, dtype=float)
hw /= hw.sum()

for i in range(4000):
    ai   = np.random.choice(len(AREAS), p=aw)
    area = AREAS[ai]
    lat  = area["lat"] + np.random.uniform(-0.025, 0.025)
    lon  = area["lon"] + np.random.uniform(-0.025, 0.025)
    hour = np.random.choice(24, p=hw)
    ctype = pick_crime(area["risk"])
    day_period = "night" if (hour>=20 or hour<5) else ("morning" if hour<12 else ("afternoon" if hour<17 else "evening"))
    rows.append({
        "latitude":  round(float(lat), 6),
        "longitude": round(float(lon), 6),
        "hour":      int(hour),
        "crime_type":ctype,
        "area":      area["name"],
        "risk_level": area["risk"],
        "is_night":   int(hour >= 20 or hour < 5),
        "day_period": day_period,
    })

df = pd.DataFrame(rows)
os.makedirs("/home/claude/crimesense/data", exist_ok=True)
df.to_csv("/home/claude/crimesense/data/crime_dataset.csv", index=False)

# Also export as JSON for frontend consumption (sample of 600)
sample = df.sample(600, random_state=42).to_dict(orient="records")
with open("/home/claude/crimesense/data/crime_sample.json","w") as f:
    json.dump(sample, f)

print(f"Dataset shape: {df.shape}")
print(df["risk_level"].value_counts())
print(df["crime_type"].value_counts().head(5))
