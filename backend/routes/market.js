const router = require('express').Router();
const { ethers } = require('ethers');
const { CarbonCredit, MarketplaceListing, Transaction, FraudAlert, Company } = require('../models');
const { h, protect, allow } = require('../middleware/auth');
const chain = require('../utils/chain'), ai = require('../utils/ai');
router.use(protect);

router.get('/listings', h(async (req, res) => {
  const { q, minPrice, maxPrice } = req.query; const f = { status: 'open' };
  if (minPrice || maxPrice) f.priceInr = { ...(minPrice && { $gte: +minPrice }), ...(maxPrice && { $lte: +maxPrice }) };
  let l = await MarketplaceListing.find(f).populate('company', 'name').sort({ createdAt: -1 });
  if (q) l = l.filter((x) => (x.company?.name + ' ' + x.project).toLowerCase().includes(String(q).toLowerCase()));
  res.json(l);
}));
router.get('/listings/mine', allow('company'), h(async (req, res) => res.json(await MarketplaceListing.find({ company: req.user.company._id }).sort({ createdAt: -1 }))));

// Sync a listing AFTER the owner called listForSale() from MetaMask; chain state is verified first
router.post('/listings', allow('company'), h(async (req, res) => {
  const { tokenId, priceInr } = req.body; if (!(priceInr > 0)) return res.status(400).json({ message: 'Price must be positive' });
  const cr = await CarbonCredit.findOne({ tokenId, company: req.user.company._id }); if (!cr) return res.status(404).json({ message: 'Credit not found' });
  const c = await chain.readContract().credits(tokenId);
  if (!c.listed || c.owner.toLowerCase() !== (req.user.company.walletAddress || '').toLowerCase()) return res.status(409).json({ message: 'Credit is not listed on-chain by your wallet' });
  const data = { credit: cr._id, tokenId, company: cr.company, sellerWallet: c.owner.toLowerCase(), project: cr.project, quantity: Number(c.quantity) / 100, priceInr, priceWeiPerUnit: c.pricePerUnit.toString(), status: 'open', listTxHash: req.body.txHash };
  const l = await MarketplaceListing.findOneAndUpdate({ tokenId, status: 'open' }, data, { upsert: true, new: true, setDefaultsOnInsert: true });
  cr.status = 'listed'; await cr.save(); res.status(201).json(l);
}));

// Advisory fraud screening BEFORE the buyer signs. Never blocks the purchase.
router.post('/precheck', allow('company'), h(async (req, res) => {
  const l = await MarketplaceListing.findById(req.body.listingId); const q = Number(req.body.quantity);
  if (!l || l.status !== 'open') return res.status(404).json({ message: 'Listing not available' });
  if (!(q > 0) || q > l.quantity) return res.status(400).json({ message: 'Invalid quantity' });
  res.json({ total: q * l.priceInr, fraud: await ai.detect(q, l.priceInr) });
}));

router.post('/confirm', allow('company'), h(async (req, res) => {
  const { txHash, listingId } = req.body; if (!/^0x[0-9a-fA-F]{64}$/.test(txHash || '')) return res.status(400).json({ message: 'Invalid transaction hash' });
  const dup = await Transaction.findOne({ txHash }); if (dup) return res.json(dup);
  const rc = await chain.provider().getTransactionReceipt(txHash);
  if (!rc) return res.status(409).json({ message: 'Transaction not mined yet' });
  if (rc.status !== 1) return res.status(400).json({ message: 'Transaction failed on-chain' });
  const ev = chain.events(rc).find((e) => e.name === 'CreditPurchased'); if (!ev) return res.status(400).json({ message: 'Not a CarbonCredit purchase' });
  const buyer = ev.args.buyer.toLowerCase(), seller = ev.args.seller.toLowerCase();
  if (buyer !== (req.user.company.walletAddress || '').toLowerCase()) return res.status(403).json({ message: 'Transaction was not made by your wallet' });
  const tokenId = Number(ev.args.id), newId = Number(ev.args.newId), qty = Number(ev.args.quantity) / 100;
  const sellerCredit = await CarbonCredit.findOne({ tokenId }); const listing = await MarketplaceListing.findById(listingId);
  if (!sellerCredit) return res.status(404).json({ message: 'Credit unknown to the application database' });
  const onchain = await chain.readContract().credits(tokenId); const tx = await chain.provider().getTransaction(txHash); const blk = await chain.provider().getBlock(rc.blockNumber);
  const ppc = listing ? listing.priceInr : 0; const fraud = await ai.detect(qty, ppc);
  // update DB only now that the chain receipt is verified
  if (newId === tokenId) { sellerCredit.company = req.user.company._id; sellerCredit.ownerWallet = buyer; sellerCredit.status = 'traded'; }
  else { sellerCredit.quantity = Number(onchain.quantity) / 100; await CarbonCredit.create({ company: req.user.company._id, tokenId: newId, quantity: qty, project: sellerCredit.project, ownerWallet: buyer, txHash, status: 'available' }); }
  await sellerCredit.save();
  if (listing) { listing.quantity = Number(onchain.quantity) / 100; if (newId === tokenId || !onchain.listed) listing.status = 'sold'; await listing.save(); }
  const t = await Transaction.create({ txHash, listing: listing?._id, buyerCompany: req.user.company._id, sellerCompany: listing?.company || sellerCredit.company, buyerWallet: buyer, sellerWallet: seller,
    project: sellerCredit.project, quantity: qty, pricePerCredit: ppc, totalPrice: qty * ppc, totalEth: ethers.formatEther(ev.args.value), blockNumber: rc.blockNumber, gasUsed: rc.gasUsed.toString(),
    feeEth: ethers.formatEther(rc.gasUsed * rc.gasPrice), contractAddress: chain.address(), chainTimestamp: new Date(blk.timestamp * 1000), fraud: { checked: fraud.available, isSuspicious: !!fraud.is_suspicious, score: fraud.anomaly_score } });
  if (fraud.is_suspicious) await FraudAlert.create({ transaction: t._id, company: req.user.company._id, score: fraud.anomaly_score, reason: 'Unusual credit quantity or transaction value (Isolation Forest)' });
  res.status(201).json(t);
}));
module.exports = router;
