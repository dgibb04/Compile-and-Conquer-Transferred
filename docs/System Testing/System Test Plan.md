# System Test Plan
**Project:** Compile and Conquer (StudyShare)
**Phase:** Phase 5 – System Testing
**Date:** March 9, 2026
**Team:** Powerless
**Test Environment:** Production — https://study-share.app

---

## 1. Test Objectives

Our objective is to validate that the system supports the top 15 core user journeys without critical defects, and that all high/medium severity defects are identified and resolved before the final demo and delivery on March 13, 2026.

Specifically, we aim to:
- Confirm that all end-to-end user flows function correctly on the deployed production system at https://study-share.app.
- Verify that non-functional requirements (performance, security, usability) meet an acceptable threshold for final release.
- Ensure the system is stable and demonstrable in a live environment.

All tests are executed **manually** by team members — no automated test scripts are required.

---

## 2. Scope

### In Scope
The following features and flows are tested in Phase 5:

| # | Feature / Flow |
|---|---|
| 1 | User Login without MFA |
| 2 | User Login with invalid credentials |
| 3 | User Registration |
| 4 | User Login with MFA |
| 5 | File Upload |
| 6 | File Download |
| 7 | Group Creation |
| 8 | Group Member Invite and Join (Email) |
| 9 | File Sharing within a Group |
| 10 | Peer-to-Peer Collaboration Session (WebRTC) |
| 11 | Unauthenticated API Access Rejected |
| 12 | Logout and Session Invalidation |
| 13 | File Deletion and Ownership Enforcement |
| 14 | Public Group Discovery and Join |
| 15 | Collaborative Editor (Real-Time Co-Editing) |

### Out of Scope
The following are explicitly not tested in Phase 5, with rationale:

| Feature | Rationale |
|---|---|
| TURN/STUN server configuration (coturn) | Infrastructure-level; WebRTC P2P tested via signaling only |
| Admin role management UI | Not fully implemented in Sprint 2 |
| File versioning history UI | Backend schema exists but frontend not complete |

---

## 3. Test Types & Tools

### System / Functional Tests
Manual end-to-end tests executed by team members in a web browser against the live production system at **https://study-share.app**. Each core user journey has a corresponding test case (see System Test Cases document).

### Non-Functional Checks
- **Performance:** Page load and API responses should complete within 3 seconds under normal usage.
- **Security:** Unauthenticated requests to protected routes must return 401. Invalid credentials must be rejected.
- **Usability:** Error messages must be clearly displayed in the UI for invalid actions.

### Regression Tests
Re-run all affected test cases after any defect fix to confirm no regressions.

### Tools
- **Browser:** Chrome (primary), with DevTools for network inspection
- **API testing:** Postman — target `https://study-share.app/api`
- **Email:** Real email inbox for MFA and invite tests

---

## 4. Automated API & Unit Testing (Backend)

In addition to the manual system tests above, the backend has an existing suite of automated unit and integration tests located in `src/prototypes/backend/tests/`. These tests were written using **Jest** and **Supertest** and cover the core API modules at the service and controller level.

### Test Files

| File | Type | Tests | Coverage |
|---|---|---|---|
| `auth.validators.test.js` | Unit | 95 | Input validation (email, name, password format) |
| `passwordPolicy.test.js` | Unit | 45 | Password policy rules and edge cases |
| `auth.service.test.js` | Unit | 120+ | Registration, verification, login, MFA service functions |
| `sessions.integration.test.js` | Integration | 95+ | All 6 session API endpoints — full HTTP request/response cycle |
| `peers.integration.test.js` | Integration | 60+ | All 11 peer API endpoints — registration, heartbeat, inventory, access control |
| `external-dependencies.test.js` | Unit | — | External service mocking (email, DB) |

**Total automated tests: 415+**

### What the Automated Tests Cover

**Auth Module (260+ tests):**
- User registration: happy path, email/name/password edge cases, duplicate email, DB errors
- Email verification: token validation, code expiry, consumed codes
- Login: valid/invalid credentials, generic error messages (no email enumeration), MFA flow
- MFA verification: code expiry, reuse prevention, JWT token validation
- Rate limiting on verification code resend
- Security: bcrypt hashing, timing-attack-safe comparisons, no sensitive data in responses

**Sessions Integration (95+ tests):**
- `POST /api/sessions` — create/update collaborative session
- `DELETE /api/sessions/:roomId` — end a session
- `GET /api/sessions` — list user sessions
- `GET /api/sessions/my-sessions` — alternate sessions endpoint
- `GET /api/sessions/room/:roomId` — room participants with permission check
- `POST /api/sessions/:roomId/activity` — heartbeat/activity update
- `GET /api/sessions/stats` — user room statistics
- Authentication enforcement (401 on all unauthenticated requests)
- Permission/authorization checks (403 for insufficient access)
- Database error handling (500 responses)

### Coverage Results (Auth Module)

| Metric | Target | Achieved |
|---|---|---|
| Statements | 95% | 96% |
| Branches | 90% | 92% |
| Functions | 100% | 100% |
| Lines | 95% | 95% |

### Running the Automated Tests

```bash
cd src/prototypes/backend
npm install
npm test                          # Run all tests
npm run test:coverage             # Run with coverage report
npm test -- tests/auth.service.test.js        # Run auth tests only
npm test -- tests/sessions.integration.test.js # Run sessions tests only
```

### Known Limitations Identified by Tests

The automated tests identified the following known limitations documented for future improvement:
- Email addresses with leading/trailing spaces are not trimmed before validation
- No brute-force rate limiting on the login endpoint (only on code resend)
- No account lockout after repeated failed login attempts
- No password history enforcement
