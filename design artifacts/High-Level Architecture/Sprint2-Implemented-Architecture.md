# Sprint 2 Implemented Architecture (Code-Aligned)

## Scope
This architecture reflects the implemented Sprint 2 slice in:
- `src/prototypes/peer-client`
- `src/prototypes/backend`
- `src/prototypes/signaling-server`
- `docker-compose.yml`

## 1) System Component View
![Sprint 2 System Component Diagram](./sprint2-system-component.svg)

Source: `sprint2-system-component.mmd`

## 2) Deployment View (Docker Compose)
![Sprint 2 Deployment Topology](./sprint2-deployment-topology.svg)

Source: `sprint2-deployment-topology.mmd`

## 3) Implemented Architecture Notes
- File binaries are stored centrally in PostgreSQL `files.data` as encrypted `BYTEA`; metadata, tags, and versions are modeled in separate tables.
- Permission resolution uses selected user override (file-level if present, else group-level), then selected role override (file-level if present, else group-level), then default role permissions.
- Two signaling paths exist in the current code:
  - Dedicated `y-webrtc` signaling server (used by the collaborative editor).
  - Backend REST queue at `/api/signaling` (used by `P2PConnectionManager` utilities).
