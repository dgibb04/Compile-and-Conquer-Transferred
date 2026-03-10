# Sprint 2 Remaining Backlog — Phase 5 Reassessment

This document lists every incomplete task or story carried over from Sprint 2, reassesses its priority for the final release, and defines an execution plan for each "Must-have" item within the Phase 5 window (March 4 – March 13, 2026).

---

## 1. Incomplete Items from Sprint 2

| ID | Title | Sprint 2 Status | Reason Not Completed |
|:---|:---|:---|:---|
| 3.1.A | Yjs Persistence Layer to Postgres | Not completed | Scope expanded heavily into integration and P2P file workflows during Sprint 2, consuming the backend bandwidth originally planned for persistence work. |
| 3.1.B | Session/Document Lifecycle Finalization | Partially complete | Core session endpoints (create, end, activity, participants, stats) were integrated, but the final save behavior when the last peer leaves a collaborative session was not finished to production-ready quality. |
| 3.1.C | Version History Viewer UI for Collaborative Documents | Not completed | Directly blocked by 3.1.A — implementing a version viewer before the persistence layer exists would create fragile, throwaway behavior. |

---

## 2. Priority Reassessment

Each item has been reassessed against the Phase 5 release criteria: the system must be demonstrably functional end-to-end for the faculty advisor demo and final hand-in.

| ID | Title | Priority | Rationale |
|:---|:---|:---|:---|
| 3.1.A | Yjs Persistence Layer to Postgres | **Nice-to-have** | Live collaborative editing works correctly in-session via Yjs + WebRTC. Documents sync between peers in real time. Persistence across server restarts is desirable but not required for a successful demo of the core collaboration journey. The remaining 10-day window is insufficient to safely implement, test, and stabilize a full persistence layer without risking regressions to the working collaboration flow. |
| 3.1.B | Session/Document Lifecycle Finalization | **Must-have for release** | The session tracking endpoints are already integrated. Finalizing the last-peer-leaves save behavior and adding graceful error handling is scoped, low-risk, and necessary to avoid orphaned sessions in the demo. |
| 3.1.C | Version History Viewer UI | **Drop** | Blocked by 3.1.A (persistence layer). Cannot be meaningfully implemented or demonstrated without durable document history. Formally dropped from Phase 5 scope. |

---

## 3. Execution Plan for Must-Have Items

### 3.1.B — Session/Document Lifecycle Finalization

| Field | Detail |
|:---|:---|
| **Owner** | David Gibb |
| **Estimated Effort** | 3 days (1 day implementation, 1 day testing, 1 day buffer) |
| **Deadline** | March 10, 2026 |
| **Definition of Done** | Session teardown triggers a finalization hook when the last participant leaves. Failed finalizations are logged with a retry. Sessions endpoint reflects "finalized" state. Covered by TC-05 re-validation. |

### Subtasks

1. Add explicit finalization hook on session teardown when last participant disconnects.
2. Add retry logic and failure logging for finalization failures.
3. Update `GET /api/sessions/:sessionId` to reflect finalized status.
4. Validate via TC-05 (Live Collaborative Document Session) re-run.

---

## 4. De-scoped Items — Formal Record

The following items are formally excluded from Phase 5 scope. Their rationale is also reflected in the System Test Plan (Out of Scope section).

- **3.1.A — Yjs Persistence Layer to Postgres:** Deferred to post-release. In-session collaboration functions correctly without it; the risk of destabilizing working WebRTC flows outweighs the benefit within the remaining timeline.
- **3.1.C — Version History Viewer UI:** Dropped. Cannot exist without 3.1.A. Would be the first priority for a future sprint if persistence is later implemented.
