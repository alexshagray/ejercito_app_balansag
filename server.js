import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';

const app = express();
app.use(cors());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

io.on('connection', (socket) => {
  console.log(`[Socket] Client connected: ${socket.id}`);

  // Listen for incident updates from mobile devices or staff dashboards
  socket.on('incidentUpdate', (incident) => {
    console.log('[Socket] Incident update received:', incident);
    // Broadcast the update to all other connected clients
    socket.broadcast.emit('incidentUpdate', incident);
  });

  socket.on('disconnect', () => {
    console.log(`[Socket] Client disconnected: ${socket.id}`);
  });
});

const PORT = 3000;
httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`Socket.IO telemetry server running on http://0.0.0.0:${PORT}`);
});
