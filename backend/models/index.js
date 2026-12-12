const mongoose = require('mongoose');
const { Schema } = mongoose; const ref = (m) => ({ type: Schema.Types.ObjectId, ref: m });
const mk = (n, def, setup) => { const s = new Schema(def, { timestamps: true }); if (setup) setup(s); return mongoose.model(n, s); };
const User = mk('User', {
  name: { type: String, required: true, trim: true }, email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true, select: false }, role: { type: String, enum: ['admin', 'company', 'verifier'], required: true },
  status: { type: String, enum: ['pending', 'active', 'suspended'], default: 'pending' }, contact: String,
  walletAddress: { type: String, lowercase: true, unique: true, sparse: true }, company: ref('Company'),
  resetTokenHash: String, resetExpires: Date, nonce: String });
const Company = mk('Company', { user: ref('User'), name: { type: String, required: true }, registrationNo: String, description: String, contact: String,
  walletAddress: { type: String, lowercase: true }, approved: { type: Boolean, default: false }, onChainRegistered: { type: Boolean, default: false } });
const EmissionRecord = mk('EmissionRecord', { company: { ...ref('Company'), required: true }, period: { type: String, required: true, match: /^\d{4}-(0[1-9]|1[0-2])$/ },
  activities: { electricity: Number, diesel: Number, petrol: Number, naturalGas: Number, manufacturing: Number }, breakdown: Object,
  totalEmission: Number, creditsEarned: Number, creditsRequired: Number, description: String, source: { type: String, default: 'manual' },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' }, issued: { type: Boolean, default: false }, issuing: Boolean },
  (s) => s.index({ company: 1, period: 1 }, { unique: true }));
const CarbonCredit = mk('CarbonCredit', { company: ref('Company'), emission: ref('EmissionRecord'), tokenId: { type: Number, unique: true, sparse: true },
  quantity: Number, project: String, ownerWallet: String, txHash: String, status: { type: String, enum: ['available', 'listed', 'traded', 'retired'], default: 'available' } });
const MarketplaceListing = mk('MarketplaceListing', { credit: ref('CarbonCredit'), tokenId: Number, company: ref('Company'), sellerWallet: String, project: String,
  quantity: Number, priceInr: Number, priceWeiPerUnit: String, status: { type: String, enum: ['open', 'sold', 'cancelled'], default: 'open' }, listTxHash: String });
const Transaction = mk('Transaction', { txHash: { type: String, unique: true, sparse: true }, type: { type: String, default: 'buy' }, listing: ref('MarketplaceListing'),
  buyerCompany: ref('Company'), sellerCompany: ref('Company'), buyerWallet: String, sellerWallet: String, project: String, quantity: Number, pricePerCredit: Number,
  totalPrice: Number, totalEth: String, blockNumber: Number, gasUsed: String, feeEth: String, contractAddress: String, chainTimestamp: Date,
  status: { type: String, default: 'confirmed' }, source: { type: String, default: 'chain' },
  fraud: { checked: Boolean, isSuspicious: Boolean, score: Number } });
const FraudAlert = mk('FraudAlert', { transaction: { ...ref('Transaction'), unique: true }, company: ref('Company'), score: Number, reason: String,
  status: { type: String, enum: ['open', 'confirmed', 'dismissed'], default: 'open' }, reviewedBy: ref('User'), note: String });
const Verification = mk('Verification', { emission: ref('EmissionRecord'), verifier: ref('User'), decision: String, comment: String });
const Notification = mk('Notification', { user: ref('User'), title: String, message: String, read: { type: Boolean, default: false } });
module.exports = { User, Company, EmissionRecord, CarbonCredit, MarketplaceListing, Transaction, FraudAlert, Verification, Notification };
