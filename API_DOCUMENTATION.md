# Compile & Conquer - REST API Documentation

## Overview

This document provides comprehensive documentation for all REST API endpoints in the Compile & Conquer application. The API is built with Express.js and uses PostgreSQL as the primary database.

### Base URL
```
Development: http://localhost:4000
Production: https://study-share.app
```

### Authentication
Most endpoints require authentication via session cookies. Session cookies are set automatically after login with `httpOnly`, `secure`, and `sameSite` flags.

### Response Format
All responses are JSON with the following structure:
```json
{
  "data": {},           // Response payload
  "error": "message",   // Error message (if applicable)
  "success": true|false // Operation result
}
```

### Status Codes
- `200 OK` - Successful GET, PUT, PATCH
- `201 Created` - Successful POST creating resource
- `204 No Content` - Successful DELETE
- `400 Bad Request` - Invalid input/validation error
- `401 Unauthorized` - Missing authentication
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Resource not found
- `409 Conflict` - Resource already exists
- `500 Internal Server Error` - Server error

---

## Table of Contents

1. [Authentication](#authentication-endpoints)
2. [Files](#files-endpoints)
3. [Groups](#groups-endpoints)
4. [Peers](#peers-endpoints)
5. [Sessions](#sessions-endpoints)
6. [Signaling](#signaling-endpoints)
7. [Utilities](#utility-endpoints)

---

# Authentication Endpoints

## POST /api/auth/register

Register a new user account with email verification.

**Authentication:** None (Public)

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePassword123!"
}
```

**Validation Rules:**
- `name`: Required, string, 2-100 characters
- `email`: Required, valid email format, must not exist
- `password`: Required, minimum 8 characters, must contain:
  - At least one uppercase letter
  - At least one lowercase letter
  - At least one number
  - At least one special character (!@#$%^&*)

**Response (200 OK):**
```json
{
  "status": "VERIFY_EMAIL",
  "registerToken": "550e8400-e29b-41d4-a716-446655440000",
  "emailSent": true,
  "code": "123456"  // Only in development, omitted in production
}
```

**Error (400 Bad Request):**
```json
{
  "error": "Email already registered"
}
```

**Error (400 Bad Request):**
```json
{
  "error": "Password must be at least 8 characters with uppercase, lowercase, number, and special character"
}
```

---

## POST /api/auth/register/verify

Verify email address with verification code sent to email.

**Authentication:** None (Public)

**Request Body:**
```json
{
  "registerToken": "550e8400-e29b-41d4-a716-446655440000",
  "code": "123456"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Email verified. You can now login."
}
```

**Error (400 Bad Request):**
```json
{
  "error": "Invalid or expired token"
}
```

**Error (400 Bad Request):**
```json
{
  "error": "Incorrect verification code"
}
```

**Error (400 Bad Request):**
```json
{
  "error": "Verification expired. Please register again."
}
```

---

## POST /api/auth/register/resend

Resend verification code to email.

**Authentication:** None (Public)

**Request Body:**
```json
{
  "registerToken": "550e8400-e29b-41d4-a716-446655440000"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Verification code sent"
}
```

**Error (400 Bad Request):**
```json
{
  "error": "Invalid or expired token"
}
```

---

## POST /api/auth/login

Authenticate user and create session.

**Authentication:** None (Public)

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "SecurePassword123!"
}
```

**Response (200 OK - MFA Not Enabled):**
```json
{
  "ok": true,
  "user": {
    "id": 1,
    "email": "john@example.com",
    "full_name": "John Doe",
    "role": "student",
    "mfa_enabled": false
  }
}
```

**Response (200 OK - MFA Required):**
```json
{
  "status": "MFA_REQUIRED",
  "mfaToken": "mfa_temp_token_xyz",
  "message": "MFA code sent to your email"
}
```

**Set-Cookie Header:**
```
connect.sid=abc123xyz; Path=/; HttpOnly; Secure; SameSite=None
```

**Error (401 Unauthorized):**
```json
{
  "error": "Invalid email or password"
}
```

**Error (400 Bad Request):**
```json
{
  "error": "Email not verified. Check your email for verification code."
}
```

---

## POST /api/auth/mfa/verify

Verify MFA code sent to email.

**Authentication:** None (Public)

**Request Body:**
```json
{
  "mfaToken": "mfa_temp_token_xyz",
  "code": "123456"
}
```

**Response (200 OK):**
```json
{
  "ok": true,
  "user": {
    "id": 1,
    "email": "john@example.com",
    "full_name": "John Doe",
    "role": "student",
    "mfa_enabled": true
  }
}
```

**Set-Cookie Header:**
```
connect.sid=def456uvw; Path=/; HttpOnly; Secure; SameSite=None
```

**Error (401 Unauthorized):**
```json
{
  "error": "Invalid MFA code"
}
```

**Error (400 Bad Request):**
```json
{
  "error": "MFA token expired. Please login again."
}
```

---

## POST /api/auth/mfa/resend

Resend MFA code to email.

**Authentication:** None (Public)

**Request Body:**
```json
{
  "mfaToken": "mfa_temp_token_xyz"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "MFA code sent to your email"
}
```

**Error (400 Bad Request):**
```json
{
  "error": "MFA token expired. Please login again."
}
```

---

## GET /api/auth/me

Get current user session information.

**Authentication:** Required (Session Cookie)

**Request:**
```http
GET /api/auth/me
Cookie: connect.sid=abc123xyz
```

**Response (200 OK):**
```json
{
  "authenticated": true,
  "user": {
    "id": 1,
    "email": "john@example.com",
    "full_name": "John Doe",
    "role": "student",
    "created_at": "2024-03-04T10:00:00Z"
  }
}
```

**Response (401 Unauthorized):**
```json
{
  "authenticated": false,
  "error": "No active session"
}
```

---

## POST /api/auth/logout

Destroy current session and logout user.

**Authentication:** Required (Session Cookie)

**Request:**
```http
POST /api/auth/logout
Cookie: connect.sid=abc123xyz
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

**Clear-Cookie Header:**
```
connect.sid=; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=0
```

---

# Files Endpoints

## POST /api/files/upload

Upload a file with metadata (tags, course, project). Files are encrypted with AES-256-GCM.

**Authentication:** Required (Session Cookie)

**Content-Type:** `multipart/form-data`

**Request Fields:**
- `file` (required): Binary file data
- `courseId` (optional): String, course identifier
- `projectId` (optional): String, project identifier
- `tags` (optional): Comma-separated string (e.g., "important,fall2024")
- `visibility` (optional): "private" (default) or "group"
- `groupId` (required if visibility="group"): Integer, group ID
- `overwrite` (optional): "true" or "false", overwrite existing file

**Permissions:**
- User must be authenticated
- If visibility="group", user must have "can_upload" permission in that group

**Response (200 OK):**
```json
{
  "fileId": 123,
  "success": true,
  "message": "File uploaded successfully",
  "file": {
    "id": 123,
    "filename": "document.pdf",
    "mime_type": "application/pdf",
    "size": 1024000,
    "owner_id": 1,
    "visibility": "group",
    "group_id": 5,
    "created_at": "2024-03-04T12:30:00Z"
  }
}
```

**Error (400 Bad Request):**
```json
{
  "error": "No file uploaded"
}
```

**Error (400 Bad Request):**
```json
{
  "error": "groupId is required for group visibility"
}
```

**Error (403 Forbidden):**
```json
{
  "error": "Insufficient permissions to upload files to this group"
}
```

**Error (409 Conflict):**
```json
{
  "error": "A file with this name already exists in the group"
}
```

---

## GET /api/files

List all public/available files with optional filtering.

**Authentication:** Optional

**Query Parameters:**
- `limit` (optional): Integer, max results (default: 50, max: 500)
- `offset` (optional): Integer, pagination offset (default: 0)
- `search` (optional): String, search filename
- `tag` (optional): String, filter by tag
- `visibility` (optional): "private" or "group"

**Response (200 OK):**
```json
{
  "files": [
    {
      "id": 123,
      "filename": "lecture.pdf",
      "mime_type": "application/pdf",
      "size": 2048000,
      "owner_id": 1,
      "visibility": "private",
      "tags": ["lecture", "cs101"],
      "created_at": "2024-03-04T12:00:00Z",
      "updated_at": "2024-03-04T12:00:00Z"
    }
  ],
  "total": 150,
  "limit": 50,
  "offset": 0
}
```

---

## GET /api/files/search

Search files (requires authentication).

**Authentication:** Required (Session Cookie)

**Query Parameters:**
- `q` (required): String, search query
- `limit` (optional): Integer, max results (default: 50)
- `offset` (optional): Integer, pagination offset
- `tag` (optional): String, filter by tag
- `visibility` (optional): "private" or "group"
- `groupId` (optional): Integer, limit to group files
- `sortBy` (optional): "created_at" (default), "updated_at", "name"
- `sortOrder` (optional): "asc" (default) or "desc"

**Response (200 OK):**
```json
{
  "results": [
    {
      "id": 123,
      "filename": "lecture.pdf",
      "mime_type": "application/pdf",
      "tags": ["lecture"],
      "visibility": "group",
      "group_id": 5,
      "created_at": "2024-03-04T12:00:00Z",
      "relevance": 0.95
    }
  ],
  "total": 15,
  "query": "lecture"
}
```

**Error (400 Bad Request):**
```json
{
  "error": "Search query is required"
}
```

---

## GET /api/files/my-files

Get current user's files (personal and group-shared).

**Authentication:** Required (Session Cookie)

**Query Parameters:**
- `limit` (optional): Integer, max results (default: 50)
- `offset` (optional): Integer, pagination offset
- `groupId` (optional): Integer, filter by group

**Response (200 OK):**
```json
{
  "files": [
    {
      "id": 123,
      "filename": "my-document.pdf",
      "mime_type": "application/pdf",
      "size": 1024000,
      "visibility": "private",
      "tags": ["personal"],
      "created_at": "2024-03-04T12:00:00Z"
    },
    {
      "id": 124,
      "filename": "group-project.docx",
      "mime_type": "application/vnd.openxmlformats",
      "size": 512000,
      "visibility": "group",
      "group_id": 5,
      "group_name": "CS101 Study Group",
      "tags": ["project", "group"],
      "created_at": "2024-03-04T10:30:00Z"
    }
  ],
  "total": 25
}
```

---

## GET /api/files/:id

Download file by ID. Returns decrypted file content.

**Authentication:** Required if file is private/group-protected

**Path Parameters:**
- `id`: Integer, file ID

**Response (200 OK):**
```
Content-Type: application/pdf
Content-Disposition: attachment; filename="document.pdf"

[Binary file data]
```

**Response (200 OK - JSON metadata):**
```json
{
  "file": {
    "id": 123,
    "filename": "document.pdf",
    "mime_type": "application/pdf",
    "size": 1024000,
    "owner_id": 1,
    "visibility": "private",
    "tags": ["important"],
    "created_at": "2024-03-04T12:00:00Z"
  },
  "content": "base64-encoded-file-content-if-text"
}
```

**Error (403 Forbidden):**
```json
{
  "error": "You don't have permission to access this file"
}
```

**Error (404 Not Found):**
```json
{
  "error": "File not found"
}
```

---

## GET /api/files/:id/details

Get file metadata without downloading binary content.

**Authentication:** Required if file is private/group-protected

**Path Parameters:**
- `id`: Integer, file ID

**Response (200 OK):**
```json
{
  "file": {
    "id": 123,
    "filename": "document.pdf",
    "mime_type": "application/pdf",
    "size": 1024000,
    "owner_id": 1,
    "owner_name": "John Doe",
    "visibility": "group",
    "group_id": 5,
    "group_name": "CS101 Study Group",
    "tags": ["lecture", "important"],
    "created_at": "2024-03-04T12:00:00Z",
    "updated_at": "2024-03-04T12:00:00Z",
    "file_hash": "abc123def456",
    "encrypted": true,
    "encryption_algorithm": "aes-256-gcm"
  }
}
```

---

## DELETE /api/files/:id

Delete a file permanently.

**Authentication:** Required (Session Cookie)

**Path Parameters:**
- `id`: Integer, file ID

**Permissions:**
- User must be file owner or group owner/admin

**Response (200 OK):**
```json
{
  "success": true,
  "message": "File deleted successfully",
  "fileId": 123
}
```

**Error (403 Forbidden):**
```json
{
  "error": "You don't have permission to delete this file"
}
```

**Error (404 Not Found):**
```json
{
  "error": "File not found"
}
```

---

## GET /api/files/:fileId/versions

Get version history for a file.

**Authentication:** Optional

**Path Parameters:**
- `fileId`: Integer, file ID

**Response (200 OK):**
```json
{
  "fileId": 123,
  "filename": "document.pdf",
  "versions": [
    {
      "version": 3,
      "size": 1024000,
      "created_at": "2024-03-04T15:00:00Z",
      "created_by": "john@example.com"
    },
    {
      "version": 2,
      "size": 1000000,
      "created_at": "2024-03-04T14:30:00Z",
      "created_by": "jane@example.com"
    },
    {
      "version": 1,
      "size": 900000,
      "created_at": "2024-03-04T12:00:00Z",
      "created_by": "john@example.com"
    }
  ],
  "current_version": 3
}
```

---

## GET /api/files/:fileId/versions/:versionNumber

Download specific file version.

**Authentication:** Optional

**Path Parameters:**
- `fileId`: Integer, file ID
- `versionNumber`: Integer, version number

**Response (200 OK):**
```
Content-Type: application/pdf
Content-Disposition: attachment; filename="document_v2.pdf"

[Binary file data of specific version]
```

**Error (404 Not Found):**
```json
{
  "error": "Version not found"
}
```

---

## POST /api/files/:fileId/tags

Add a tag to a file.

**Authentication:** Required (Session Cookie)

**Path Parameters:**
- `fileId`: Integer, file ID

**Request Body:**
```json
{
  "tag": "important"
}
```

**Permissions:**
- User must be file owner or have edit permission

**Response (200 OK):**
```json
{
  "success": true,
  "fileId": 123,
  "tag": "important",
  "tags": ["lecture", "important"]
}
```

**Error (400 Bad Request):**
```json
{
  "error": "Tag is required"
}
```

**Error (409 Conflict):**
```json
{
  "error": "Tag already exists on this file"
}
```

---

## DELETE /api/files/:fileId/tags/:tag

Remove a tag from a file.

**Authentication:** Required (Session Cookie)

**Path Parameters:**
- `fileId`: Integer, file ID
- `tag`: String, tag name

**Response (200 OK):**
```json
{
  "success": true,
  "fileId": 123,
  "removed_tag": "important",
  "tags": ["lecture"]
}
```

**Error (404 Not Found):**
```json
{
  "error": "Tag not found on this file"
}
```

---

## PUT /api/files/:id/metadata

Update file metadata (tags, course, project).

**Authentication:** Required (Session Cookie)

**Path Parameters:**
- `id`: Integer, file ID

**Request Body:**
```json
{
  "courseId": "CS101",
  "projectId": "project2",
  "tags": ["updated", "important"]
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "file": {
    "id": 123,
    "filename": "document.pdf",
    "courseId": "CS101",
    "projectId": "project2",
    "tags": ["updated", "important"]
  }
}
```

---

## GET /api/files/:id/peers

Get list of peers currently hosting/sharing a file.

**Authentication:** Optional

**Path Parameters:**
- `id`: Integer, file ID

**Query Parameters:**
- `includeOffline` (optional): Boolean, include offline peers (default: false)

**Response (200 OK):**
```json
{
  "fileId": 123,
  "peers": [
    {
      "peerId": "peer-abc123",
      "userId": 1,
      "userName": "john@example.com",
      "online": true,
      "lastSeen": "2024-03-04T15:30:00Z",
      "signalAvailable": true
    },
    {
      "peerId": "peer-def456",
      "userId": 2,
      "userName": "jane@example.com",
      "online": false,
      "lastSeen": "2024-03-04T14:00:00Z",
      "signalAvailable": false
    }
  ],
  "online_count": 1,
  "total_count": 2
}
```

---

## POST /api/files/peers/availability

Check file availability across multiple peers (batch operation).

**Authentication:** Required (Session Cookie)

**Request Body:**
```json
{
  "fileIds": [123, 124, 125]
}
```

**Response (200 OK):**
```json
{
  "availability": {
    "123": {
      "available": true,
      "onlinePeers": 2,
      "totalPeers": 3,
      "fastest": {
        "peerId": "peer-abc123",
        "latency": 45
      }
    },
    "124": {
      "available": true,
      "onlinePeers": 1,
      "totalPeers": 2
    },
    "125": {
      "available": false,
      "onlinePeers": 0,
      "totalPeers": 0
    }
  }
}
```

---

# Groups Endpoints

## POST /api/groups

Create a new group.

**Authentication:** Required (Session Cookie)

**Request Body:**
```json
{
  "name": "CS101 Study Group",
  "description": "Group for collaborative CS101 coursework",
  "privacy": "private"
}
```

**Fields:**
- `name` (required): String, 3-255 characters
- `description` (optional): String, 0-1000 characters
- `privacy` (optional): "private" (default) or "public"

**Response (201 Created):**
```json
{
  "groupId": 5,
  "name": "CS101 Study Group",
  "description": "Group for collaborative CS101 coursework",
  "privacy": "private",
  "owner_id": 1,
  "owner_name": "John Doe",
  "created_at": "2024-03-04T16:00:00Z"
}
```

**Error (400 Bad Request):**
```json
{
  "error": "Group name is required and must be 3-255 characters"
}
```

---

## GET /api/groups

List all groups (paginated).

**Authentication:** Optional

**Query Parameters:**
- `limit` (optional): Integer, max results (default: 50)
- `offset` (optional): Integer, pagination offset
- `privacy` (optional): "private" or "public"
- `search` (optional): String, search group name

**Response (200 OK):**
```json
{
  "groups": [
    {
      "id": 5,
      "name": "CS101 Study Group",
      "description": "Group for collaborative CS101 coursework",
      "privacy": "private",
      "owner_id": 1,
      "owner_name": "John Doe",
      "members_count": 5,
      "files_count": 12,
      "created_at": "2024-03-04T16:00:00Z"
    }
  ],
  "total": 25,
  "limit": 50,
  "offset": 0
}
```

---

## GET /api/groups/discover

Discover public groups.

**Authentication:** Optional

**Query Parameters:**
- `limit` (optional): Integer, max results
- `offset` (optional): Integer, pagination offset
- `search` (optional): String, search term
- `sortBy` (optional): "members_count", "created_at", "name"

**Response (200 OK):**
```json
{
  "groups": [
    {
      "id": 5,
      "name": "CS101 Study Group",
      "description": "Group for collaborative CS101 coursework",
      "privacy": "public",
      "owner_name": "John Doe",
      "members_count": 5,
      "created_at": "2024-03-04T16:00:00Z"
    }
  ],
  "total": 10
}
```

---

## GET /api/groups/:groupId

Get group details.

**Authentication:** Optional (more details if authenticated member)

**Path Parameters:**
- `groupId`: Integer, group ID

**Response (200 OK):**
```json
{
  "group": {
    "id": 5,
    "name": "CS101 Study Group",
    "description": "Group for collaborative CS101 coursework",
    "privacy": "private",
    "owner_id": 1,
    "owner_name": "John Doe",
    "members_count": 5,
    "files_count": 12,
    "created_at": "2024-03-04T16:00:00Z",
    "updated_at": "2024-03-04T16:00:00Z"
  }
}
```

**Response (200 OK - If authenticated member):**
```json
{
  "group": {
    "id": 5,
    "name": "CS101 Study Group",
    "description": "Group for collaborative CS101 coursework",
    "privacy": "private",
    "owner_id": 1,
    "owner_name": "John Doe",
    "members_count": 5,
    "files_count": 12,
    "created_at": "2024-03-04T16:00:00Z",
    "updated_at": "2024-03-04T16:00:00Z"
  },
  "myRole": "student",
  "myPermissions": {
    "can_view": true,
    "can_upload": false,
    "can_delete_file": false,
    "can_manage_members": false,
    "can_invite": false,
    "can_delete_group": false
  }
}
```

**Error (404 Not Found):**
```json
{
  "error": "Group not found"
}
```

---

## GET /api/groups/:groupId/members

List group members.

**Authentication:** Optional (limited info if not member)

**Path Parameters:**
- `groupId`: Integer, group ID

**Query Parameters:**
- `limit` (optional): Integer, max results
- `offset` (optional): Integer, pagination offset
- `role` (optional): Filter by role (owner, instructor, ta, student)

**Response (200 OK):**
```json
{
  "groupId": 5,
  "members": [
    {
      "userId": 1,
      "email": "john@example.com",
      "full_name": "John Doe",
      "role": "owner",
      "joined_at": "2024-03-04T16:00:00Z"
    },
    {
      "userId": 2,
      "email": "jane@example.com",
      "full_name": "Jane Smith",
      "role": "instructor",
      "joined_at": "2024-03-04T16:05:00Z"
    },
    {
      "userId": 3,
      "email": "bob@example.com",
      "full_name": "Bob Johnson",
      "role": "student",
      "joined_at": "2024-03-04T17:00:00Z"
    }
  ],
  "total": 5
}
```

---

## GET /api/groups/:groupId/files

List files in a group.

**Authentication:** Optional (only public files if not member)

**Path Parameters:**
- `groupId`: Integer, group ID

**Query Parameters:**
- `limit` (optional): Integer, max results (default: 50)
- `offset` (optional): Integer, pagination offset
- `tag` (optional): Filter by tag
- `sortBy` (optional): "created_at", "updated_at", "name"

**Response (200 OK):**
```json
{
  "groupId": 5,
  "groupName": "CS101 Study Group",
  "files": [
    {
      "id": 123,
      "filename": "lecture1.pdf",
      "size": 1024000,
      "tags": ["lecture"],
      "uploaded_by": "john@example.com",
      "created_at": "2024-03-04T16:00:00Z"
    },
    {
      "id": 124,
      "filename": "project.docx",
      "size": 512000,
      "tags": ["project"],
      "uploaded_by": "jane@example.com",
      "created_at": "2024-03-04T16:30:00Z"
    }
  ],
  "total": 12
}
```

---

## POST /api/groups/:groupId/invite

Invite user to group by email.

**Authentication:** Required (Session Cookie)

**Path Parameters:**
- `groupId`: Integer, group ID

**Request Body:**
```json
{
  "email": "newuser@example.com"
}
```

**Permissions:**
- User must have "can_invite" permission in group

**Response (200 OK):**
```json
{
  "success": true,
  "inviteToken": "inv_550e8400e29b41d4a716446655440000",
  "inviteUrl": "https://study-share.app/groups/invite?token=inv_550e8400e29b41d4a716446655440000",
  "expiresAt": "2024-03-11T16:00:00Z"
}
```

**Error (403 Forbidden):**
```json
{
  "error": "You don't have permission to invite members"
}
```

**Error (400 Bad Request):**
```json
{
  "error": "User is already a member of this group"
}
```

---

## GET /api/groups/invitations/accept

Accept group invitation (via token).

**Authentication:** Required (Session Cookie)

**Query Parameters:**
- `token` (required): String, invitation token

**Response (200 OK):**
```json
{
  "success": true,
  "groupId": 5,
  "groupName": "CS101 Study Group",
  "message": "You have successfully joined the group"
}
```

**Error (400 Bad Request):**
```json
{
  "error": "Invalid or expired invitation token"
}
```

**Error (409 Conflict):**
```json
{
  "error": "You are already a member of this group"
}
```

---

## POST /api/groups/:groupId/join

Join a public group.

**Authentication:** Required (Session Cookie)

**Path Parameters:**
- `groupId`: Integer, group ID

**Response (200 OK):**
```json
{
  "success": true,
  "groupId": 5,
  "message": "Successfully joined the group"
}
```

**Error (404 Not Found):**
```json
{
  "error": "Group not found or is private"
}
```

**Error (409 Conflict):**
```json
{
  "error": "You are already a member of this group"
}
```

---

## POST /api/groups/:groupId/leave

Leave a group.

**Authentication:** Required (Session Cookie)

**Path Parameters:**
- `groupId`: Integer, group ID

**Response (200 OK):**
```json
{
  "success": true,
  "message": "You have left the group"
}
```

**Error (400 Bad Request):**
```json
{
  "error": "Group owner cannot leave without transferring ownership"
}
```

---

## PATCH /api/groups/:groupId/members/:memberId

Update member role.

**Authentication:** Required (Session Cookie)

**Path Parameters:**
- `groupId`: Integer, group ID
- `memberId`: Integer, user ID

**Request Body:**
```json
{
  "role": "instructor"
}
```

**Roles Available:**
- "owner" - Full control (only one per group)
- "instructor" - Can manage files and members
- "ta" - Can manage files and members
- "student" - Read-only access

**Permissions:**
- User must be group owner

**Response (200 OK):**
```json
{
  "success": true,
  "userId": 3,
  "newRole": "instructor"
}
```

**Error (403 Forbidden):**
```json
{
  "error": "Only group owner can change member roles"
}
```

---

## DELETE /api/groups/:groupId/members/:memberId

Remove member from group.

**Authentication:** Required (Session Cookie)

**Path Parameters:**
- `groupId`: Integer, group ID
- `memberId`: Integer, user ID

**Permissions:**
- User must be group owner or admin

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Member removed from group"
}
```

---

## POST /api/groups/:groupId/transfer-ownership

Transfer group ownership to another member.

**Authentication:** Required (Session Cookie)

**Path Parameters:**
- `groupId`: Integer, group ID

**Request Body:**
```json
{
  "newOwnerId": 5
}
```

**Permissions:**
- User must be current group owner

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Ownership transferred successfully",
  "newOwnerId": 5,
  "newOwnerName": "Jane Smith"
}
```

**Error (400 Bad Request):**
```json
{
  "error": "New owner must be a member of the group"
}
```

---

## DELETE /api/groups/:groupId

Delete a group permanently.

**Authentication:** Required (Session Cookie)

**Path Parameters:**
- `groupId`: Integer, group ID

**Permissions:**
- User must be group owner

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Group deleted successfully"
}
```

**Error (403 Forbidden):**
```json
{
  "error": "Only group owner can delete the group"
}
```

---

## GET /api/groups/:groupId/permissions/me

Get current user's permissions in group.

**Authentication:** Required (Session Cookie)

**Path Parameters:**
- `groupId`: Integer, group ID

**Response (200 OK):**
```json
{
  "userId": 3,
  "groupId": 5,
  "role": "student",
  "permissions": {
    "can_view": true,
    "can_upload": false,
    "can_overwrite": false,
    "can_delete_file": false,
    "can_manage_members": false,
    "can_invite": false,
    "can_delete_group": false
  }
}
```

---

## GET /api/groups/permissions/defaults/role/:role

Get default permissions for a role.

**Authentication:** Optional

**Path Parameters:**
- `role`: String (owner, instructor, ta, student)

**Response (200 OK):**
```json
{
  "role": "student",
  "permissions": {
    "can_view": true,
    "can_upload": false,
    "can_overwrite": false,
    "can_delete_file": false,
    "can_manage_members": false,
    "can_invite": false,
    "can_delete_group": false
  }
}
```

---

# Peers Endpoints

## POST /api/peers/register

Register a peer instance (desktop/mobile client).

**Authentication:** Required (Session Cookie)

**Request Body:**
```json
{
  "peerId": "peer-abc123uuid",
  "userAgent": "Electron 30.0.1",
  "platform": "darwin"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "peerId": "peer-abc123uuid",
  "userId": 1,
  "registeredAt": "2024-03-04T16:30:00Z",
  "ttl": 3600
}
```

---

## POST /api/peers/:peerId/heartbeat

Update peer heartbeat (keep-alive).

**Authentication:** Optional

**Path Parameters:**
- `peerId`: String, peer identifier

**Request Body:**
```json
{
  "timestamp": 1709595000000,
  "files": [123, 124, 125]
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "peerId": "peer-abc123uuid",
  "lastSeen": "2024-03-04T16:35:00Z",
  "filesCount": 3
}
```

---

## POST /api/peers/:peerId/offline

Mark peer as offline.

**Authentication:** Optional

**Path Parameters:**
- `peerId`: String, peer identifier

**Response (200 OK):**
```json
{
  "success": true,
  "peerId": "peer-abc123uuid",
  "status": "offline"
}
```

---

## POST /api/peers/:peerId/files/:fileId

Add file to peer's inventory.

**Authentication:** Optional

**Path Parameters:**
- `peerId`: String, peer identifier
- `fileId`: Integer, file ID

**Request Body:**
```json
{
  "fileName": "document.pdf",
  "fileSize": 1024000,
  "timestamp": 1709595000000
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "peerId": "peer-abc123uuid",
  "fileId": 123
}
```

---

## DELETE /api/peers/:peerId/files/:fileId

Remove file from peer's inventory.

**Authentication:** Optional

**Path Parameters:**
- `peerId`: String, peer identifier
- `fileId`: Integer, file ID

**Response (200 OK):**
```json
{
  "success": true,
  "removed": true
}
```

---

## GET /api/peers

Get all online peers.

**Authentication:** Optional

**Query Parameters:**
- `limit` (optional): Integer, max results
- `offset` (optional): Integer, pagination offset

**Response (200 OK):**
```json
{
  "peers": [
    {
      "peerId": "peer-abc123",
      "userId": 1,
      "userName": "john@example.com",
      "online": true,
      "lastSeen": "2024-03-04T16:35:00Z",
      "filesCount": 15,
      "platform": "darwin"
    }
  ],
  "total": 5,
  "online_count": 4
}
```

---

## GET /api/peers/my-peers

Get current user's peers.

**Authentication:** Required (Session Cookie)

**Response (200 OK):**
```json
{
  "peers": [
    {
      "peerId": "peer-abc123",
      "online": true,
      "lastSeen": "2024-03-04T16:35:00Z",
      "filesCount": 15,
      "platform": "darwin"
    },
    {
      "peerId": "peer-def456",
      "online": false,
      "lastSeen": "2024-03-04T15:00:00Z",
      "filesCount": 10,
      "platform": "linux"
    }
  ],
  "total": 2,
  "online_count": 1
}
```

---

## GET /api/peers/:peerId/files

Get files from a peer.

**Authentication:** Optional

**Path Parameters:**
- `peerId`: String, peer identifier

**Query Parameters:**
- `limit` (optional): Integer, max results
- `offset` (optional): Integer, pagination offset

**Response (200 OK):**
```json
{
  "peerId": "peer-abc123",
  "files": [
    {
      "fileId": 123,
      "fileName": "document.pdf",
      "fileSize": 1024000,
      "available": true
    }
  ],
  "total": 15
}
```

---

## POST /api/peers/inventory/search

Search peer-announced file inventory.

**Authentication:** Required (Session Cookie)

**Request Body:**
```json
{
  "query": "lecture",
  "limit": 50,
  "offset": 0
}
```

**Response (200 OK):**
```json
{
  "results": [
    {
      "fileId": 123,
      "fileName": "lecture1.pdf",
      "fileSize": 1024000,
      "peers": [
        {
          "peerId": "peer-abc123",
          "online": true,
          "latency": 45
        }
      ]
    }
  ],
  "total": 5
}
```

---

## POST /api/peers/access-check

Validate peer access rights for a file.

**Authentication:** Required (Session Cookie)

**Request Body:**
```json
{
  "peerId": "peer-def456",
  "fileId": 123,
  "accessType": "download"
}
```

**Response (200 OK):**
```json
{
  "allowed": true,
  "fileId": 123,
  "peerId": "peer-def456",
  "accessType": "download"
}
```

**Response (403 Forbidden):**
```json
{
  "allowed": false,
  "error": "You don't have permission to access this file"
}
```

---

## POST /api/peers/:peerId/inventory

Replace peer's entire file inventory.

**Authentication:** Required (Session Cookie)

**Path Parameters:**
- `peerId`: String, peer identifier

**Request Body:**
```json
{
  "files": [
    {
      "fileId": 123,
      "fileName": "document.pdf",
      "fileSize": 1024000
    },
    {
      "fileId": 124,
      "fileName": "project.docx",
      "fileSize": 512000
    }
  ]
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "peerId": "peer-abc123",
  "filesCount": 2
}
```

---

# Sessions Endpoints

## POST /api/sessions

Create or update a collaborative session.

**Authentication:** Required (Session Cookie)

**Request Body:**
```json
{
  "roomId": "file_123",
  "roomName": "document.pdf",
  "userName": "John Doe",
  "userColor": "#FF5733",
  "activity": "editing"
}
```

**Response (201 Created/200 OK):**
```json
{
  "success": true,
  "roomId": "file_123",
  "roomName": "document.pdf",
  "sessionId": "sess_123",
  "participants": [
    {
      "userId": 1,
      "userName": "John Doe",
      "userColor": "#FF5733",
      "joinedAt": "2024-03-04T16:40:00Z",
      "lastActivity": "2024-03-04T16:40:00Z"
    }
  ]
}
```

---

## GET /api/sessions

Get current user's sessions.

**Authentication:** Required (Session Cookie)

**Response (200 OK):**
```json
{
  "sessions": [
    {
      "roomId": "file_123",
      "roomName": "document.pdf",
      "participantsCount": 3,
      "joinedAt": "2024-03-04T16:40:00Z",
      "lastActivity": "2024-03-04T16:45:00Z"
    }
  ],
  "total": 1
}
```

---

## GET /api/sessions/my-sessions

Get current user's sessions (alternative endpoint).

**Authentication:** Required (Session Cookie)

**Response (200 OK):**
```json
{
  "sessions": [
    {
      "roomId": "file_123",
      "roomName": "document.pdf",
      "participantsCount": 3,
      "joinedAt": "2024-03-04T16:40:00Z"
    }
  ],
  "total": 1
}
```

---

## GET /api/sessions/room/:roomId

Get participants in a room.

**Authentication:** Required (Session Cookie)

**Path Parameters:**
- `roomId`: String, room identifier

**Response (200 OK):**
```json
{
  "roomId": "file_123",
  "roomName": "document.pdf",
  "participants": [
    {
      "userId": 1,
      "userName": "John Doe",
      "userColor": "#FF5733",
      "joinedAt": "2024-03-04T16:40:00Z",
      "lastActivity": "2024-03-04T16:45:00Z"
    },
    {
      "userId": 2,
      "userName": "Jane Smith",
      "userColor": "#33FF57",
      "joinedAt": "2024-03-04T16:42:00Z",
      "lastActivity": "2024-03-04T16:45:00Z"
    }
  ],
  "totalParticipants": 2
}
```

---

## POST /api/sessions/:roomId/activity

Update session activity (heartbeat).

**Authentication:** Required (Session Cookie)

**Path Parameters:**
- `roomId`: String, room identifier

**Request Body:**
```json
{
  "activity": "editing",
  "timestamp": 1709595000000
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "roomId": "file_123",
  "activity": "editing"
}
```

---

## DELETE /api/sessions/:roomId

End a collaborative session.

**Authentication:** Required (Session Cookie)

**Path Parameters:**
- `roomId`: String, room identifier

**Response (200 OK):**
```json
{
  "success": true,
  "roomId": "file_123",
  "message": "Session ended"
}
```

---

## GET /api/sessions/stats

Get room statistics for current user.

**Authentication:** Required (Session Cookie)

**Response (200 OK):**
```json
{
  "stats": {
    "activeRooms": 1,
    "totalSessions": 5,
    "averageParticipants": 2.4,
    "totalEditingTime": 14400000
  }
}
```

---

# Signaling Endpoints

## POST /api/signaling

Send a generic signaling message.

**Authentication:** Required (Session Cookie)

**Request Body:**
```json
{
  "type": "signal",
  "from": "peer-abc123",
  "to": "peer-def456",
  "data": {
    "subtype": "offer",
    "sdp": "v=0\r\no=- ..."
  }
}
```

**Message Types:**
- "signal" - SDP offer/answer
- "ice-candidate" - ICE candidate for NAT traversal
- "keep-alive" - Connection keep-alive

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Signaling message queued"
}
```

**Error (400 Bad Request):**
```json
{
  "error": "Missing required fields: type, to, data"
}
```

---

## GET /api/signaling/messages/:peerId

Retrieve queued signaling messages for a peer.

**Authentication:** Required (Session Cookie)

**Path Parameters:**
- `peerId`: String, peer identifier

**Response (200 OK):**
```json
{
  "peerId": "peer-abc123",
  "messages": [
    {
      "type": "signal",
      "from": "peer-def456",
      "data": {
        "subtype": "offer",
        "sdp": "v=0\r\no=- ..."
      },
      "timestamp": 1709595000000
    }
  ],
  "count": 1
}
```

---

## POST /api/signaling/ice-candidate

Send ICE candidate for NAT traversal.

**Authentication:** Required (Session Cookie)

**Request Body:**
```json
{
  "toPeerId": "peer-def456",
  "candidate": {
    "candidate": "candidate:...",
    "sdpMLineIndex": 0,
    "sdpMid": "0"
  }
}
```

**Response (200 OK):**
```json
{
  "success": true
}
```

---

## POST /api/signaling/offer

Send WebRTC SDP offer to establish connection.

**Authentication:** Required (Session Cookie)

**Request Body:**
```json
{
  "toPeerId": "peer-def456",
  "offer": {
    "type": "offer",
    "sdp": "v=0\r\no=- 123456789 ..."
  }
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "queued": true
}
```

---

## POST /api/signaling/answer

Send WebRTC SDP answer to complete connection.

**Authentication:** Required (Session Cookie)

**Request Body:**
```json
{
  "toPeerId": "peer-def456",
  "answer": {
    "type": "answer",
    "sdp": "v=0\r\no=- 987654321 ..."
  }
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "queued": true
}
```

---

## POST /api/signaling/keep-alive

Keep signaling connection alive.

**Authentication:** Required (Session Cookie)

**Request Body:**
```json
{
  "peerId": "peer-abc123"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "timestamp": 1709595000000
}
```

---

# Utility Endpoints

## GET /api/health

Health check endpoint (no authentication required).

**Authentication:** None

**Response (200 OK):**
```json
{
  "ok": true,
  "timestamp": "2024-03-04T16:50:00Z"
}
```

---

## POST /api/groups/ping

Ping group service to verify connectivity.

**Authentication:** Optional

**Response (200 OK):**
```json
{
  "ok": true,
  "service": "groups",
  "timestamp": "2024-03-04T16:50:00Z"
}
```

---

# Common Response Patterns

## Error Responses

All errors follow this pattern:

**400 Bad Request:**
```json
{
  "error": "Invalid input or validation error"
}
```

**401 Unauthorized:**
```json
{
  "error": "Authentication required or session expired"
}
```

**403 Forbidden:**
```json
{
  "error": "You don't have permission to perform this action"
}
```

**404 Not Found:**
```json
{
  "error": "Resource not found"
}
```

**409 Conflict:**
```json
{
  "error": "Resource already exists or state conflict"
}
```

**500 Internal Server Error:**
```json
{
  "error": "Unexpected server error"
}
```

---

# Rate Limiting

Rate limiting is implemented at the application level:

- **Authentication endpoints**: 5 requests per minute per IP
- **File operations**: 30 requests per minute per user
- **Search operations**: 20 requests per minute per user
- **Signaling**: No limit (critical for WebRTC)

Rate limit headers are included in responses:
```
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 45
X-RateLimit-Reset: 1709595060
```

---

# Authentication & Cookies

## Session Cookies

After successful login/MFA:
```
Set-Cookie: connect.sid=<session-id>; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=43200
```

**Cookie Properties:**
- `HttpOnly`: Cannot be accessed via JavaScript (XSS protection)
- `Secure`: Only sent over HTTPS
- `SameSite=None`: Allow cross-origin cookies
- `Max-Age=43200`: 12 hours (configurable)

## Authentication Flow

1. User registers → Verification code sent → User verifies → User can login
2. User logs in → MFA code sent (if enabled) → User verifies MFA → Session created
3. Session cookie sent in `Set-Cookie` header
4. All authenticated requests include session cookie
5. Session data stored in PostgreSQL (persist across server restarts)
6. Session expires after 12 hours of inactivity

---

# CORS Configuration

CORS is configured with whitelist of allowed origins:

**Allowed Origins (Default):**
- http://localhost:5173 (dev frontend)
- http://localhost:5174 (dev frontend alt)
- https://study-share.app (production)

**Configurable via:**
```env
FRONTEND_ORIGINS=https://example.com,https://another.com
```

**Allowed Methods:**
- GET, POST, PUT, PATCH, DELETE, OPTIONS

**Allowed Headers:**
- Content-Type, Authorization, Cookie

---

# API Versioning

Currently on **API v1** (implicit). Future versions would use:
```
GET /api/v2/files
```

---

# Webhooks & Real-Time

This API does NOT implement webhooks. Real-time features use:

1. **WebRTC Data Channels** - Peer-to-peer, direct communication
2. **Yjs CRDT** - Conflict-free collaborative editing
3. **Polling** - Client polls signaling endpoint for messages
4. **Custom Events** - Frontend dispatches custom events for state updates

---

# Error Handling Best Practices

When consuming this API:

1. Always check HTTP status code first
2. Parse `error` field for user-friendly messages
3. Handle 401/403 by redirecting to login
4. Implement exponential backoff for 5xx errors
5. Store session cookies automatically (browsers do this)
6. Validate input before sending to API
7. Don't log sensitive data (passwords, tokens)

---

# Testing Endpoints

Use these commands to test the API:

```bash
# Health check
curl http://localhost:4000/api/health

# Register
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "TestPass123!"
  }'

# Login
curl -X POST http://localhost:4000/api/auth/login \
  -c cookies.txt \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPass123!"
  }'

# Check session
curl http://localhost:4000/api/auth/me \
  -b cookies.txt

# Upload file
curl -X POST http://localhost:4000/api/files/upload \
  -b cookies.txt \
  -F "file=@document.pdf" \
  -F "tags=test"
```

---

## Summary

This API provides comprehensive endpoints for:
- User authentication and authorization
- File management and encryption
- Group collaboration and permissions
- Peer discovery and inventory
- Real-time collaborative sessions
- WebRTC signaling

All endpoints follow RESTful principles with proper status codes, error handling, and security measures.

**Last Updated:** March 4, 2024
**API Version:** 1.0
**Environment:** Production & Development
