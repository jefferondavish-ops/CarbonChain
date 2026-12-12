require('dotenv').config();
const express = require('express'), mongoose = require('mongoose'), helmet = require('helmet'), morgan = require('morgan'), cors = require('cors'), rate = require('express-rate-limit');
if (!process.env.JWT_SECRET || !process.env.MONGO_URI) { console.error('Set JWT_SECRET and MONGO_URI in backend/.env (copy .env.example)'); process.exit(1); }
const app = express();
app.use(helmet()); app.use(cors({ origin: (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',') })); app.use(morgan('dev')); app.use(express.json({ limit: '1mb' }));
app.use('/api/auth', rate({ windowMs: 15 * 60e3, max: 100 }));
app.use('/api', rate({ windowMs: 15 * 60e3, max: 2000 }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/emissions', require('./routes/emissions'));
app.use('/api/credits', require('./routes/credits'));
app.use('/api/market', require('./routes/market'));
app.use('/api/transactions', require('./routes/transactions'));
app.use('/api/fraud', require('./routes/fraud'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api', require('./routes/misc'));
app.use((e, req, res, next) => { console.error(e); res.status(e.status || 500).json({ message: e.code === 11000 ? 'Duplicate record' : e.message || 'Server error' }); });
mongoose.connect(process.env.MONGO_URI).then(() => app.listen(process.env.PORT || 5000, () => console.log('API on :' + (process.env.PORT || 5000)))).catch((e) => { console.error('MongoDB connection failed:', e.message); process.exit(1); });
