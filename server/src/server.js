require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const authRoutes = require('./routes/authRoutes');

const app = express();

app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

app.get('/', (req, res) => {
  res.status(200).json({
    service: 'RenewGuardPolicy API',
    version: '1.0.0',
    health: '/health',
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({
    service: 'RenewGuardPolicy API',
    status: 'ok',
    dbConnected: mongoose.connection.readyState === 1,
  });
});

app.use('/api/auth', authRoutes);
const agencyRoutes = require('./routes/agencyRoutes');
// ...
app.use('/api/agency', agencyRoutes);
const leadRoutes = require('./routes/leadRoutes');
const policyRoutes = require('./routes/policyRoutes');

app.use('/api/leads', leadRoutes);
app.use('/api/policies', policyRoutes);
const commissionRoutes = require('./routes/commissionRoutes');
const coiRoutes = require('./routes/coiRoutes');

app.use('/api/commissions', commissionRoutes);
app.use('/api/cois', coiRoutes);

// 404 fallback
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Central error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Internal server error',
  });
});

const PORT = process.env.PORT || 5000;

async function start() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');
  app.listen(PORT, () => {
    console.log(`RenewGuardPolicy server running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});