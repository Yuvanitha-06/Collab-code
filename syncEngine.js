// server/syncEngine.js — CRDT/OT broadcast engine
//
// Architecture:
//   Each "delta" from Monaco Editor uses the Monaco IModelContentChangedEvent
//   shape: { changes: [{ range, text }], versionId }
//
//   On the server we:
//   1. Validate version monotonicity (drop stale/duplicate ops)
//   2. Persist the latest snapshot to MongoDB (debounced)
//   3. Broadcast to all peers EXCEPT the sender via socket.broadcast
//
//   For production CRDT: replace this with Y.js + y-socket.io which provides
//   true conflict-free merging at the data structure level.

const { Room } = require('./schema');

// In-memory version tracking per room (Redis can be used for multi-instance)
const roomVersions = new Map();

// Debounce timers for DB persistence
const saveTimers = new Map();

/**
 * Handle an incoming code-change delta from a client.
 * @param {Socket} socket     - the sender's socket
 * @param {Server} io         - socket.io server instance
 * @param {string} roomKey    - socket room identifier (e.g. "room:abc123")
 * @param {string} roomId     - MongoDB room _id
 * @param {object} delta      - { changes, versionId, fullCode }
 */
function handleSync(socket, io, roomKey, roomId, delta) {
  const { versionId, fullCode, changes } = delta;

  // 1. Version guard — reject out-of-order ops
  const lastVersion = roomVersions.get(roomId) || 0;
  if (versionId <= lastVersion) {
    // Stale delta — ask client to re-sync
    socket.emit('resync-required', { serverVersion: lastVersion });
    return;
  }
  roomVersions.set(roomId, versionId);

  // 2. Broadcast delta to all OTHER clients in the room
  socket.broadcast.to(roomKey).emit('code-update', { changes, versionId });

  // 3. Debounced persistence — save full snapshot every 2 seconds of inactivity
  if (saveTimers.has(roomId)) clearTimeout(saveTimers.get(roomId));
  const timer = setTimeout(() => persistSnapshot(roomId, fullCode, versionId), 2000);
  saveTimers.set(roomId, timer);
}

async function persistSnapshot(roomId, code, versionId) {
  try {
    await Room.findByIdAndUpdate(roomId, {
      code,
      lastVersion: versionId,
      $push: {
        versions: {
          $each: [{ code, versionId, savedAt: new Date() }],
          $slice: -50, // Keep last 50 snapshots
        },
      },
    });
  } catch (err) {
    console.error('[sync] Failed to persist snapshot:', err.message);
  }
}

module.exports = { handleSync };
