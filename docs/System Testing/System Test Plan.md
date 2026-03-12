# System Test Plan — Phase 5

**Project:** Compile & Conquer — Peer-to-Peer Academic File Sharing App
**Version:** 1.0
**Date:** March 10, 2026
**Authors:** Aiden Paleczny, David Gibb, Clayton McCormack, Blake Weigel-Dumas, Nicholas Woo

---

## 1. Test Objectives

The objective of Phase 5 system testing is to:

- Validate that the system supports all core user journeys (authentication, file management, group collaboration, peer-to-peer sharing, and real-time collaborative editing) end-to-end without critical defects.
- Verify that high and medium-severity defects identified during Sprint 2 integration are resolved or mitigated.
- Confirm that the system meets basic non-functional requirements for performance, usability, and security.
- Establish that the system is acceptable for the final faculty advisor demo and course hand-in.

---

## 2. Scope

### In Scope

The following core user journeys are selected for system testing based on their criticality to the product's value proposition:

1. **User Authentication** — Registration, email verification, login, MFA, and session management.
2. **File Management** — Upload files with metadata/tags, download, search, and delete via the central server.
3. **Group Collaboration** — Create groups, manage members, assign roles, enforce RBAC permissions, and share files within groups.
4. **Peer-to-Peer File Transfer** — Discover peers, browse peer inventories, request and transfer files via WebRTC data channels.
5. **Live Collaborative Editing** — Open a shared document session, edit simultaneously with multiple users, and observe real-time synchronization via Yjs/WebRTC.

### Out of Scope

The following items are formally excluded from Phase 5 testing. See `Missing Must-Have Features.md` for full rationale.

- **Persistent Version History (Yjs to Postgres) [3.1.A]:** The persistence layer was deferred from Sprint 2. In-session collaboration works correctly; persistence across restarts is not tested.
- **Version History Viewer UI [3.1.C]:** Blocked by the persistence layer. Dropped from Phase 5 scope.
- **Advanced Permission Overrides:** Complex file-level and user-level permission overrides are partially implemented but excluded from critical-path system testing.

---

## 3. Test Types

| Test Type | Description |
|:---|:---|
| **Functional System Testing (End-to-End)** | Manual execution of core user journeys through the full stack — frontend UI, backend API, database, and P2P infrastructure — to verify correct integrated behavior. |
| **Non-Functional: Performance** | Verify that API endpoints respond within acceptable thresholds (< 500ms) under standard single-user load. |
| **Non-Functional: Security** | Verify that unauthenticated requests are rejected (401), MFA cannot be bypassed, passwords are hashed, and session cookies are secure. |
| **Non-Functional: Usability** | Verify that core workflows are completable without confusion, error messages are clear, and navigation is intuitive for a first-time user. |
| **Acceptance Testing** | Confirm the system boots reliably via Docker Compose, all services start without errors, and a user can complete a full workflow from registration to file sharing. |

---

## 4. Test Environment

| Component | Configuration |
|:---|:---|
| **Deployment** | Docker Compose (docker-compose.yml) with all services: backend, frontend, PostgreSQL, signaling server, Nginx reverse proxy. |
| **Browsers** | Google Chrome (latest), Mozilla Firefox (latest). |
| **Desktop App** | Electron packaged build on macOS. |
| **Operating Systems** | macOS (primary), Windows (secondary verification). |
| **Database** | PostgreSQL 16 running in Docker container, initialized with schema migrations. |
| **Network** | Local network for P2P testing; two separate browser sessions or devices for multi-user scenarios. |

---

## 5. Entry and Exit Criteria

### Entry Criteria
- All Sprint 2 code is merged and the `aiden` branch is stable.
- Docker Compose environment starts without errors (`docker compose up` succeeds).
- Database schema is initialized and backend API responds to health checks.
- At least two user accounts can be created for multi-user test scenarios.

### Exit Criteria
- All 5 functional test cases (TC-01 through TC-05) pass.
- All non-functional checks (NFC-01, NFC-02, NFC-03) pass or have documented mitigations.
- Acceptance test (ACC-01) passes.
- No critical or high-severity defects remain open.
- Test Execution Log is complete with all results recorded.

---

## 6. Risks and Mitigations

| Risk | Impact | Mitigation |
|:---|:---|:---|
| WebRTC P2P connections fail behind strict NAT/firewall | TC-04 and TC-05 may fail in certain network environments | Test on local network; TURN server configuration available as fallback. |
| SMTP email service unavailable for MFA/verification codes | TC-01 registration flow blocked | In development mode, verification codes are returned in the API response for testing. |
| Single-machine P2P testing limitations | Peer discovery and transfer may behave differently than multi-machine scenarios | Use separate browser profiles/sessions to simulate distinct peers; verify signaling server correctly brokers connections. |
| Redis unavailability | Registration token storage fails | Redis connection is validated on startup; fallback error handling tested in auth.service.test.js. |

---

## 7. Tools

| Tool | Purpose |
|:---|:---|
| **Chrome / Firefox DevTools** | UI interaction, network inspection, console error monitoring during manual testing. |
| **Postman** | API endpoint response time measurement and direct endpoint verification. |
| **Docker Desktop** | Environment orchestration and service health monitoring. |
| **Jest** | Automated unit and integration test execution for backend services. |
| **Electron App** | Desktop application testing for local storage and P2P workflows. |

---

## 8. Test Schedule

| Phase | Date | Activity |
|:---|:---|:---|
| Environment setup and smoke test | March 8, 2026 | Docker Compose deployment, database initialization, service health verification. |
| High-priority test execution (TC-01 through TC-05) | March 9 – 10, 2026 | Execute all functional test cases and non-functional checks. |
| Defect fixing and re-testing | March 10 – 11, 2026 | Fix any identified defects, re-run failed test cases, update execution log. |
| Final acceptance and sign-off | March 12, 2026 | ACC-01 execution, final log review, documentation commit to main. |
