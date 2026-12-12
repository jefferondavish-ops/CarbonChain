import os, json, math
import numpy as np, pandas as pd, joblib
from flask import Flask, request, jsonify
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
try:
    from flask_cors import CORS
except ImportError:  # minimal fallback so the service still runs
    CORS = None

H = os.path.dirname(os.path.abspath(__file__))
MODELS, DATA = os.path.join(H, "models"), os.path.join(H, "datasets")
FEATURES = ["quantity", "price_per_credit", "total_price"]  # fixed feature order
app = Flask(__name__)
if CORS:
    CORS(app)
else:
    @app.after_request
    def _cors(r):
        r.headers["Access-Control-Allow-Origin"] = "*"
        r.headers["Access-Control-Allow-Headers"] = "Content-Type"
        return r

def load_if():
    p = os.path.join(MODELS, "isolation_forest.joblib")
    return joblib.load(p) if os.path.exists(p) else None
IF = load_if()

def score_rows(rows):
    if IF is None:
        raise RuntimeError("Isolation Forest not trained. Run: python training/train.py")
    X = np.array([[float(r["quantity"]), float(r["price_per_credit"]),
                   float(r.get("total_price", float(r["quantity"]) * float(r["price_per_credit"])))] for r in rows])
    pred, dec = IF.predict(X), IF.decision_function(X)
    out = []
    for p, d in zip(pred, dec):
        a = -float(d)  # >0 => anomalous (matches predict == -1)
        out.append({"is_suspicious": bool(p == -1), "anomaly_score": round(a, 4),
                    "bounded_score": round(1 / (1 + math.exp(-8 * a)), 4),
                    "label": "Suspicious" if p == -1 else "Normal"})
    return out

def forecast(y):
    y = np.asarray(y, float); n = len(y)
    if n < 3: raise ValueError("At least 3 historical observations are required")
    t = np.arange(n).reshape(-1, 1)
    m = LinearRegression().fit(t, y)
    slope = float(m.coef_[0])
    res = {"next_index": n, "forecast": round(max(0.0, float(m.predict([[n]])[0])), 2),
           "slope": round(slope, 2), "intercept": round(float(m.intercept_), 2),
           "trend": "increasing" if slope > 5 else "decreasing" if slope < -5 else "stable", "backtest": [], "metrics": None}
    pr = []
    for i in range(3, n):  # chronological one-step-ahead, uses only earlier values
        mm = LinearRegression().fit(t[:i], y[:i])
        pr.append(max(0.0, float(mm.predict([[i]])[0])))
        res["backtest"].append({"index": i, "actual": round(float(y[i]), 2), "predicted": round(pr[-1], 2)})
    if len(pr) >= 2:
        ya = y[3:]
        res["metrics"] = {"MAE": round(float(mean_absolute_error(ya, pr)), 2),
                          "RMSE": round(float(np.sqrt(mean_squared_error(ya, pr))), 2),
                          "R2": round(float(r2_score(ya, pr)), 4), "n": len(pr)}
    return res

def err(msg, code=400): return jsonify({"error": msg}), code

@app.get("/health")
def health(): return jsonify({"status": "ok", "fraud_model_loaded": IF is not None})

@app.post("/api/fraud/detect")
def detect():
    d = request.get_json(silent=True) or {}
    try: return jsonify(score_rows([d])[0])
    except (KeyError, ValueError, TypeError): return err("quantity and price_per_credit (numeric) are required")
    except RuntimeError as e: return err(str(e), 503)

@app.post("/api/fraud/batch")
def batch():
    d = request.get_json(silent=True) or {}
    rows = d.get("transactions") or []
    try: return jsonify({"results": score_rows(rows)})
    except (KeyError, ValueError, TypeError): return err("each transaction needs numeric quantity and price_per_credit")
    except RuntimeError as e: return err(str(e), 503)

@app.get("/api/fraud/model-info")
def info():
    mp = os.path.join(MODELS, "metrics.json")
    return jsonify({"algorithm": "IsolationForest", "n_estimators": 200, "contamination": 0.05, "random_state": 42,
                    "features": FEATURES, "trained": IF is not None,
                    "evaluation": json.load(open(mp)) if os.path.exists(mp) else None})

@app.post("/api/forecast/emissions")
def fc():
    d = request.get_json(silent=True) or {}
    try: return jsonify(forecast(d.get("history") or []))
    except ValueError as e: return err(str(e))

@app.get("/api/forecast/company/<int:cid>")
def fc_company(cid):
    df = pd.read_csv(os.path.join(DATA, "sample_emission_history.csv"))
    g = df[df.company_id == cid].sort_values("period_index")
    if g.empty: return err("unknown company id in sample dataset (synthetic demo data)", 404)
    return jsonify(forecast(g.emissions_kg.values))

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("AI_PORT", 8000)))
