const router = require('express').Router();
const { EmissionRecord, CarbonCredit } = require('../models');
const { h, protect, allow } = require('../middleware/auth');
const chain = require('../utils/chain');
router.use(protect, allow('company'));
const units = (q) => Math.round(q * 100);

router.get('/eligible', h(async (req, res) => res.json(await EmissionRecord.find({ company: req.user.company._id, status: 'approved', issued: false, creditsEarned: { $gt: 0 } }))));
router.get('/mine', h(async (req, res) => res.json(await CarbonCredit.find({ company: req.user.company._id }).sort({ createdAt: -1 }))));

// Issuance is a separate, explicit step after verifier approval
router.post('/issue', h(async (req, res) => {
  const c = req.user.company; if (!c || !c.approved) return res.status(403).json({ message: 'Company not approved' });
  if (!c.walletAddress) return res.status(400).json({ message: 'Link a wallet address in Profile before issuing credits' });
  if (!chain.ready()) return res.status(503).json({ message: 'Smart contract is not deployed/configured (see README: deploy to Ganache)' });
  const rec = await EmissionRecord.findOneAndUpdate({ _id: req.body.emissionId, company: c._id, status: 'approved', issued: false, issuing: { $ne: true }, creditsEarned: { $gt: 0 } }, { issuing: true });
  if (!rec) return res.status(400).json({ message: 'Record is not approved, has no positive credits, or was already issued' });
  try {
    const { tokenId, txHash } = await chain.issue(c.walletAddress, units(rec.creditsEarned), `Emission reduction ${rec.period}`);
    const credit = await CarbonCredit.create({ company: c._id, emission: rec._id, tokenId, quantity: rec.creditsEarned, project: `Emission reduction ${rec.period}`, ownerWallet: c.walletAddress, txHash });
    await EmissionRecord.updateOne({ _id: rec._id }, { issued: true, issuing: false }); c.onChainRegistered = true; await c.save();
    res.status(201).json(credit);
  } catch (e) { await EmissionRecord.updateOne({ _id: rec._id }, { issuing: false }); res.status(502).json({ message: 'Blockchain issuance failed: ' + (e.shortMessage || e.message) }); }
}));

// After the owner retires on-chain via MetaMask, verify chain state before updating DB
router.post('/:tokenId/retire', h(async (req, res) => {
  const cr = await CarbonCredit.findOne({ tokenId: req.params.tokenId, company: req.user.company._id }); if (!cr) return res.status(404).json({ message: 'Credit not found' });
  const c = await chain.readContract().credits(cr.tokenId);
  if (!c.retired) return res.status(409).json({ message: 'Credit is not retired on-chain yet' });
  cr.status = 'retired'; await cr.save(); res.json(cr);
}));
module.exports = router;
