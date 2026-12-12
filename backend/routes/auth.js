const router = require('express').Router();
const bcrypt = require('bcryptjs'), crypto = require('crypto'), { ethers } = require('ethers');
const { User, Company } = require('../models');
const { h, protect, sign } = require('../middleware/auth');
const bad = (res, m, c = 400) => res.status(c).json({ message: m });
const pub = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role, status: u.status, contact: u.contact, walletAddress: u.walletAddress,
  company: u.company && u.company._id ? { id: u.company._id, name: u.company.name, walletAddress: u.company.walletAddress, approved: u.company.approved } : null });

router.post('/register', h(async (req, res) => {
  const { name, email, password, role, contact, registrationNo, description, walletAddress } = req.body;
  if (!name || !/^\S+@\S+\.\S+$/.test(email || '')) return bad(res, 'Valid name and email are required');
  if (!password || password.length < 8) return bad(res, 'Password must be at least 8 characters');
  if (!['company', 'verifier'].includes(role)) return bad(res, 'Role must be company or verifier');
  if (walletAddress && !ethers.isAddress(walletAddress)) return bad(res, 'Invalid wallet address');
  if (await User.findOne({ email: email.toLowerCase() })) return bad(res, 'Email already registered', 409);
  if (walletAddress && await User.findOne({ walletAddress: walletAddress.toLowerCase() })) return bad(res, 'Wallet already linked to another account', 409);
  const u = await User.create({ name, email, password: await bcrypt.hash(password, 10), role, contact, status: 'pending', walletAddress: walletAddress ? walletAddress.toLowerCase() : undefined });
  if (role === 'company') { const c = await Company.create({ user: u._id, name, registrationNo, description, contact, walletAddress: u.walletAddress }); u.company = c._id; await u.save(); }
  res.status(201).json({ message: 'Registered. Your account is pending administrator approval.' });
}));

router.post('/login', h(async (req, res) => {
  const { email, password, remember } = req.body;
  const u = await User.findOne({ email: (email || '').toLowerCase() }).select('+password').populate('company');
  if (!u || !(await bcrypt.compare(password || '', u.password))) return bad(res, 'Invalid email or password', 401);
  if (u.status === 'suspended') return bad(res, 'Account suspended', 403);
  if (u.status === 'pending') return bad(res, 'Account awaiting administrator approval', 403);
  res.json({ token: sign(u._id, remember), user: pub(u) });
}));

router.post('/wallet-nonce', h(async (req, res) => {
  const a = (req.body.address || '').toLowerCase(); if (!ethers.isAddress(a)) return bad(res, 'Invalid address');
  const u = await User.findOne({ walletAddress: a }); if (!u) return bad(res, 'No account is linked to this wallet. Register or add the wallet in Profile.', 404);
  u.nonce = crypto.randomBytes(16).toString('hex'); await u.save();
  res.json({ message: `CarbonChain login\nNonce: ${u.nonce}` });
}));
router.post('/wallet-login', h(async (req, res) => {
  const a = (req.body.address || '').toLowerCase();
  const u = await User.findOne({ walletAddress: a }).populate('company'); if (!u || !u.nonce) return bad(res, 'Request a nonce first', 400);
  let rec; try { rec = ethers.verifyMessage(`CarbonChain login\nNonce: ${u.nonce}`, req.body.signature).toLowerCase(); } catch { return bad(res, 'Bad signature', 401); }
  u.nonce = undefined; await u.save();
  if (rec !== a) return bad(res, 'Signature does not match wallet', 401);
  if (u.status !== 'active') return bad(res, 'Account not active', 403);
  res.json({ token: sign(u._id, false), user: pub(u) });
}));

router.get('/me', protect, (req, res) => res.json({ user: pub(req.user) }));
router.put('/profile', protect, h(async (req, res) => {
  const { name, contact, walletAddress, description } = req.body;
  if (name) req.user.name = name; if (contact !== undefined) req.user.contact = contact;
  if (walletAddress) {
    if (!ethers.isAddress(walletAddress)) return bad(res, 'Invalid wallet address');
    const w = walletAddress.toLowerCase(); const o = await User.findOne({ walletAddress: w, _id: { $ne: req.user._id } });
    if (o) return bad(res, 'Wallet already linked to another account', 409);
    req.user.walletAddress = w; if (req.user.company) req.user.company.walletAddress = w;
  }
  if (req.user.company) { if (description !== undefined) req.user.company.description = description; await req.user.company.save(); }
  await req.user.save(); res.json({ user: pub(req.user) });
}));

// No email server in this prototype: in non-production the reset token is returned so the flow can be demonstrated.
router.post('/forgot-password', h(async (req, res) => {
  const u = await User.findOne({ email: (req.body.email || '').toLowerCase() }); const out = { message: 'If the account exists, a reset link has been generated.' };
  if (u) { const t = crypto.randomBytes(24).toString('hex'); u.resetTokenHash = crypto.createHash('sha256').update(t).digest('hex'); u.resetExpires = Date.now() + 3600e3; await u.save();
    if (process.env.NODE_ENV !== 'production') out.devResetToken = t; }
  res.json(out);
}));
router.post('/reset-password', h(async (req, res) => {
  const { token, password } = req.body; if (!password || password.length < 8) return bad(res, 'Password must be at least 8 characters');
  const hash = crypto.createHash('sha256').update(token || '').digest('hex');
  const u = await User.findOne({ resetTokenHash: hash, resetExpires: { $gt: Date.now() } }); if (!u) return bad(res, 'Invalid or expired token');
  u.password = await bcrypt.hash(password, 10); u.resetTokenHash = undefined; u.resetExpires = undefined; await u.save(); res.json({ message: 'Password updated' });
}));
module.exports = router;
