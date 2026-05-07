// server/schema.js — Mongoose schemas
const mongoose = require('mongoose');
const { nanoid } = require('nanoid');

// ── User ──────────────────────────────────────────────────────────────────────
const UserSchema = new mongoose.Schema({
  username:     { type: String, required: true, unique: true, trim: true },
  email:        { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
  avatar:       { type: String, default: null },
  createdAt:    { type: Date, default: Date.now },
}, { versionKey: false });

// ── Code Snippet Version ──────────────────────────────────────────────────────
const VersionSchema = new mongoose.Schema({
  code:      { type: String, required: true },
  versionId: { type: Number, required: true },
  savedAt:   { type: Date, default: Date.now },
  savedBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { _id: false });

// ── Room ──────────────────────────────────────────────────────────────────────
const RoomSchema = new mongoose.Schema({
  name:        { type: String, required: true, trim: true },
  inviteCode:  { type: String, default: () => nanoid(8), unique: true },
  owner:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  language:    { type: String, default: 'javascript',
                  enum: ['javascript','typescript','python','cpp','java','rust','go'] },
  code:        { type: String, default: '// Start coding...' },
  lastVersion: { type: Number, default: 0 },

  // Collaborators: { userId, role, addedAt }
  collaborators: [{
    user:    { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    role:    { type: String, enum: ['owner', 'editor', 'viewer'], default: 'viewer' },
    addedAt: { type: Date, default: Date.now },
  }],

  // Last 50 versioned snapshots
  versions: { type: [VersionSchema], default: [] },

  isPublic:  { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
}, { versionKey: false });

RoomSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

// ── Snippet (standalone saved snippets) ───────────────────────────────────────
const SnippetSchema = new mongoose.Schema({
  title:     { type: String, required: true },
  code:      { type: String, required: true },
  language:  { type: String, default: 'javascript' },
  owner:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  room:      { type: mongoose.Schema.Types.ObjectId, ref: 'Room', default: null },
  tags:      [String],
  isPublic:  { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
}, { versionKey: false });

const User    = mongoose.model('User',    UserSchema);
const Room    = mongoose.model('Room',    RoomSchema);
const Snippet = mongoose.model('Snippet', SnippetSchema);

module.exports = { User, Room, Snippet };
