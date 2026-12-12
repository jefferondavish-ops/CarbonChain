const router = require('express').Router();
const { EmissionRecord, CarbonCredit, Transaction, FraudAlert } = require('../models');
const { h, protect, allow } = require('../middleware/auth');
const { recommend } = require('../utils/emission');
const chain = require('../utils/chain'), ai = require('../utils/ai');

router.get('/health', h(async (req, res) => res.json({ api: true, blockchain: await chain.health(), contract: chain.ready(), contractAddress: chain.address() || null, chainId: chain.chainId(), ai: await ai.health() })));

router.use(protect);
const balanceOf = async (cid) => (await CarbonCredit.find({ company: cid, status: { $ne: 'retired' } })).reduce((s, c) => s + c.quantity, 0);

// Company dashboard
router.get('/dashboard', allow('company'), h(async (req, res) => {
  const cid = req.user.company._id;
  const recs = await EmissionRecord.find({ company: cid, status: { $ne: 'rejected' } }).sort({ period: 1 });
  const issued = await CarbonCredit.find({ company: cid, emission: { $exists: true } });
  const traded = await Transaction.find({ $or: [{ buyerCompany: cid }, { sellerCompany: cid }] }).sort({ createdAt: -1 }).limit(5);
  const tradedQty = (await Transaction.find({ $or: [{ buyerCompany: cid }, { sellerCompany: cid }] })).reduce((s, t) => s + t.quantity, 0);
  let forecast = null; if (recs.length >= 3) { try { forecast = await ai.forecast(recs.map((r) => r.totalEmission)); } catch {} }
  res.json({ totalEmission: recs.length ? recs[recs.length - 1].totalEmission : 0, prevEmission: recs.length > 1 ? recs[recs.length - 2].totalEmission : null,
    creditsEarned: issued.reduce((s, c) => s + c.quantity, 0), creditsTraded: tradedQty, balance: await balanceOf(cid),
    series: recs.slice(-8).map((r) => ({ period: r.period, emission: r.totalEmission })), forecast,
    recent: traded, openAlerts: await FraudAlert.countDocuments({ company: cid, status: 'open' }) });
}));

router.get('/forecast', allow('company'), h(async (req, res) => {
  const recs = await EmissionRecord.find({ company: req.user.company._id, status: { $ne: 'rejected' } }).sort({ period: 1 });
  if (recs.length < 3) return res.status(400).json({ message: 'At least 3 historical emission records are required for forecasting' });
  try { res.json({ periods: recs.map((r) => r.period), actual: recs.map((r) => r.totalEmission), ...(await ai.forecast(recs.map((r) => r.totalEmission))) }); }
  catch { res.status(503).json({ message: 'AI forecasting service unavailable' }); }
}));
router.get('/recommendation', allow('company'), h(async (req, res) => { const b = await balanceOf(req.user.company._id); res.json({ balance: b, ...recommend(b), method: 'Rule-based (not a machine learning model)' }); }));
module.exports = router;
