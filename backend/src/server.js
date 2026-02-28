import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

import { config } from './config.js';
import batteriesRouter from './routes/batteries.js';
import analyticsRouter from './routes/analytics.js';
import { initMqtt, attachSocket } from './mqttClient.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);

const io = new SocketIOServer(server, {
  cors: {
    origin: '*'
  }
});

attachSocket(io);

io.on('connection', socket => {
  console.log('Client connected', socket.id);

  socket.on('subscribeBattery', batteryId => {
    socket.join(`battery_${batteryId}`);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected', socket.id);
  });
});

app.use(cors());
app.use(express.json());

app.use('/api/batteries', batteriesRouter);
app.use('/api/telemetry', analyticsRouter);
app.use('/api/analytics', analyticsRouter);

app.use(express.static(path.join(__dirname, 'public')));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

initMqtt();

server.listen(config.httpPort, () => {
  console.log(`Server listening on port ${config.httpPort}`);
});

