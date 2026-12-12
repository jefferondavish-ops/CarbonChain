"""Reproducible SYNTHETIC demonstration datasets (seed=42). Not real market/emission data."""
import os
import numpy as np
import pandas as pd

D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "datasets")
os.makedirs(D, exist_ok=True)
rng = np.random.default_rng(42)

# sample_transactions.csv : 400 normal + 20 injected anomalies (label=1)
n = 400
q = np.clip(rng.normal(90, 45, n), 5, 400).round()
p = np.clip(rng.normal(110, 12, n), 70, 150).round(2)
rows = [(a, b, 0) for a, b in zip(q, p)]
for _ in range(10):
    rows.append((float(rng.integers(800, 5000)), round(float(rng.uniform(100, 120)), 2), 1))
for _ in range(6):
    rows.append((float(rng.integers(20, 100)), round(float(rng.uniform(400, 1500)), 2), 1))
for _ in range(4):
    rows.append((float(rng.integers(1000, 5000)), round(float(rng.uniform(300, 900)), 2), 1))
tx = pd.DataFrame(rows, columns=["quantity", "price_per_credit", "label"])
tx["total_price"] = (tx.quantity * tx.price_per_credit).round(2)
tx = tx.sample(frac=1, random_state=42).reset_index(drop=True)
tx.insert(0, "transaction_id", range(1, len(tx) + 1))
tx.insert(1, "company_id", rng.integers(1, 11, len(tx)))
tx[["transaction_id", "company_id", "quantity", "price_per_credit", "total_price", "label"]].to_csv(
    os.path.join(D, "sample_transactions.csv"), index=False)

# sample_emission_history.csv : 10 companies x 24 months
recs = []
periods = pd.period_range("2024-11", periods=24, freq="M").astype(str)
for cid in range(1, 11):
    base, slope = rng.uniform(4500, 7500), rng.uniform(-44, 60)
    for t in range(24):
        recs.append((cid, t, periods[t], round(base + slope * t + rng.normal(0, 120), 2)))
pd.DataFrame(recs, columns=["company_id", "period_index", "period", "emissions_kg"]).to_csv(
    os.path.join(D, "sample_emission_history.csv"), index=False)

names = ["GreenTech Pvt. Ltd.", "EcoEnergy Ltd.", "GreenBuild Corp.", "CleanPower Inc.", "NatureTech Pvt."]
pd.DataFrame({"company_id": range(1, 6), "name": names,
              "email": [f"company{i}@carbonchain.test" for i in range(1, 6)],
              "contact": [f"+91900000000{i}" for i in range(1, 6)]}).to_csv(
    os.path.join(D, "sample_companies.csv"), index=False)
pd.DataFrame({"credit_id": range(1, 6), "company_id": [1, 2, 3, 4, 5],
              "project": ["Solar Plant Operations", "Wind Farm - Phase II", "Green Building Retrofit",
                          "Hydro Power Upgrade", "Reforestation Block A"],
              "quantity": [1.64, 500, 120, 300, 75.5]}).to_csv(os.path.join(D, "sample_carbon_credits.csv"), index=False)
pd.DataFrame({"tx_id": [1, 2, 3, 4], "seller_id": [2, 3, 4, 5], "buyer_id": [1, 1, 2, 3],
              "quantity": [200, 150, 80, 1000], "price_per_credit": [110, 105, 112, 108],
              "total_price": [22000, 15750, 8960, 108000], "demo_flag": [0, 0, 0, 1]}).to_csv(
    os.path.join(D, "sample_business_transactions.csv"), index=False)
print("datasets written to", os.path.abspath(D))
