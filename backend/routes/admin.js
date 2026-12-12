const router = require('express').Router();
const { User, Company, EmissionRecord, CarbonCredit, Transaction, FraudAlert } = require('../models');
const { h, protect, allow } = require('../middleware/auth');
const chain = require('../utils/chain');
router.use(protect, allow('admin'));
router.get('/stats', h(async (req, res) => {
  const [users, pendingUsers, companies, verifiers, emissions, credits, txs, alerts] = await Promise.all([User.countDocuments(), User.countDocuments({ status: 'pending' }), Company.countDocuments({ approved: true }),
    User.countDocuments({ role: 'verifier' }), EmissionRecord.countDocuments(), CarbonCredit.countDocuments(), Transaction.countDocuments(), FraudAlert.countDocuments({ status: 'open' })]);
  res.json({ users, pendingUsers, companies, verifiers, emissions, credits, transactions: txs, openAlerts: alerts });
}));
router.get('/users', h(async (req, res) => res.json(await User.find().populate('company', 'name').sort({ createdAt: -1 }))));
router.patch('/users/:id/status', h(async (req, res) => {
  const { status } = req.body; if (!['active', 'suspended', 'pending'].includes(status)) return res.status(400).json({ message: 'Invalid status' });
  const u = await User.findById(req.params.id).populate('company'); if (!u) return res.status(404).json({ message: 'Not found' });
  if (u.role === 'admin') return res.status(400).json({ message: 'Cannot change an administrator' });
  u.status = status; await u.save(); let warning;
  if (u.company) { u.company.approved = status === 'active'; await u.company.save();
    if (status === 'active' && u.company.walletAddress && chain.ready()) { try { await chain.ensureRegistered(u.company.walletAddress); u.company.onChainRegistered = true; await u.company.save(); } catch (e) { warning = 'Approved, but on-chain registration failed: ' + (e.shortMessage || e.message); } } }
  res.json({ user: u, warning });
}));
module.exports = router;
