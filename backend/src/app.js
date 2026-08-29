const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config({ path: '../.env' });

const app = express();
const PORT = process.env.PORT || 3000;

// --- Core Middleware ---
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// --- Root Route ---
app.get('/', (req, res) => {
  res.json({
    name: 'RiskShield AI',
    version: '1.0.0',
    status: 'running',
  });
});

// --- Health Check ---
// Note: Full health/ready endpoints with DB and ML checks will be added in Phase 3.
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// --- Start Server ---
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`RiskShield AI Backend running on port ${PORT}`);
  });
}

module.exports = app;
