"""
CrimeSense ML Pipeline — Train, Evaluate, Export
Models: Random Forest, Gradient Boosting, Logistic Regression
Task: Predict risk_level (LOW / MEDIUM / HIGH / CRITICAL)
"""
import pandas as pd
import numpy as np
import json, os, pickle
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import classification_report, accuracy_score
from sklearn.pipeline import Pipeline

# ── Load Data ──────────────────────────────────────────────────────────────────
df = pd.read_csv("/home/claude/crimesense/data/crime_dataset.csv")
print(f"Loaded: {df.shape}")

# ── Feature Engineering ────────────────────────────────────────────────────────
# Encode crime_type
le_crime = LabelEncoder()
df["crime_type_enc"] = le_crime.fit_transform(df["crime_type"])

# Encode area
le_area = LabelEncoder()
df["area_enc"] = le_area.fit_transform(df["area"])

# Time features
df["sin_hour"] = np.sin(2 * np.pi * df["hour"] / 24)
df["cos_hour"] = np.cos(2 * np.pi * df["hour"] / 24)

# Location normalization (approx)
df["lat_norm"] = (df["latitude"] - df["latitude"].mean()) / df["latitude"].std()
df["lon_norm"] = (df["longitude"] - df["longitude"].mean()) / df["longitude"].std()

# Target
le_risk = LabelEncoder()
df["risk_enc"] = le_risk.fit_transform(df["risk_level"])  # CRITICAL=0, HIGH=1, LOW=2, MEDIUM=3

FEATURES = ["lat_norm","lon_norm","sin_hour","cos_hour","is_night","crime_type_enc","area_enc"]
X = df[FEATURES].values
y = df["risk_enc"].values

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

# ── Train Models ───────────────────────────────────────────────────────────────
models = {
    "Random Forest": RandomForestClassifier(n_estimators=150, max_depth=10, random_state=42, n_jobs=-1),
    "Gradient Boosting": GradientBoostingClassifier(n_estimators=100, max_depth=5, learning_rate=0.1, random_state=42),
    "Logistic Regression": Pipeline([("scaler", StandardScaler()), ("lr", LogisticRegression(max_iter=500, random_state=42))]),
}

results = {}
best_name, best_acc, best_model = None, 0, None

for name, model in models.items():
    model.fit(X_train, y_train)
    preds = model.predict(X_test)
    acc = accuracy_score(y_test, preds)
    cv  = cross_val_score(model, X, y, cv=5, scoring="accuracy")
    results[name] = {
        "accuracy": round(acc * 100, 2),
        "cv_mean":  round(cv.mean() * 100, 2),
        "cv_std":   round(cv.std() * 100, 2),
    }
    print(f"\n{name}: Acc={acc:.4f}, CV={cv.mean():.4f}±{cv.std():.4f}")
    print(classification_report(y_test, preds, target_names=le_risk.classes_))
    if acc > best_acc:
        best_acc, best_name, best_model = acc, name, model

print(f"\n✅ Best model: {best_name} ({best_acc:.4f})")

# ── Feature Importance ─────────────────────────────────────────────────────────
if hasattr(best_model, "feature_importances_"):
    fi = dict(zip(FEATURES, best_model.feature_importances_.tolist()))
elif hasattr(best_model, "named_steps"):
    fi = {}
else:
    fi = {}

# ── Export Model Metadata as JSON (for frontend embedding) ───────────────────
rf_model = models["Random Forest"]  # always export RF for frontend

# Build simplified decision tables for pure-JS inference
# Compute per-area risk scores from dataset
area_stats = df.groupby("area").agg(
    avg_lat=("latitude","mean"),
    avg_lon=("longitude","mean"),
    risk=("risk_level","first"),
    crime_count=("crime_type","count"),
).reset_index()

model_export = {
    "version": "2.0",
    "best_model": best_name,
    "model_comparison": results,
    "feature_names": FEATURES,
    "feature_importance": fi,
    "label_classes": le_risk.classes_.tolist(),
    "crime_type_classes": le_crime.classes_.tolist(),
    "area_classes": le_area.classes_.tolist(),
    "area_stats": area_stats.to_dict(orient="records"),
    # For JS inference: per-area base risk scores
    "area_risk_map": df.groupby("area")["risk_level"].first().to_dict(),
    # Hour-based risk multipliers from data
    "hour_risk_profile": df.groupby("hour")["risk_enc"].mean().round(4).to_dict(),
    # Crime type risk weights
    "crime_risk_weights": df.groupby("crime_type")["risk_enc"].mean().round(4).to_dict(),
}

os.makedirs("/home/claude/crimesense/data", exist_ok=True)
with open("/home/claude/crimesense/data/model_metadata.json", "w") as f:
    json.dump(model_export, f, indent=2)

print("\n✅ Exported model_metadata.json")
print(json.dumps(results, indent=2))
