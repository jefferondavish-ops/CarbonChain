"""Train + evaluate. Metrics are COMPUTED here, never hardcoded.
Isolation Forest is scored on the same file it is fitted on -> implementation/reproduction check only."""
import os, json
import numpy as np, pandas as pd, joblib
from sklearn.ensemble import IsolationForest
from sklearn.linear_model import LinearRegression
from sklearn.metrics import confusion_matrix, mean_absolute_error, mean_squared_error, r2_score

H = os.path.dirname(os.path.abspath(__file__))
D, M = os.path.join(H, "..", "datasets"), os.path.join(H, "..", "models")
os.makedirs(M, exist_ok=True)
FEATURES = ["quantity", "price_per_credit", "total_price"]

tx = pd.read_csv(os.path.join(D, "sample_transactions.csv"))
X = tx[FEATURES].values
model = IsolationForest(n_estimators=200, contamination=0.05, random_state=42).fit(X)
pred = (model.predict(X) == -1).astype(int)
tn, fp, fn, tp = confusion_matrix(tx.label, pred).ravel()
prec = tp / (tp + fp) if tp + fp else 0.0
rec = tp / (tp + fn) if tp + fn else 0.0
f1 = 2 * prec * rec / (prec + rec) if prec + rec else 0.0
ifm = dict(rows=len(tx), normal=int((tx.label == 0).sum()), anomalous=int((tx.label == 1).sum()),
           TN=int(tn), FP=int(fp), FN=int(fn), TP=int(tp), accuracy=round((tn + tp) / len(tx), 4),
           precision=round(prec, 4), recall=round(rec, 4), f1=round(f1, 4))
joblib.dump(model, os.path.join(M, "isolation_forest.joblib"))

em = pd.read_csv(os.path.join(D, "sample_emission_history.csv")).sort_values(["company_id", "period_index"])
yt, yp = [], []
for _, g in em.groupby("company_id"):
    y = g.emissions_kg.values
    for i in range(3, len(y)):
        m = LinearRegression().fit(np.arange(i).reshape(-1, 1), y[:i])
        yt.append(y[i]); yp.append(max(0.0, float(m.predict([[i]])[0])))
lrm = dict(companies=int(em.company_id.nunique()), observations=len(em), one_step_predictions=len(yt),
           MAE=round(float(mean_absolute_error(yt, yp)), 2), RMSE=round(float(np.sqrt(mean_squared_error(yt, yp))), 2),
           R2=round(float(r2_score(yt, yp)), 4))
joblib.dump(LinearRegression().fit(em.period_index.values.reshape(-1, 1), em.emissions_kg.values),
            os.path.join(M, "linear_regression_generic.joblib"))
out = dict(isolation_forest=ifm, linear_regression=lrm,
           note="Computed on SYNTHETIC bundled datasets. Isolation Forest metrics use the same file used for fitting "
                "(implementation/reproduction check, not an independent test-set estimate).")
json.dump(out, open(os.path.join(M, "metrics.json"), "w"), indent=2)
print(json.dumps(out, indent=2))
