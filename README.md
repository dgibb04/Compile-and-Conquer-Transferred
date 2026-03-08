#
<div align="right">

  # SE 4450 – SOFTWARE ENGINEERING DESIGN II
<br/>
<img src="/env/CourseLogo.png" height="50">
&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
<br/>
<strong> Capstone Project Workbook <br/>  2025/2026</strong> <br/>
<br/>

<br/>
</div>

**Project Title: Peer-to-Peer Academic File Sharing App**
>
> Develop a lightweight, end-to-end encrypted P2P app that lets students, TAs, and instructors share and edit course materials with fine-grained, role-based permissions and fast search/tagging—without relying on a single central repository.
>
>**Faculty Advisor:**  Dr. Abdelkader Ouda, aouda@uwo.ca <br/>
>**Industry Sponsor:**

<div align="center">

<h2 align="center"> <strong> Compile & Conquer</strong> </h2>
<img src="/env/CompileAndConquerLogo.png" height="200">

| Name| Email|
| :------- | :--- |
|David Gibb 	|dgibb3@uwo.ca|
|Clayton McCormack 	|cmccor25@uwo.ca|
|Aiden Paleczny	|apalecz2@uwo.ca|
|Blake Weigel-Dumas	|bweigeld@uwo.ca|
|Nicholas Woo	|nwoo5@uwo.ca|

</div>

---

# Compile & Conquer - Developer Documentation

> A full-stack collaborative file sharing and real-time editing platform with peer-to-peer communication, group management, and role-based access control.

## 📋 Quick Links

- [Features](#features)
- [Quick Start](#quick-start)
- [Architecture](#architecture)
- [Setup Guide](#setup-guide)
- [Usage Examples](#usage-examples)
- [API Reference](#api-reference)
- [Development](#development)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)

---

## ✨ Features

### Core Capabilities

**User Management & Security**
- Registration with email verification codes
- Multi-Factor Authentication (MFA) via email
- Password hashing (bcrypt, 12 salt rounds)
- Session-based authentication with secure cookies
- Role-based access control (RBAC)

**File Management**
- Upload files with metadata (tags, course, project)
- AES-256-GCM file encryption at rest
- Personal and group file storage
- File versioning and history
- Search and filtering capabilities

**Group Collaboration**
- Create private/public groups
- Role-based permissions per group (Owner, Instructor, TA, Student)
- Member invitations with secure tokens
- Permission matrix enforcement

**Real-Time Collaborative Editing**
- Rich text editor (Tiptap)
- Conflict-free synchronization (Yjs CRDT)
- Peer-to-peer syncing (WebRTC data channels)
- Live cursor position tracking
- Presence awareness

**Peer-to-Peer Communication**
- Direct file transfers via WebRTC
- No server intermediary for data transfer
- Automatic NAT traversal (TURN server support)
- Low-latency data channels

**Desktop Application**
- Electron-based cross-platform client
- Local file watching and monitoring
- SQLite cache for offline support
- Native file system integration

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Docker & Docker Compose (optional but recommended)
- PostgreSQL 14+ (if not using Docker)
- Git

### 5-Minute Setup (Docker)

```bash
# Clone repository
git clone https://github.com/UWO-ECE-Software-Engineering/Compile-and-Conquer.git
cd Compile-and-Conquer

# Create environment file
cp env.example .env

# Start services
docker compose up -d

# Verify services
docker compose ps

# Access application
# Frontend: http://localhost:5173
# Backend API: http://localhost:4000
# Signaling: ws://localhost:8080
```

### Local Development (3 Terminals)

```bash
# Terminal 1: Backend
cd src/prototypes/backend
npm install
npm run dev
# Runs on http://localhost:4000

# Terminal 2: Frontend
cd src/prototypes/peer-client
npm install
npm run dev
# Runs on http://localhost:5173

# Terminal 3: Services (if not using Docker)
docker compose up postgres signaling
```

---

## 🏗️ Architecture

### System Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                      FRONTEND LAYER                         │
├──────────────┬──────────────────────┬─────────────────────┤
│ React Web    │ Tiptap + Yjs Editor  │ Electron Desktop   │
│ App (Vite)   │ + WebRTC P2P         │ App + SQLite       │
└──────────────┴──────────────────────┴─────────────────────┘
                    ↕ REST API (HTTP)
┌─────────────────────────────────────────────────────────────┐
│                     BACKEND LAYER                           │
├──────────────────────────────────────────────────────────────┤
│ Express.js API Server                                        │
│ ├─ Auth Module (Login, MFA, Sessions)                       │
│ ├─ Files Module (Upload, Encryption, Storage)               │
│ ├─ Groups Module (RBAC, Permissions)                        │
│ ├─ Peers Module (Discovery)                                 │
│ └─ Sessions Module (Collaborative Sessions)                 │
└──────────────────────────────────────────────────────────────┘
         ↕ SQL              ↕ WebSocket
    ┌──────────────┐   ┌────────────────────┐
    │ PostgreSQL   │   │ y-webrtc Signaling │
    │ (Data)       │   │ Server (Relay)     │
    └──────────────┘   └────────────────────┘
                               ↕
                        WebRTC Data Channels
                        (P2P Communication)
```

### Technology Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| **Web Frontend** | React | 18.2.0 |
| | Vite | 5.1.6 |
| | Tailwind CSS | 4.1.16 |
| | Tiptap | 3.10.7 |
| **Collaboration** | Yjs | 13.6.27 |
| | y-webrtc | 10.3.0 |
| **Desktop** | Electron | 30.0.1 |
| | SQLite | better-sqlite3 12.6.2 |
| **Backend** | Express.js | 5.1.0 |
| | Node.js | 18+ |
| **Database** | PostgreSQL | 16 |
| **Infrastructure** | Docker | 20.10+ |
| | Nginx | Alpine |

---

## 📋 Setup Guide

### Step 1: Clone & Install

```bash
git clone https://github.com/UWO-ECE-Software-Engineering/Compile-and-Conquer.git
cd Compile-and-Conquer

# Setup backend
cd src/prototypes/backend
npm install

# Setup frontend
cd ../peer-client
npm install
cd ../..
```

### Step 2: Configure Environment

**Backend (.env)**
```env
NODE_ENV=development
PORT=4000
DATABASE_URL=postgres://postgres:postgres@localhost:5432/compileconquer
SESSION_SECRET=your-secret-key-change-in-production
FRONTEND_ORIGINS=http://localhost:5173,http://localhost:5174
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=app-specific-password
SMTP_FROM=noreply@example.com
```

**Frontend (.env.local)**
```env
VITE_API_URL=http://localhost:4000
VITE_SIGNALING_URL=ws://localhost:8080
```

### Step 3: Database Setup

**Using Docker (Recommended)**
```bash
docker compose up postgres -d
```

**Manual PostgreSQL**
```bash
# Create database
createdb compileconquer

# Run schema
psql compileconquer < src/prototypes/backend/src/database/migrations/schema.sql
```

### Step 4: Start Services

```bash
# Backend
cd src/prototypes/backend && npm run dev

# Frontend (new terminal)
cd src/prototypes/peer-client && npm run dev

# Services (new terminal)
docker compose up postgres signaling
```

**Access Points:**
- Frontend: http://localhost:5173
- Backend API: http://localhost:4000
- Signaling: ws://localhost:8080

---

## 💡 Usage Examples

### Example 1: Create Account & Login

**UI Flow:**
1. Navigate to http://localhost:5173
2. Click "Register"
3. Fill in name, email, password
4. Verify email code (check terminal or email)
5. Login with credentials
6. Dashboard appears

**API Alternative:**
```bash
# Register
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Alice Student",
    "email": "alice@example.com",
    "password": "SecurePass123!"
  }'

# Response contains: registerToken, code
# Verify:
curl -X POST http://localhost:4000/api/auth/register/verify \
  -H "Content-Type: application/json" \
  -d '{
    "registerToken": "token-from-above",
    "code": "123456"
  }'

# Login
curl -X POST http://localhost:4000/api/auth/login \
  -c cookies.txt \
  -H "Content-Type: application/json" \
  -d '{
    "email": "alice@example.com",
    "password": "SecurePass123!"
  }'

# Check session
curl http://localhost:4000/api/auth/me -b cookies.txt
```

### Example 2: Create Group & Upload File

**UI Flow:**
1. Click "Groups" in navigation
2. Click "Create Group"
3. Enter name: "CS101 Study Group"
4. Click "Create"
5. Go to "Upload Files"
6. Select a PDF or document
7. Choose destination: "Group" → select "CS101 Study Group"
8. Add tags: "lecture", "midterm"
9. Click "Upload"
10. Success! Group members can now access

**API Alternative:**
```bash
# Create group
curl -X POST http://localhost:4000/api/groups \
  -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{
    "name": "CS101 Study Group",
    "description": "Collaborative study group",
    "privacy": "private"
  }'
# Response: { groupId: 5, name: "CS101 Study Group" }

# Upload file to group
curl -X POST http://localhost:4000/api/files/upload \
  -b cookies.txt \
  -F "file=@lecture.pdf" \
  -F "visibility=group" \
  -F "groupId=5" \
  -F "tags=lecture,midterm"

# Response: { fileId: 123, success: true }
```

### Example 3: Real-Time Collaborative Editing

**UI Flow:**
1. Open file for editing: http://localhost:5173/editor?fileId=123
2. Start typing in editor
3. In another browser/device, open same URL
4. See live updates as you type
5. Other user's changes appear instantly
6. Cursor positions visible

**What's Happening Behind the Scenes:**
- Yjs creates shared document
- WebRTC establishes direct P2P connection
- Text changes sync via data channels
- No server involved in sync (super fast!)
- Offline edits buffer and sync on reconnect

### Example 4: Invite User to Group

**UI Flow:**
1. Open group details
2. Click "Invite Members"
3. Enter email: bob@example.com
4. Click "Send Invite"
5. Share invite link with user
6. User clicks link and accepts
7. User can now access group files

**API:**
```bash
# Send invite
curl -X POST http://localhost:4000/api/groups/5/invite \
  -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{
    "email": "bob@example.com"
  }'

# Response: { inviteToken: "xxx", inviteUrl: "https://..." }

# User accepts (no login required)
curl -X POST http://localhost:4000/api/groups/invite/accept \
  -H "Content-Type: application/json" \
  -d '{
    "inviteToken": "xxx"
  }'
```

### Example 5: Share & Manage Permissions

**Group Permissions (Role-Based):**

| Action | Owner | Instructor | TA | Student |
|--------|-------|------------|----|---------|
| View files | ✅ | ✅ | ✅ | ✅ |
| Upload files | ✅ | ✅ | ✅ | ❌ |
| Overwrite files | ✅ | ✅ | ✅ | ❌ |
| Delete files | ✅ | ✅ | ✅ | ❌ |
| Manage members | ✅ | ✅ | ✅ | ❌ |
| Invite users | ✅ | ✅ | ✅ | ❌ |
| Delete group | ✅ | ❌ | ❌ | ❌ |

Members default to "Student" role. Change via group settings (Owner only).

---

## 📚 API Reference

### Authentication Endpoints

#### POST /api/auth/register
Register new user with email verification
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123!"
}

200 OK:
{
  "status": "VERIFY_EMAIL",
  "registerToken": "550e8400-e29b-41d4-a716-446655440000",
  "emailSent": true,
  "code": "123456"  // Only in development
}
```

#### POST /api/auth/register/verify
Verify email with code
```http
POST /api/auth/register/verify
Content-Type: application/json

{
  "registerToken": "550e8400-e29b-41d4-a716-446655440000",
  "code": "123456"
}

200 OK:
{
  "success": true
}
```

#### POST /api/auth/login
Login and create session
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "SecurePass123!"
}

200 OK (MFA not required):
{
  "ok": true,
  "user": {
    "id": 1,
    "email": "john@example.com",
    "full_name": "John Doe",
    "role": "student"
  }
}

200 OK (MFA required):
{
  "status": "MFA_REQUIRED",
  "mfaToken": "mfa-temp-token"
}
```

#### POST /api/auth/mfa/verify
Verify MFA code
```http
POST /api/auth/mfa/verify
Content-Type: application/json

{
  "mfaToken": "mfa-temp-token",
  "code": "123456"
}

200 OK:
{
  "ok": true,
  "user": { ... }
}
```

#### GET /api/auth/me
Check current session
```http
GET /api/auth/me
Cookie: connect.sid=...

200 OK:
{
  "authenticated": true,
  "user": { id, email, full_name, role }
}

401 Unauthorized:
{
  "authenticated": false
}
```

#### POST /api/auth/logout
Destroy session
```http
POST /api/auth/logout
Cookie: connect.sid=...

200 OK:
{
  "success": true
}
```

### File Endpoints

#### POST /api/files/upload
Upload file with metadata
```http
POST /api/files/upload
Content-Type: multipart/form-data
Cookie: connect.sid=...

file=<binary-file>
courseId=CS101
projectId=project1
tags=important,fall2024
visibility=private|group
groupId=5  (if group visibility)

200 OK:
{
  "fileId": 123,
  "success": true
}

409 Conflict (file exists):
{
  "error": "A file with this name already exists"
}
```

#### GET /api/files/:fileId
Retrieve file content
```http
GET /api/files/123
Cookie: connect.sid=...

200 OK:
{
  "file": {
    "id": 123,
    "filename": "document.pdf",
    "mime_type": "application/pdf",
    "data": <base64-buffer>,
    "created_at": "2024-03-04T12:00:00Z"
  },
  "content": "decrypted text if applicable"
}

403 Forbidden:
{
  "error": "You don't have permission to access this file"
}
```

#### GET /api/files/my-files
Get user's files
```http
GET /api/files/my-files
Cookie: connect.sid=...

200 OK:
{
  "files": [
    {
      "id": 123,
      "filename": "lecture.pdf",
      "created_at": "2024-03-04T12:00:00Z",
      "tags": ["lecture", "cs101"]
    },
    ...
  ]
}
```

#### DELETE /api/files/:fileId
Delete file
```http
DELETE /api/files/123
Cookie: connect.sid=...

200 OK:
{
  "success": true
}

403 Forbidden:
{
  "error": "Insufficient permissions"
}
```

### Group Endpoints

#### POST /api/groups
Create new group
```http
POST /api/groups
Content-Type: application/json
Cookie: connect.sid=...

{
  "name": "CS101 Study Group",
  "description": "Group for CS101 course",
  "privacy": "private"
}

201 Created:
{
  "groupId": 5,
  "name": "CS101 Study Group",
  "owner_id": 1
}
```

#### GET /api/groups/my-groups
Get user's groups
```http
GET /api/groups/my-groups
Cookie: connect.sid=...

200 OK:
{
  "groups": [
    {
      "id": 5,
      "name": "CS101 Study Group",
      "owner_id": 1,
      "members_count": 5,
      "created_at": "2024-03-04T12:00:00Z"
    },
    ...
  ]
}
```

#### POST /api/groups/:groupId/invite
Invite user to group
```http
POST /api/groups/5/invite
Content-Type: application/json
Cookie: connect.sid=...

{
  "email": "bob@example.com"
}

200 OK:
{
  "inviteToken": "inv_xxx",
  "inviteUrl": "https://study-share.app/groups/invite?token=inv_xxx"
}
```

#### POST /api/groups/invite/accept
Accept group invitation
```http
POST /api/groups/invite/accept
Content-Type: application/json

{
  "inviteToken": "inv_xxx"
}

200 OK:
{
  "success": true,
  "groupId": 5
}
```

---

## 👨‍💻 Development

### Project Structure

```
Compile-and-Conquer/
├── src/prototypes/
│   ├── backend/
│   │   ├── src/
│   │   │   ├── modules/
│   │   │   │   ├── auth/
│   │   │   │   ├── files/
│   │   │   │   ├── groups/
│   │   │   │   ├── peers/
│   │   │   │   ├── sessions/
│   │   │   │   └── signaling/
│   │   │   ├── config/
│   │   │   ├── middleware/
│   │   │   ├── utils/
│   │   │   ├── database/
│   │   │   ├── app.js
│   │   │   └── server.js
│   │   ├── package.json
│   │   └── Dockerfile
│   │
│   ├── peer-client/
│   │   ├── src/
│   │   │   ├── components/
│   │   │   ├── api/
│   │   │   ├── context/
│   │   │   ├── services/
│   │   │   ├── App.jsx
│   │   │   └── main.jsx
│   │   ├── electron/
│   │   │   ├── main.js
│   │   │   ├── preload.js
│   │   │   └── ipc/
│   │   ├── vite.config.js
│   │   ├── package.json
│   │   └── Dockerfile
│   │
│   └── signaling-server/
│       ├── package.json
│       └── Dockerfile
│
├── docs/
├── design artifacts/
├── docker-compose.yml
├── nginx.conf
└── README.md (this file)
```

### Adding Features

#### New Backend Endpoint

1. **Create route** (`backend/src/modules/feature/feature.routes.js`)
2. **Create controller** (`backend/src/modules/feature/feature.controller.js`)
3. **Create service** (`backend/src/modules/feature/feature.service.js`)
4. **Mount in app.js**: `app.use('/api/feature', featureRoutes)`

#### New Frontend Component

1. **Create component** (`peer-client/src/components/MyComponent.jsx`)
2. **Add to page** if full-page, or import into existing page
3. **Use context hook**: `const { state, setState } = useNavigation()`
4. **Make API calls**: `await api("/api/endpoint", options)`

### Running Tests

```bash
# Backend (configure if not set up)
cd src/prototypes/backend
npm test

# Frontend
cd src/prototypes/peer-client
npm test

# E2E tests (if configured)
npm run test:e2e
```

### Code Quality

```bash
# Lint frontend
cd src/prototypes/peer-client
npm run lint

# Fix linting errors
npm run lint -- --fix

# Format code (if prettier configured)
npm run format
```

---

## 🚢 Deployment

### Docker Production Build

```bash
# Build all images
docker compose --profile production build

# Push to registry (optional)
docker tag compile-conquer-backend:latest myregistry/backend:latest
docker push myregistry/backend:latest

# Deploy
docker compose --profile production up -d

# Verify
docker compose ps
docker compose logs -f backend
```

### Environment for Production

```env
POSTGRES_USER=produser
POSTGRES_PASSWORD=STRONG_PASSWORD_HERE
NODE_ENV=production
BACKEND_PORT=4000
FRONTEND_ORIGIN=https://study-share.app
SESSION_SECRET=LONG_RANDOM_STRING_32_CHARS_MIN
```

### HTTPS with Let's Encrypt

```bash
# Get certificate
sudo certbot certonly --standalone \
  -d study-share.app -d www.study-share.app

# Update Nginx configuration
# See nginx.conf for example

# Restart Nginx
docker compose restart nginx-proxy
```

---

## 🐛 Troubleshooting

### Database Connection Error
```bash
# Check if PostgreSQL is running
docker compose ps | grep postgres

# Check connection string
echo $DATABASE_URL

# Test connection
psql $DATABASE_URL -c "SELECT 1;"
```

### Port Already in Use
```bash
# Find process using port
lsof -i :4000

# Kill process
kill -9 <PID>

# Or use different port
PORT=4001 npm run dev
```

### WebRTC Peers Not Connecting
```bash
# Verify signaling server is running
curl http://localhost:8080

# Check firewall allows UDP
# Configure TURN server if behind strict NAT

# Check browser console for Yjs errors
```

### File Upload Fails
```bash
# Check file size limit
# Default: 50MB in app.js

# Verify database has space
psql $DATABASE_URL -c "SELECT pg_database_size('compileconquer');"

# Check file encryption is working
# Review fileEncryption.js in utils/
```

### MFA Emails Not Sending
```bash
# Verify SMTP configuration
echo $SMTP_HOST $SMTP_USER

# Check Gmail app-specific password
# (not regular password)

# Firewall allows port 587
# Review logs: docker compose logs backend
```

---

## 📖 Additional Resources

- [Express.js Docs](https://expressjs.com/)
- [React Docs](https://react.dev/)
- [Yjs Documentation](https://docs.yjs.dev/)
- [Tiptap Editor](https://tiptap.dev/)
- [WebRTC Guide](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API)
- [PostgreSQL Docs](https://www.postgresql.org/docs/)
- [Electron Guide](https://www.electronjs.org/docs)

---

## 📞 Support

For issues and questions:
- **Bugs**: Create GitHub issue with reproduction steps
- **Questions**: Check docs/ folder first
- **Security**: Email faculty advisor (aouda@uwo.ca)

---

**Version**: 1.0.0
**Last Updated**: March 4, 2024
**Team**: Compile & Conquer (SE 4450 Capstone Project)

