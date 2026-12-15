
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'KitBridge backend is running'
  });
});

// Connect to MongoDB before starting the server
const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`KitBridge backend running on port ${PORT}`);
  });
};

startServer();
