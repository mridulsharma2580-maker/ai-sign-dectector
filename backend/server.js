const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const detectRoutes = require('./routes/detectRoutes');
const historyRoutes = require('./routes/historyRoutes');

const allowedOrigins = ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175'];

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: allowedOrigins, methods: ['GET', 'POST'] },
});

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/detect', detectRoutes);
app.use('/api/history', historyRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'sign-detector-backend', timestamp: new Date() });
});

// Socket.io for live detection
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);

  socket.on('frame', async (frameData) => {
    try {
      const axios = require('axios');
      const response = await axios.post(`${process.env.ML_SERVICE_URL}/predict-live`, {
        frame: frameData,
      });
      socket.emit('prediction', response.data);
    } catch (err) {
      socket.emit('prediction', { error: 'ML service unavailable', label: null });
    }
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Backend running on port ${PORT}`);
});
