require('dotenv').config();

if (!process.env.JWT_SECRET) {
  console.error('FATAL: JWT_SECRET environment variable is required');
  process.exit(1);
}

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || false }));
app.use(express.json({ limit: '100kb' }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later' },
});

app.use('/api/auth', authLimiter, require('./routes/auth'));
app.use('/api/metrics',   require('./routes/metrics'));
app.use('/api/finance',   require('./routes/finance'));
app.use('/api/projects',  require('./routes/projects'));
app.use('/api/habits',    require('./routes/habits'));
app.use('/api/personal',  require('./routes/personal'));
app.use('/api/tracker',   require('./routes/tracker'));
app.use('/api/nutrition', require('./routes/nutrition'));
app.use('/api/gas',       require('./routes/gas'));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
