const router = require('express').Router();
const { Transaction, FraudAlert } = require('../models');
const { h, protect, allow } = require('../middleware/auth');
const ai = require('../utils/ai');
router.use(protect, allow('company', 'admin'));
const scope = (u) => (u.role === 'company' ? { $or: [{ buyerCompany: u.company._id }, { sellerCompany: u.company._id }] } : {});

router.get('/model-info', h(async (req, res) => { try { res.json(await ai.modelInfo()); } catch { res.status(503).json({ message: 'AI service unavailable' }); } }));

// Retrieve transactions -> AI batch -> store flags -> create alerts (admin reviews; nothing is blocked)
router.post('/run', h(async (req, res) => {
  const { from, to } = req.body; const f = { ...scope(req.user) };
  if (from || to) f.createdAt = { ...(from && { $gte: new Date(from) }), ...(to && { $lte: new Date(new Date(to).getTime() + 864e5) }) };
  const txs = await Transaction.find(f).populate('buyerCompany sellerCompany', 'name').sort({ createdAt: -1 }).limit(2000);
  let results; try { results = txs.length ? await ai.batch(txs.map((t) => ({ quantity: t.quantity, price_per_credit: t.pricePerCredit, total_price: t.totalPrice }))) : []; }
  catch { return res.status(503).json({ message: 'AI fraud service is unavailable. Start ai-service (python app.py).' }); }
  const rows = [];
  for (let i = 0; i < txs.length; i++) {
    const t = txs[i], r = results[i]; t.fraud = { checked: true, isSuspicious: r.is_suspicious, score: r.anomaly_score }; await t.save();
    if (r.is_suspicious) await FraudAlert.updateOne({ transaction: t._id }, { $setOnInsert: { transaction: t._id, company: t.buyerCompany?._id, score: r.anomaly_score, reason: 'Unusual credit quantity or transaction value (Isolation Forest)' } }, { upsert: true });
    rows.push({ id: t._id, txHash: t.txHash, source: t.source, company: t.buyerCompany?.name, quantity: t.quantity, price: t.pricePerCredit, total: t.totalPrice, score: r.anomaly_score, suspicious: r.is_suspicious });
  }
  res.json({ total: rows.length, suspicious: rows.filter((r) => r.suspicious).length, rows });
}));

router.get('/alerts', h(async (req, res) => {
  const f = req.user.role === 'company' ? { company: req.user.company._id } : {};
  res.json(await FraudAlert.find(f).populate({ path: 'transaction', populate: { path: 'buyerCompany', select: 'name' } }).populate('company', 'name').sort({ createdAt: -1 }).limit(200));
}));
router.patch('/alerts/:id', allow('admin'), h(async (req, res) => {
  const { status, note } = req.body; if (!['confirmed', 'dismissed', 'open'].includes(status)) return res.status(400).json({ message: 'Invalid status' });
  res.json(await FraudAlert.findByIdAndUpdate(req.params.id, { status, note, reviewedBy: req.user._id }, { new: true }));
}));
module.exports = router;
