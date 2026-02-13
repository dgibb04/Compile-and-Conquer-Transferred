# Sprint 2 Implemented Object Design (Code-Aligned)

## Scope
Object design reflects currently implemented objects across:
- Backend modules and database schema
- Frontend/Electron runtime objects
- Realtime collaboration objects

## 1) Domain Object Model (Persistence)
![Sprint 2 Domain Object Model](./sprint2-domain-object-model.svg)

Source: `sprint2-domain-object-model.mmd`

## 2) Backend Service Object Model
![Sprint 2 Backend Service Object Model](./sprint2-backend-service-model.svg)

Source: `sprint2-backend-service-model.mmd`

## 3) Client and Desktop Runtime Object Model
![Sprint 2 Client and Desktop Runtime Object Model](./sprint2-client-runtime-model.svg)

Source: `sprint2-client-runtime-model.mmd`

## Permission Resolution Precedence
- Select user override source: file-level if present, otherwise group-level.
- Select role override source: file-level if present, otherwise group-level.
- Resolve per permission key as: selected user override value, then selected role override value, then default role permission.
