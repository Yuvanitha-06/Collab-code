# Real-Time Collaborative Coding Platform

A production-grade VS Code Live Share / Replit-style platform.

## Stack
- **Frontend**: React + Tailwind + Monaco Editor + Y.js (CRDT)
- **Backend**: Node.js + Express + Socket.io
- **Database**: MongoDB (Mongoose) + Redis
- **Execution**: Docker sandbox / Judge0 API
- **Auth**: JWT with role-based access (Owner / Viewer)

## Project Structure
```
collab-platform/
├── server/
│   ├── index.js              # Entry point
│   ├── syncEngine.js         # CRDT/OT broadcast logic
│   ├── schema.js             # Mongoose schemas
│   ├── sandbox.js            # Docker execution engine
│   ├── auth.js               # JWT middleware
│   └── roomManager.js        # Room lifecycle
├── client/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── Editor.jsx        # Monaco + Y.js binding
│   │   ├── Sidebar.jsx       # Active peers
│   │   ├── Chat.jsx
│   │   └── Terminal.jsx
│   └── package.json
├── docker/
│   ├── Dockerfile.sandbox
│   └── docker-compose.yml
└── package.json
```

## Quick Start
```bash
# Install dependencies
npm install && cd client && npm install

# Start MongoDB + Redis
docker-compose up -d mongo redis

# Start server
npm run dev

# Start client (new terminal)
cd client && npm start
```
