// Seeds users + SYNTHETIC demo data. Seeded transactions have NO txHash (source "demo-csv"), they are not blockchain transactions.
require('dotenv').config();
const fs = require('fs'), path = require('path'), csv = require('csv-parser'), bcrypt = require('bcryptjs'), mongoose = require('mongoose');
const M = require('./models'); const { calculate, FACTORS } = require('./utils/emission');
const D = path.join(__dirname, '..', 'ai-service', 'datasets');
const read = (f) => new Promise((ok) => { const r = []; fs.createReadStream(path.join(D, f)).pipe(csv()).on('data', (d) => r.push(d)).on('end', () => ok(r)); });
(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  if (process.argv.includes('--reset')) await Promise.all(Object.values(M).map((m) => m.deleteMany({})));
  const hp = (p) => bcrypt.hash(p, 10);
  await M.User.updateOne({ email: 'admin@carbonchain.com' }, { $setOnInsert: { name: 'Administrator', email: 'admin@carbonchain.com', password: await hp('Admin@123'), role: 'admin', status: 'active' } }, { upsert: true });
  await M.User.updateOne({ email: 'verifier@carbonchain.com' }, { $setOnInsert: { name: 'Carbon Verifier', email: 'verifier@carbonchain.com', password: await hp('Verifier@123'), role: 'verifier', status: 'active' } }, { upsert: true });
  const comps = await read('sample_companies.csv'), cmap = {};
  for (const c of comps) {
    let u = await M.User.findOne({ email: c.email });
    if (!u) { u = await M.User.create({ name: c.name, email: c.email, password: await hp('Company@123'), role: 'company', status: 'active', contact: c.contact });
      const co = await M.Company.create({ user: u._id, name: c.name, contact: c.contact, approved: true, description: 'Synthetic demo company' }); u.company = co._id; await u.save(); }
    cmap[c.company_id] = u.company;
  }
  if (!(await M.EmissionRecord.countDocuments())) {
    const share = { electricity: 0.36, diesel: 0.24, petrol: 0.1, naturalGas: 0.13, manufacturing: 0.17 }; const docs = [];
    for (const r of await read('sample_emission_history.csv')) { if (!cmap[r.company_id]) continue;
      const a = {}; for (const k in share) a[k] = +(share[k] * r.emissions_kg / FACTORS[k]).toFixed(2);
      docs.push({ company: cmap[r.company_id], period: r.period, activities: a, ...calculate(a), source: 'seed-demo', status: 'approved', description: 'Synthetic demo history' }); }
    await M.EmissionRecord.insertMany(docs);
  }
  if (!(await M.Transaction.countDocuments())) {
    const rows = await read('sample_transactions.csv'), ids = Object.values(cmap);
    await M.Transaction.insertMany(rows.map((r, i) => ({ type: 'buy', source: 'demo-csv', project: 'Synthetic demo trade', buyerCompany: ids[i % 5], sellerCompany: ids[(i + 1) % 5],
      quantity: +r.quantity, pricePerCredit: +r.price_per_credit, totalPrice: +r.total_price, status: 'confirmed', createdAt: new Date(Date.now() - (rows.length - i) * 3600e3) })));
  }
  console.log('Seed complete.\n admin@carbonchain.com / Admin@123\n verifier@carbonchain.com / Verifier@123\n company1@carbonchain.test (GreenTech) / Company@123');
  process.exit(0);
})();
