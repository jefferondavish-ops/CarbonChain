const router = require('express').Router();
const { Transaction } = require('../models');
const { h, protect } = require('../middleware/auth');
router.use(protect);
const scope = (u) => (u.role === 'company' ? { $or: [{ buyerCompany: u.company._id }, { sellerCompany: u.company._id }] } : {});
router.get('/', h(async (req, res) => {
  const { status, q, page = 1, limit = 10 } = req.query; const f = { ...scope(req.user) };
  if (status) f.status = status; if (q) f.$and = [{ $or: [{ txHash: new RegExp(q, 'i') }, { buyerWallet: new RegExp(q, 'i') }, { sellerWallet: new RegExp(q, 'i') }, { project: new RegExp(q, 'i') }] }];
  const total = await Transaction.countDocuments(f);
  const items = await Transaction.find(f).populate('buyerCompany sellerCompany', 'name').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(+limit);
  res.json({ items, total, page: +page, pages: Math.ceil(total / limit) });
}));
router.get('/:id', h(async (req, res) => {
  const t = await Transaction.findOne({ _id: req.params.id, ...scope(req.user) }).populate('buyerCompany sellerCompany', 'name');
  t ? res.json(t) : res.status(404).json({ message: 'Not found' });
}));
module.exports = router;
