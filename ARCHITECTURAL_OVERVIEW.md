# Compile & Conquer - Architectural Overview

**For Technical Interviews**

---

## One-Sentence Summary

A full-stack P2P collaborative file sharing platform combining centralized authentication/authorization with decentralized P2P sync via WebRTC and CRDTs, enabling real-time document editing without server involvement in data transfer.

---

## The Problem We Solve

Students and instructors need to:
- ✓ Share course materials securely
- ✓ Collaborate on documents in real-time
- ✓ Manage who can access what (role-based)
- ✓ Minimize server load and latency
- ✓ Support offline-first workflows

**Key Insight**: Separate concerns between authentication (centralized) and data sync (decentralized).

---

## System Architecture (High-Level)

```
┌─────────────────┐
│  Frontend Layer │  React (web) + Electron (desktop)
│  - Tiptap Rich  │  State: Context API + Custom Hooks
│    Text Editor  │  Real-time: Yjs CRDT + WebRTC
└────────┬────────┘
         │ REST API + WebSocket Signaling
         ↓
┌─────────────────┐
│ Backend Layer   │  Express.js (Node.js)
│ - Auth Module   │  Modular architecture:
│ - Files Module  │  • auth/ → Registration, Login, MFA
│ - Groups Module │  • files/ → Storage, Encryption
│ - Peers Module  │  • groups/ → RBAC, Permissions
│ - Sessions      │  • peers/ → P2P Discovery
│   Module        │  • sessions/ → Presence Tracking
└────────┬────────┘
         │ SQL
         ↓
┌─────────────────┐
│  PostgreSQL     │  Persistent data
│  (+ SQLite      │  Sessions, users, groups, files
│   for Electron) │  (encrypted at rest)
└─────────────────┘
         ↑
         │ WebSocket Signaling
         ↓
┌─────────────────┐
│ y-webrtc        │  Peer discovery + SDP relay
│ Signaling Srv   │  (Data transfer NOT through server)
└─────────────────┘
         ↑
         │ WebRTC Data Channels (P2P)
         ↓
┌─────────────────┐
│ Peer Instances  │  Direct connection
│ (Clients)       │  User A ←→ User B
└─────────────────┘
```

---

## Core Design Decisions

### 1. **Hybrid Centralization**
- **Centralized**: Authentication, authorization, permissions
- **Decentralized**: File sync, presence, real-time collaboration
- **Why?** Keeps security logic in one place while offloading data transfer to peers

### 2. **CRDT-Based Collaboration (Yjs)**
Instead of traditional OT (Operational Transformation):
- Automatic conflict resolution (no merge conflicts)
- Works offline (changes sync when reconnected)
- Commutative operations (order doesn't matter)
- All clients converge to same state deterministically

**Trade-off**: Slightly higher memory usage vs. simpler implementation

### 3. **WebRTC P2P + Signaling Server**
- Server only handles connection setup (SDP offer/answer exchange)
- Actual file data flows peer-to-peer via data channels
- Automatic NAT traversal with TURN server
- Scales without server bandwidth limits

**Why not direct HTTP?** Would require server proxy, higher latency, more bandwidth.

### 4. **Modular Backend (Feature Modules)**
```
modules/
├── auth/         → 7 functions (register, verify, login, mfa, logout)
├── files/        → 12 functions (upload, download, encrypt, version)
├── groups/       → 30+ functions (crud, permissions, invites)
├── peers/        → 10 functions (register, heartbeat, inventory)
└── sessions/     → 6 functions (track participants, activity)
```
**Benefits**: Easy to test, scale, and maintain. Clear separation of concerns.

### 5. **Encryption at Rest**
- AES-256-GCM for file encryption
- Key derived from fileId (user can't access without DB)
- Hash computed for integrity verification
- Encryption happens before storage

**Trade-off**: No server-side search, but files secure from DB compromise.

---

## Data Flow Examples

### Example 1: User Registers & Logs In

```
User Input (Frontend)
    ↓
POST /api/auth/register {name, email, password}
    ↓
Backend validates input + password policy
    ↓
Hash password (bcrypt, 12 rounds)
    ↓
Check email uniqueness (PostgreSQL)
    ↓
Send verification code (Email)
    ↓
Return: {registerToken, status: "VERIFY_EMAIL"}
    ↓
User enters code
    ↓
POST /api/auth/register/verify {registerToken, code}
    ↓
Verify code matches + not expired (30 min TTL)
    ↓
INSERT user into database
    ↓
User can now login
    ↓
POST /api/auth/login {email, password}
    ↓
Verify credentials
    ↓
Check if MFA enabled
    ↓
If MFA: Send code, return mfaToken
If not: Create session, set cookie
    ↓
Session persisted in PostgreSQL (express-session)
```

**Security**: Passwords never stored plaintext, MFA optional, sessions httpOnly.

---

### Example 2: Real-Time Collaborative Editing

```
User A opens file
    ↓
GET /api/files/123 {credentials: include}
    ↓
Backend checks permissions (group or owner)
    ↓
Decrypt file content (AES-256-GCM)
    ↓
Return decrypted text
    ↓
Tiptap editor renders content
    ↓
Create Yjs document from content
    ↓
Create WebRTC provider to room "file_123"
    ↓
Signaling server finds other peers in room
    ↓
WebRTC connection established (ICE candidates exchanged)
    ↓
User A types "Hello"
    ↓
Yjs generates operation: {char: 'H', clientID: 111, seq: 1}
    ↓
Broadcast via WebRTC data channel (P2P to User B, NOT server)
    ↓
User B's Yjs receives operation
    ↓
CRDT automatically merges (no conflict)
    ↓
Tiptap editor updates with "Hello"
    ↓
User B sees live update in <50ms (no server latency)
    ↓
If User B goes offline, changes buffered in Yjs
    ↓
When reconnected, Yjs syncs all changes automatically
```

**Key Point**: Server not involved in data sync after initial file load.

---

### Example 3: Group File Sharing

```
User A creates group "CS101 Study Group"
    ↓
POST /api/groups {name, privacy: "private"}
    ↓
Backend: INSERT group, SET owner_id = userA
    ↓
User A uploads file to group
    ↓
POST /api/files/upload {file, groupId, visibility: "group"}
    ↓
Backend: Check user has can_upload permission
    ↓
Encrypt file (AES-256-GCM with fileId as key)
    ↓
INSERT into files table
    ↓
INSERT into group_files table (link file to group)
    ↓
User A invites User B
    ↓
POST /api/groups/5/invite {email: "userB@example.com"}
    ↓
Backend: Generate invite token, send email with link
    ↓
User B clicks link: /groups/invite?token=xxx
    ↓
POST /api/groups/invite/accept {token}
    ↓
Backend: Validate token, INSERT into group_members
    ↓
User B now sees group in /api/groups/my-groups
    ↓
User B can access files based on role permissions:
   owner/instructor → can upload, overwrite, delete
   student → can only view and download
```

**Permission Model**: Database enforces at controller level (requireRole middleware).

---

## Technical Stack Justification

| Layer | Choice | Why |
|-------|--------|-----|
| **Frontend** | React 18 + Vite | Fast refresh, modern patterns, large ecosystem |
| **Real-time Sync** | Yjs + WebRTC | CRDT handles conflicts, P2P offloads server |
| **Rich Editor** | Tiptap | Extensible, integrates with Yjs, no lock-in |
| **Styling** | Tailwind CSS | Utility-first, rapid development, consistent |
| **Desktop** | Electron | Cross-platform, native access, offline SQLite |
| **Backend** | Express.js | Lightweight, modular, excellent middleware |
| **Database** | PostgreSQL | Robust, transactional, JSONB support |
| **Sessions** | connect-pg-simple | Persistent across restarts, simple setup |
| **Auth** | bcrypt + JWT | Industry standard, well-tested |
| **Encryption** | Node crypto (AES-256-GCM) | Built-in, NIST approved, hardware acceleration |
| **Signaling** | y-webrtc | Minimal setup, battle-tested, P2P optimized |

---

## Architectural Patterns

### 1. **Layered Architecture**
- **API Layer** (Controllers) - HTTP request handling
- **Service Layer** - Business logic
- **Data Layer** (Database) - Persistence
- **Benefit**: Easy to test, modify, and replace layers

### 2. **Module Pattern**
Each feature (auth, files, groups) has:
```
feature/
├── feature.routes.js      → API endpoints
├── feature.controller.js  → Request handling
├── feature.service.js     → Business logic
├── feature.validators.js  → Input validation
└── feature.permissions.js → Access control (if needed)
```

### 3. **Context API + Hooks (Frontend)**
- Single global context (NavigationContext)
- Custom hooks for reusable logic (useBackendAuth, useNavigation)
- Avoids Redux boilerplate while preventing prop drilling

### 4. **CRDT for Conflict Resolution**
- Operations tagged with (clientID, sequence)
- Commutative: A→B then B→A = same result
- No merge conflicts or operational transformation complexity
- Automatic consistency across all peers

### 5. **Role-Based Access Control (RBAC)**
```javascript
DEFAULT_ROLE_PERMISSIONS = {
  owner: { can_upload: true, can_delete_group: true, ... },
  instructor: { can_upload: true, can_delete_group: false, ... },
  student: { can_upload: false, ... }
}
// Enforced at middleware level (requireRole)
```

---

## Scalability Considerations

### What Scales Well
✓ **File transfers** - P2P means server bandwidth not bottleneck
✓ **Real-time sync** - WebRTC peer-to-peer, server uninvolved
✓ **Concurrent users** - Each peer only syncs with direct peers
✓ **User count** - Stateless backend, can add instances

### What Needs Optimization
⚠ **Registration tokens** - Currently in-memory Map, should be Redis
⚠ **Session store** - PostgreSQL works, but Redis faster
⚠ **Signaling server** - Currently in-memory, needs Redis for multi-instance
⚠ **File encryption** - CPU-intensive, could offload to queue

### Production Upgrades (Easy)
1. Replace `tempRegistrations` Map with Redis
2. Use Redis for session store (faster than PG)
3. Add Redis for signaling server state sharing
4. Use message queue (RabbitMQ) for email sending
5. CDN for static assets
6. Reverse proxy with load balancing (Nginx)

---

## Security Highlights

### Authentication
- Bcrypt password hashing (12 rounds)
- Email verification on registration
- Multi-factor authentication (optional)
- Session-based auth with httpOnly, Secure, SameSite cookies
- Sessions expire after 12 hours inactivity

### Authorization
- Role-based permissions (Owner, Instructor, TA, Student)
- Permission checks at controller/middleware level
- Group-scoped permissions (can_upload, can_delete, etc.)
- Parameterized queries (prevent SQL injection)

### Data Protection
- AES-256-GCM encryption for files at rest
- Encryption key derived from fileId
- HTTPS enforced in production
- CORS whitelist (configured origins only)
- Rate limiting on auth endpoints

### Network
- WebRTC data channels (encrypted by DTLS)
- Signaling over HTTPS/WSS
- TURN server for NAT traversal
- No sensitive data in logs

---

## Key Metrics & Constraints

| Metric | Value | Notes |
|--------|-------|-------|
| **Session TTL** | 12 hours | After inactivity |
| **Registration Token TTL** | 30 minutes | Email verification window |
| **Peer Freshness** | 120 seconds | Heartbeat interval to stay online |
| **Max File Size** | 50 MB | Multer default (configurable) |
| **Encryption Algorithm** | AES-256-GCM | NIST approved |
| **Password Rounds** | 12 (bcrypt) | ~100ms per hash |
| **CORS Whitelist** | Env configured | Default: localhost:5173 |
| **DB Connections** | Connection pool | Prevents exhaustion |

---

## Interview Talking Points

### "What would you do differently?"
- **Session storage**: Use Redis instead of PostgreSQL for faster reads
- **Real-time sync**: Consider Automerge (alternative to Yjs) with richer types
- **File versioning**: Implement diff-based storage instead of full copies
- **Mobile**: Add native iOS/Android apps (currently Electron desktop only)
- **Offline-first**: Sync service worker architecture

### "How would you handle 10x growth?"
1. **Separate signaling server** into independent process with Redis state
2. **Database read replicas** for /api/files/list, /api/groups endpoints
3. **Caching layer** (Redis) for frequently accessed groups/files
4. **File storage** - Move to S3 instead of BYTEA in database
5. **Message queue** (RabbitMQ) for email, notifications, analytics
6. **Load balancer** with sticky sessions or JWT-based stateless auth
7. **CDN** for static assets and file distribution

### "What's the most interesting part?"
The **CRDT + WebRTC combo** - It elegantly solves collaborative editing:
- No server bottleneck (P2P data flow)
- No merge conflicts (CRDT automatic resolution)
- Works offline (changes buffer and sync when online)
- Scales to millions without server rebuild

### "What are the trade-offs?"
| Benefit | Cost |
|---------|------|
| P2P sync reduces server load | Signaling server still needed |
| CRDT handles conflicts | Slightly higher memory per document |
| Role-based permissions | Complex permission checks |
| File encryption at rest | Can't search encrypted content |
| WebRTC low latency | Requires complex NAT traversal (TURN) |

---

## 2-Minute Elevator Pitch

"We built a collaborative file sharing platform similar to Google Drive but with a key difference: **files sync peer-to-peer, not through our server**.

Here's the architecture: The **backend handles authentication and authorization** — we verify users, manage permissions, track who can access what file. But when users **edit documents together, they connect directly via WebRTC**. We use **Yjs CRDTs** which automatically resolve conflicts, so two people can edit simultaneously without merge conflicts.

**Why this design?** It separates concerns beautifully:
- Server handles the hard part: security and permissions
- Peers handle the fast part: real-time sync without server latency
- We use WebRTC for connection setup but the actual data flows peer-to-peer

**Technically**, it's React + Tiptap on frontend, Express backend, PostgreSQL for persistence, and Yjs + WebRTC for real-time collab. We encrypt files at rest with AES-256-GCM, use role-based permissions (Owner, Instructor, TA, Student), and persist sessions in the database.

**The benefit?** Server isn't a bottleneck for file transfers or real-time editing. As you add more users, latency stays low because they're talking to each other, not the server."

---

## Common Follow-Up Questions & Answers

**Q: How do you prevent unauthorized P2P file transfer?**
A: The server only allows establishing WebRTC connections between authorized peers (checked at signaling time). File download requests go through HTTP first for permission check, then peer-to-peer happens.

**Q: What if the signaling server goes down?**
A: Existing P2P connections continue (data channels are independent). New connections can't be established until signaling server is back. We'd mitigate with multi-instance signaling server behind load balancer.

**Q: How do you handle partial offline edits?**
A: Yjs buffers changes locally. When connection restores, all operations (tagged with clientID + sequence) sync automatically. Server DB only updates on explicit save or collaboration end.

**Q: Why not use Socket.io instead of raw WebRTC?**
A: Socket.io would make server a middleman for all data, killing the P2P benefit. WebRTC signaling is minimal (just connection setup), then data is direct peer-to-peer.

**Q: How do you ensure consistency if peer A and B edit offline?**
A: CRDT (Yjs) guarantees eventual consistency. Both peers generate operations tagged with their clientID. When they reconnect, all operations from both are merged deterministically in the same order on all clients.

**Q: What about malicious peers sharing encrypted files?**
A: Encryption key is derived from fileId (server-controlled). Even if peer has the encrypted file, without knowing the fileId and decryption key (stored server-side), they can't decrypt. All P2P access is permission-checked at initial sync.

---

## Summary

| Aspect | Approach |
|--------|----------|
| **Arch Style** | Layered (API, Service, Data) + CRDT-based real-time |
| **Data Consistency** | CRDT automatic merging, no merge conflicts |
| **Performance** | P2P WebRTC for data, signaling server for connection setup |
| **Scalability** | Stateless backend + Redis (future) |
| **Security** | Auth/RBAC centralized, data encrypted at rest |
| **Offline Support** | Yjs buffers changes, syncs on reconnect |
| **Conflict Resolution** | CRDT (Yjs), not OT |
| **Tech Debt** | In-memory structures → Redis, file storage → S3 |

---

**Last Updated**: March 4, 2024
**Prepared for**: Technical Interviews
**Time to Explain**: 2-5 minutes (adjustable depth)
