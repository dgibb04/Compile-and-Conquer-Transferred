# Sprint 2 Retrospective

## 1. Went Well

- **Strong integration progress**
  - The team moved from mostly separate feature slices toward a more connected product workflow across files, groups, collaboration, and peer features.  Integration went smoothly since the foundations were built

- **Good execution on complex technical goals**
  - High-complexity work (local storage, peer-to-peer behavior, permissions, and cross-platform app behavior) was advanced meaningfully within one sprint.

- **Improved collaboration between backend and frontend work**
  - Changes were increasingly coordinated across layers rather than implemented in isolation, which reduced handoff friction and improved feature completeness.

- **Fast adaptation and problem solving**
  - The team responded well to issues discovered during testing and demos, iterating quickly and unblocking key paths.

- **Clear product direction**
  - Sprint work stayed aligned with the roadmap goal of evolving from prototype-level components into integrated user workflows.

---

## 2. To Improve

- **Testing environment maturity**
  - P2P testing from a single machine with a local backend made behavior hard to validate consistently.
  - Improvement: Take advantage of the now deployed backend to test off of for front end changes and use builds.  Now that the deployment archetecture is built testing should be simpler

- **Dev vs deployment consistency**
  - Desktop/local features occasionally differed between development and packaged builds.
  - Improvement: add stricter release validation and packaging checklists before demos and submission.  Test deployment more frequently

- **Scalability and performance discipline**
  - As features were integrated, some frontend flows showed growth-related strain (larger lists/state, more frequent polling).
  - Improvement: prioritize performance guardrails earlier (pagination, batching, refresh strategy, and instrumentation).

- **Codebase modularity and file size management**
  - Some frontend components became too large as responsibilities accumulated, making debugging, testing, and onboarding harder.
  - Improvement: split oversized files into smaller modules/hooks/components and enforce clearer separation of concerns during implementation.

- **Process and visibility**
  - Cross-cutting issues were sometimes discovered late because distributed behavior is harder to observe.
  - Improvement: improve observability and make verification criteria explicit per story.

---

## 3. Not Done Items from Sprint 2

- **3.1.A — Yjs persistence layer to Postgres (not completed)**
  - **Reason not completed:** Scope expanded heavily into integration and P2P file workflows, consuming backend and frontend bandwidth that had been planned for persistence work.
  - **Plan:** **Split + Do** in next sprint.
    - Split into (1) durable update storage model, (2) replay/snapshot reconstruction API, (3) cleanup/compaction strategy.

- **3.1.C — Version history viewer UI for collaborative documents (not completed)**
  - **Reason not completed:** Depends on stable persisted document history; implementing viewer before persistence would create temporary/fragile behavior.  Unable to be completed until underlying and foundational workflows were completed
  - **Plan:** **Do after 3.1.A**.
    - Build read-only version timeline + restore preview once persisted updates/snapshots are available.

- **Session/document lifecycle finalization around collaborative saves (partially complete)**
  - **Reason not completed:** Core session endpoints were integrated, but last-peer-leaves final save behavior was not finished to production-ready quality in all flows.
  - **Plan:** **Split + Do**.
    - Add explicit finalization hooks, retry logic, and failure reporting on session teardown.

---

## 4. Sprint 2 Reflection

Sprint 2 represented a strong step from isolated prototypes toward a more unified application. The team showed good momentum on integration and handled technically difficult areas under time pressure. The main remaining gaps are in persistence depth and hardening (especially collaboration persistence/version history and deployment reliability). Next sprint should focus on finishing those foundations while preserving the integration gains made in Sprint 2.
