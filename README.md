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

## Quick Links

- [Features](#features)
- [Quick Start](#quick-start)
- [Directory Structure](#directory-structure)
- [Technical Stack](#technical-stack)
- [Support](#support)

---

## Features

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

## Quick Start

Please refer to the [SETUP_INSTRUCTIONS.md](SETUP_INSTRUCTIONS.md) for detailed steps to get the environment running locally.

### Brief Setup (Local Development)

1. Make sure Docker Desktop is installed.
2. Copy `env.example` files to `.env` in:
   - Project Root (`/`)
   - Backend (`src/prototypes/backend/`)
   - Frontend (`src/prototypes/peer-client/`)
3. Start the application using npm scripts from the root directory:
   ```bash
   # Terminal 1: Start background services (PostgreSQL, Redis, Signaling)
   npm run dev:services

   # Terminal 2: Start Backend
   npm run dev:backend

   # Terminal 3: Start Frontend
   npm run dev:frontend
   ```

### Test Credentials
- **Email:** `test@example.com`
- **Password:** `password123`

---

## Directory Structure

```
Compile-and-Conquer/
├── design artifacts/     # System architecture and design models
├── docs/                 # Project planning, tracking, and documentation
├── src/
│   ├── prototypes/
│   │   ├── backend/          # Express.js REST API
│   │   ├── peer-client/      # React/Vite web client
│   │   └── signaling-server/ # WebRTC signaling service
│   └── sprint*_product/      # Sprint deliverables
├── docker-compose.yml    # Development and Services Configuration
└── package.json          # Root scripts for easy startup
```

---

## Technical Stack

- **Frontend:** React, Vite, Tailwind CSS, Tiptap, Yjs (CRDT)
- **Backend:** Node.js, Express.js
- **Database / Cache:** PostgreSQL, Redis
- **Infrastructure:** Docker, Nginx, WebRTC, y-webrtc

---

## Support

For issues and questions:
- **Questions**: Check the `docs/` and `design artifacts/` folders.
- **Support**: Reach out to the project team leads or faculty advisor.

---

**Version**: 1.0.0
**Last Updated**: March 2026
**Team**: Compile & Conquer (SE 4450 Capstone Project)


