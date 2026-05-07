// server/roomManager.js — Room lifecycle helpers
const { Room } = require('./schema');

async function getRoomState(roomId) {
  return Room.findById(roomId).populate('owner', 'username avatar').lean();
}

async function addCollaborator(roomId, userId, role = 'viewer') {
  return Room.findByIdAndUpdate(roomId,
    { $addToSet: { collaborators: { user: userId, role } } },
    { new: true }
  );
}

async function getVersionHistory(roomId, limit = 10) {
  const room = await Room.findById(roomId).select('versions').lean();
  return room?.versions.slice(-limit).reverse() || [];
}

async function restoreVersion(roomId, versionId) {
  const room = await Room.findById(roomId).lean();
  const version = room?.versions.find(v => v.versionId === versionId);
  if (!version) throw new Error('Version not found');
  await Room.findByIdAndUpdate(roomId, { code: version.code, lastVersion: versionId });
  return version.code;
}

module.exports = { getRoomState, addCollaborator, getVersionHistory, restoreVersion };
