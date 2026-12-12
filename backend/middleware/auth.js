const jwt = require('jsonwebtoken');
const { User } = require('../models');
const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const protect = h(async (req, res, next) => {
  const t = (req.headers.authorization || '').replace('Bearer ', '');
  if (!t) return res.status(401).json({ message: 'Authentication required' });
  let id; try { id = jwt.verify(t, process.env.JWT_SECRET).id; } catch { return res.status(401).json({ message: 'Invalid or expired token' }); }
  const u = await User.findById(id).populate('company');
  if (!u) return res.status(401).json({ message: 'User not found' });
  if (u.status === 'suspended') return res.status(403).json({ message: 'Account suspended' });
  if (u.status === 'pending') return res.status(403).json({ message: 'Account awaiting administrator approval' });
  req.user = u; next();
});
const allow = (...roles) => (req, res, next) => roles.includes(req.user.role) ? next() : res.status(403).json({ message: 'Insufficient permissions' });
const sign = (id, remember) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: remember ? '30d' : '8h' });
module.exports = { h, protect, allow, sign };
