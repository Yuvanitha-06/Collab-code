// server/index.js — Main entry point
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const redis = require('redis');
const cors = require('cors');
const jwt = require('jsonwebtoken');

const { handleSync } = require('./syncEngine');
const { Room, User } = require('./schema');
const authMiddleware = require('./auth');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL || 'http://localhost:3000', methods: ['GET', 'POST'] },
  transports: ['websocket'],
});

// Redis client for session caching
const redisClient = redis.createClient({ url: process.env.REDIS_URL || 'redis://localhost:6379' });
redisClient.connect().then(() => console.log('[redis] Session cache ready'));

// MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/collab-db')
  .then(() => console.log('[mongo] Connected to collab-db'));

app.use(cors());
app.use(express.json());

// REST: Create room
app.post('/api/rooms', authMiddleware, async (req, res) => {
  const room = await Room.create({
    name: req.body.name,
    owner: req.user.id,
    language: req.body.language || 'javascript',
  });
  res.json({ roomId: room._id, inviteCode: room.inviteCode });
});

// REST: Join room
app.post('/api/rooms/:id/join', authMiddleware, async (req, res) => {
  const room = await Room.findById(req.params.id);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  const role = room.owner.toString() === req.user.id ? 'owner' : 'viewer';
  const token = jwt.sign({ roomId: room._id, userId: req.user.id, role }, process.env.JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, role, code: room.code });
});

// Socket.io — Real-time sync
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  try {
    socket.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    next(new Error('Unauthorized'));
  }
});

io.on('connection', async (socket) => {
  const { roomId, userId, role } = socket.user;
  const roomKey = `room:${roomId}`;

  socket.join(roomKey);
  await redisClient.hSet(`peers:${roomId}`, userId, JSON.stringify({ socketId: socket.id, role, joinedAt: Date.now() }));

  // Announce new peer to room
  socket.to(roomKey).emit('peer-joined', { userId, role });

  // Broadcast list of active peers to new joiner
  const peers = await redisClient.hGetAll(`peers:${roomId}`);
  socket.emit('peers-list', Object.entries(peers).map(([id, v]) => ({ userId: id, ...JSON.parse(v) })));

  // ── Core sync event ──
  socket.on('code-change', (delta) => {
    if (role !== 'owner') return; // Viewers cannot edit
    handleSync(socket, io, roomKey, roomId, delta);
  });

  // Cursor position broadcast
  socket.on('cursor-move', (position) => {
    socket.to(roomKey).emit('peer-cursor', { userId, position });
  });

  // Chat
  socket.on('chat-message', (text) => {
    io.to(roomKey).emit('chat-message', { userId, text, ts: Date.now() });
  });

  // Disconnect
  socket.on('disconnect', async () => {
    await redisClient.hDel(`peers:${roomId}`, userId);
    socket.to(roomKey).emit('peer-left', { userId });
  });
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`[socket.io] Server listening on port ${PORT}`));
