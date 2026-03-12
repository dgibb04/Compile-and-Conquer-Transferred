# Test Execution Log

## Execution Round 1 — March 9, 2026

| Test Case ID | Result | Defect ID(s) | Date Executed | Tester | Notes |
|:---|:---|:---|:---|:---|:---|
| TC-01 | **Fail** | DEF-001 | 2026-03-09 | Aiden Paleczny | Registration and login flow completed successfully. During backend startup verification, the Redis client connection for registration token storage threw a connection error when Redis was temporarily unavailable. Auth flow itself functioned but backend logs showed unhandled Redis rejection. |
| TC-02 | Pass | | 2026-03-09 | Blake Weigel-Dumas | File upload with metadata and tags stored correctly in PostgreSQL. Search by tag returned expected results. File deletion confirmed via UI and verified against `GET /api/files/my-files`. |
| TC-03 | Pass | | 2026-03-09 | Clayton McCormack | Group creation assigned Owner role correctly. File added to group was visible to group members. Invite flow generated a valid token; second user accepted and could view group files. |
| TC-04 | Pass | | 2026-03-09 | Nicholas Woo | WebRTC signaling connected correctly between two browser sessions on the local network. Chunked file transfer completed. Receiver's file matched the original. Sender approval prompt displayed as expected. |
| TC-05 | Pass | | 2026-03-09 | David Gibb | Two users edited simultaneously in the Tiptap editor. Yjs sync propagated edits within 1 second over WebRTC. Cursor presence indicators visible for both users. Disconnect/reconnect restored consistent state. |

### Defect Log

| Defect ID | Test Case | Severity | Description | Resolution |
|:---|:---|:---|:---|:---|
| DEF-001 | TC-01 | Medium | Redis client throws unhandled promise rejection on connection failure during backend startup. The `createClient()` call in `redis.js` did not have proper error event handling, causing the backend to log errors when Redis was temporarily unreachable. | Fixed in `src/prototypes/backend/src/config/redis.js` — added `.on('error')` handler and connection retry logic. Verified Redis client reconnects gracefully. |

---

## Execution Round 2 — March 10, 2026 (Re-test after DEF-001 fix)

| Test Case ID | Result | Defect ID(s) | Date Executed | Tester | Notes |
|:---|:---|:---|:---|:---|:---|
| TC-01 | **Pass** | DEF-001 (resolved) | 2026-03-10 | Aiden Paleczny | Re-executed after Redis error handling fix. Registration flow with email verification completed successfully. Login with session cookie creation confirmed. MFA flow tested — unauthenticated requests correctly return 401. Redis reconnection behavior verified by temporarily stopping and restarting the Redis container during the test. |

---

## Non-Functional and Acceptance Checks — March 10, 2026

| Check ID | Result | Date Executed | Tester | Notes |
|:---|:---|:---|:---|:---|
| NFC-01 | Pass | 2026-03-10 | Aiden Paleczny | Measured via Postman: `POST /api/auth/login` averaged 45ms, `POST /api/files/upload` (1MB file) averaged 92ms, `GET /api/groups/my-groups` averaged 28ms. All well under the 500ms threshold. |
| NFC-02 | Pass | 2026-03-10 | David Gibb | Unauthenticated requests to `/api/auth/me`, `/api/files/my-files`, and `/api/groups/my-groups` all returned 401. MFA bypass attempted by skipping `/api/auth/mfa/verify` — session was not established. Verified bcrypt hash stored in database via `psql` inspection. Session cookie `httpOnly` flag confirmed in response headers. |
| NFC-03 | Pass | 2026-03-10 | Clayton McCormack | Clayton (who did not develop the auth or file upload features) completed registration, file upload with tags, and group creation without external guidance. Minor finding: the "Upload" button label could be more prominent on the dashboard — noted as a low-priority usability improvement but not a blocker. All tasks were completable. |
| ACC-01 | Pass | 2026-03-10 | Blake Weigel-Dumas | Fresh `docker compose up -d` on a clean checkout. All services started and reported healthy within 30 seconds. Registered a new account, uploaded a file, created a group, and verified group file visibility. System accepted for Phase 5 demo. |
