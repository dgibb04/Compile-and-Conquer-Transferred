# Sprint 2 Feature Documentation
This document summarizes what was actually implemented during Sprint 2 by reviewing the Sprint 2 code and commits, using Sprint 1 as the baseline.

---

## 1. Sprint 2 Implementation Theme
Sprint 1 delivered core pieces (auth, upload/download, editor, early collaboration), but most were still modular and demoed separately.  
Sprint 2 focused on wiring those parts together so workflows operate end-to-end across backend, frontend, and Electron desktop.

---

## 2. Major Features Added and Integrated

### 2.1 Local Storage System (Electron + SQLite)
Sprint 2 added a full local storage layer in the Electron app, including:

- SQLite in the Electron main process (`better-sqlite3`)
- Local schema/migrations for:
  - `local_files` (indexed local file records)
  - `cached_files` (peer-fetched cache)
  - `transfer_queue` (transfer tracking)
  - `local_share_rules` + app settings for local access control
- Background watch-folder indexing and live file state sync
- Preload/IPC bridge (`window.ccLocal`) so renderer pages can list/read/update local files
- Watch-folder selection and local text save handlers in Electron

**Feature impact:** local files became a first-class source in the app, not just a temporary fallback.

---

### 2.2 Local Access Rules by Folder/Subfolder
Sprint 2 added share/access control for local files based on directory structure:

- Rule storage for folder/subfolder targets
- Visibility modes (`private`, `public`, `group`)
- Group lists and “all groups” support for group-scoped sharing
- Rule management IPC endpoints (list/upsert/delete)
- Effective rule application in local file publishing/search flows

**Feature impact:** local content sharing can be managed at folder granularity, including mixed visibility inside nested folders.

---

### 2.3 Peer Discovery, Presence, and Inventory Broadcasting
Peer infrastructure was expanded so peers can actually discover what other peers have:

- Peer registration, heartbeat, and offline tracking
- Peer inventory replacement/search APIs
- Batch availability endpoint for “which peers have these files”
- Client-side presence loop and periodic inventory announcements
- Support for publishing local file inventory based on access rules

**Feature impact:** the system now tracks live peers and their available files instead of only server-uploaded content.

---

### 2.4 P2P File Discovery and Download Workflow
Sprint 2 added working client-side orchestration for peer-assisted downloads:

- Peer transfer bridge creation/start/stop in app lifecycle
- WebRTC signaling integration (offer/answer/ICE/message polling)
- Peer-targeted file request path and chunked transfer flow
- Hybrid download helpers for:
  - server-backed files
  - peer-available files
  - local files
- UI actions in Shared/Group views for source-specific download behavior
- Runtime transfer authorization checks before seeding local files:
  - Request-time re-evaluation of current local folder/subfolder share rules
  - Backend access verification endpoint for requester peer eligibility (`POST /api/peers/access-check`)
  - Sender-side confirmation prompt before bytes are transmitted

**Feature impact:** users can discover and request files through live peers, with frontend logic selecting appropriate transfer paths.

---

### 2.9 Desktop Build Reliability for Local Storage
Sprint 2 also addressed production packaging reliability for Electron local storage:

- Migration path resolution hardened for packaged builds (no longer dependent on only `process.cwd()`)
- Electron packaging updated to include SQLite migration assets in release artifacts
- Resulting improvement to runtime registration and availability of local DB IPC handlers in production builds

**Feature impact:** local database features (watch folder, local file listing, share rules) are more reliable after `npm run build` and packaged app install.

---

### 2.5 Metadata + Search Expansion
Sprint 2 implemented richer metadata and search behavior:

- File metadata support extended in backend and frontend
- Metadata update endpoint (`PUT /api/files/:id/metadata`)
- Tag add/remove operations
- Search/filter support through `/api/files/search`
- Search UI improvements and metadata-aware filtering controls
- Result handling that distinguishes sources (server/local/peer contexts)

**Feature impact:** discovery moved from basic filename lookup to metadata-driven search and filtering.

---

### 2.6 Group Management and Fine-Grained Permissions
Group workflows were expanded and connected to permission controls:

- Group create/join/discover/details/members/files/leave/transfer/delete
- Invite and invite-accept flows
- Group-level and file-level permission override APIs:
  - role permissions
  - user permissions
  - file-role permissions
  - file-user permissions
- Effective per-user permission resolution endpoint (`/api/groups/:groupId/permissions/me`)
- Groups UI updated to gate actions from resolved group permissions

**Feature impact:** sensitive group/file actions are now tied to effective permissions, and the UI reflects those permissions directly.

---

### 2.7 Session + Collaboration Presence Integration
Session tracking was integrated with collaboration workflows:

- Session create/end/activity endpoints
- Room participant lookup
- Session stats and session listing endpoints
- Resource-scoped access checks for room/session visibility
- Frontend wiring for session lifecycle updates in collaborative flows

**Feature impact:** collaboration presence/session state is persisted and queryable, supporting live collaboration features.

---

### 2.8 Frontend Workflow Integration (From Isolated Modules to Connected Product)
Sprint 2 connected previously separate pieces across pages and services:

- Cross-page route/session initialization improvements
- Shared Files, My Files, Groups, and Editor now consume common peer/local/backend services
- Hybrid file services merge server results with local indexed files
- Group pages include live peer file visibility and peer download actions
- Desktop bridge reliability improvements (preload handling and IPC compatibility)
- Editor workflow integration with group/local operations

**Feature impact:** major workflows now operate off each other instead of being isolated demos.

---

## 3. Summary
Sprint 2 delivered a substantial integration release:

- Local desktop storage and access rules are operational
- Peer discovery/inventory and peer download flows are implemented
- Peer transfer now includes request-time permission validation and sender approval safeguards
- Metadata/search and tagging are integrated into actual file workflows
- Group permissions are enforceable and surfaced in UI behavior
- Collaboration session/presence is tracked across frontend and backend

Overall, Sprint 2 transformed the project from separate feature slices into a connected hybrid system (local + server + peer) with working end-to-end flows.
