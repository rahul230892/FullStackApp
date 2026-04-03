const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());          // Security headers
app.use(cors());
app.use(morgan('combined')); // Request logging
app.use(express.json());

// Health check endpoint — CRITICAL for CI/CD and Docker
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

app.get('/api/message', (req, res) => {
  res.json({ message: 'Hello from the backend!' });
});

// Centralised error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

module.exports = app; // export for testing