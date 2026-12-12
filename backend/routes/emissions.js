const router = require('express').Router();
const multer = require('multer'), csv = require('csv-parser'), { Readable } = require('stream');
const { EmissionRecord, Verification, Notification, User } = require('../models');
const { h, protect, allow } = require('../middleware/auth');
const { calculate } = require('../utils/emission');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 1024 * 1024 }, fileFilter: (q, f, cb) => cb(/\.csv$/i.test(f.originalname) ? null : new Error('Only .csv files allowed'), /\.csv$/i.test(f.originalname)) });
const KEYS = ['electricity', 'diesel', 'petrol', 'naturalGas', 'manufacturing'];
router.use(protect);

function parseActivities(src) {
  const a = {};
  for (const k of KEYS) { const v = src[k]; if (v === undefined || v === '' || v === null) throw new Error(`Missing value: ${k}`); const n = Number(v); if (!Number.isFinite(n) || n < 0) throw new Error(`Invalid ${k}: must be a number >= 0`); a[k] = n; }
  return a;
}
const approvedCompany = (req, res) => { if (!req.user.company || !req.user.company.approved) { res.status(403).json({ message: 'Company is not approved yet' }); return null; } return req.user.company; };
const build = (company, period, a, description, source) => ({ company: company._id, period, activities: a, description, source, ...calculate(a) });

router.post('/calculate', allow('company'), h(async (req, res) => { try { res.json(calculate(parseActivities(req.body))); } catch (e) { res.status(400).json({ message: e.message }); } }));

router.post('/', allow('company'), h(async (req, res) => {
  const c = approvedCompany(req, res); if (!c) return;
  const { period, description } = req.body; if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period || '')) return res.status(400).json({ message: 'Reporting period must be YYYY-MM' });
  let a; try { a = parseActivities(req.body); } catch (e) { return res.status(400).json({ message: e.message }); }
  if (await EmissionRecord.findOne({ company: c._id, period })) return res.status(409).json({ message: 'A record for this period already exists' });
  const rec = await EmissionRecord.create(build(c, period, a, description, 'manual')); res.status(201).json(rec);
}));

// CSV columns: period,electricity,diesel,petrol,naturalGas,manufacturing,description
router.post('/upload', allow('company'), upload.single('file'), h(async (req, res) => {
  const c = approvedCompany(req, res); if (!c) return; if (!req.file) return res.status(400).json({ message: 'CSV file required' });
  const rows = await new Promise((ok, no) => { const r = []; Readable.from(req.file.buffer).pipe(csv({ mapHeaders: ({ header }) => header.trim() })).on('data', (d) => r.push(d)).on('end', () => ok(r)).on('error', no); });
  if (!rows.length) return res.status(400).json({ message: 'CSV is empty' });
  const need = ['period', ...KEYS]; const miss = need.filter((k) => !(k in rows[0])); if (miss.length) return res.status(400).json({ message: 'Missing required columns: ' + miss.join(', ') });
  const errors = [], docs = [], seen = new Set();
  rows.forEach((r, i) => {
    try {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(r.period || '')) throw new Error('period must be YYYY-MM');
      if (seen.has(r.period)) throw new Error('duplicate period in file'); seen.add(r.period);
      docs.push(build(c, r.period, parseActivities(r), r.description, 'csv'));
    } catch (e) { errors.push({ row: i + 2, error: e.message }); }
  });
  const existing = new Set((await EmissionRecord.find({ company: c._id, period: { $in: docs.map((d) => d.period) } })).map((x) => x.period));
  const fresh = docs.filter((d) => { if (existing.has(d.period)) { errors.push({ period: d.period, error: 'already exists in database' }); return false; } return true; });
  if (fresh.length) await EmissionRecord.insertMany(fresh);
  res.json({ imported: fresh.length, rejected: errors.length, errors });
}));

router.get('/mine', allow('company'), h(async (req, res) => res.json(await EmissionRecord.find({ company: req.user.company?._id }).sort({ period: -1 }))));

router.get('/pending', allow('verifier', 'admin'), h(async (req, res) => res.json(await EmissionRecord.find({ status: 'pending' }).populate('company', 'name registrationNo description walletAddress').sort({ createdAt: 1 }))));
router.get('/verified', allow('verifier', 'admin'), h(async (req, res) => res.json(await EmissionRecord.find({ status: { $ne: 'pending' } }).populate('company', 'name').sort({ updatedAt: -1 }).limit(200))));
router.post('/:id/verify', allow('verifier'), h(async (req, res) => {
  const { decision, comment } = req.body; if (!['approved', 'rejected'].includes(decision)) return res.status(400).json({ message: 'decision must be approved or rejected' });
  if (decision === 'rejected' && !comment) return res.status(400).json({ message: 'A comment is required when rejecting' });
  const rec = await EmissionRecord.findOneAndUpdate({ _id: req.params.id, status: 'pending' }, { status: decision }, { new: true }).populate('company');
  if (!rec) return res.status(409).json({ message: 'Record not found or already verified' });
  await Verification.create({ emission: rec._id, verifier: req.user._id, decision, comment });
  const cu = await User.findOne({ company: rec.company._id });
  if (cu) await Notification.create({ user: cu._id, title: `Emission ${rec.period} ${decision}`, message: comment || '' });
  res.json(rec); // approval does NOT issue credits automatically
}));
module.exports = router;
