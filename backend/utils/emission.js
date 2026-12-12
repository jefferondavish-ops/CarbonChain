// Research-paper formulas: factors, baseline B=5000 kg, 1 credit = 1000 kg CO2e
const FACTORS = { electricity: 0.82, diesel: 2.68, petrol: 2.31, naturalGas: 2.03, manufacturing: 1.5 };
const BASELINE = 5000, CREDIT_KG = 1000;
const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
function calculate(a) {
  const breakdown = {};
  let total = 0;
  for (const k of Object.keys(FACTORS)) { breakdown[k] = r2((Number(a[k]) || 0) * FACTORS[k]); total += (Number(a[k]) || 0) * FACTORS[k]; }
  total = r2(total);
  return { breakdown, totalEmission: total, baseline: BASELINE,
    creditsEarned: r2(Math.max(BASELINE - total, 0) / CREDIT_KG), creditsRequired: r2(Math.max(total - BASELINE, 0) / CREDIT_KG) };
}
// Rule-based recommendation (paper Eq. 15) - NOT a machine learning model
function recommend(b) {
  if (b < 0) return { action: 'Buy', urgency: 'High' };
  if (b < 10) return { action: 'Buy', urgency: 'Medium' };
  if (b <= 50) return { action: 'Hold', urgency: 'Low' };
  return { action: 'Sell', urgency: 'Low' };
}
module.exports = { FACTORS, BASELINE, CREDIT_KG, calculate, recommend, r2 };
