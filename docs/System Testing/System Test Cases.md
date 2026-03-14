# System Test Cases
**Project:** Compile and Conquer (StudyShare)
**Phase:** Phase 5 – System Testing
**Date:** March 9, 2026
**Test Environment:** Production — https://study-share.app
**Execution Method:** Manual — no programming required

---

## Automated API Testing (Pre-existing)

Before the manual system tests below, the backend API has been tested using an automated Jest/Supertest suite located in `src/prototypes/backend/tests/`. These tests run against mocked dependencies and validate the service and controller layers in isolation.

| Test File | Type | Count | What It Tests |
|---|---|---|---|
| `auth.validators.test.js` | Unit | 95 | Email, name, and password input validation |
| `passwordPolicy.test.js` | Unit | 45 | Password strength rules and edge cases |
| `auth.service.test.js` | Unit | 120+ | Registration, login, MFA, and verification flows |
| `sessions.integration.test.js` | Integration | 95+ | All 6 session endpoints: auth, permissions, errors, edge cases |
| `peers.integration.test.js` | Integration | 60+ | All 11 peer endpoints: registration, heartbeat, inventory, access control, lifecycle |
| `external-dependencies.test.js` | Unit | — | Email and DB service mocking |

**Total: 415+ automated tests. Run with:** `cd src/prototypes/backend && npm test`

The manual test cases (TC-01 to TC-15) below complement these automated tests by validating the full end-to-end system on the deployed production environment.

---

## TC-01: User Login Without MFA

**Title:** Successful login with valid credentials (MFA disabled)

**Pre-conditions:**
- https://study-share.app is accessible
- Seeded test account exists: `test@example.com` / `password123` (MFA disabled)

**Steps:**
1. Open https://study-share.app in a browser
2. Navigate to the Login page
3. Enter email: `test@example.com`
4. Enter password: `password123`
5. Click Submit

**Expected Result:** User is authenticated and redirected to the main dashboard. No MFA prompt is shown.

**Actual Result:** User is authenticated and redirected to the main dashboard. No MFA prompt is shown.

---

## TC-02: User Login with Invalid Credentials

**Title:** Login rejected with wrong password

**Pre-conditions:**
- https://study-share.app is accessible

**Steps:**
1. Open https://study-share.app and go to the Login page
2. Enter email: `test@example.com`
3. Enter password: `wrongpassword`
4. Click Submit

**Expected Result:** Login is rejected. An error message is displayed (e.g., "Invalid credentials"). User is not redirected to the dashboard.

**Actual Result:** Login is rejected. An error message is displayed, in this case "Invalid credentials". User is not redirected to the dashboard.

---

## TC-03: User Registration

**Title:** New user can register an account

**Pre-conditions:**
- https://study-share.app is accessible
- The email address being registered does not already exist

**Steps:**
1. Open https://study-share.app and navigate to the Register / Sign Up page
2. Enter a full name, a unique email address, and a password
3. Submit the registration form
4. Complete any email verification step if prompted

**Expected Result:** Account is created successfully. User is either logged in automatically or prompted to verify their email. A new user record is created in the system.

**Actual Result:** Account is created successfully. User is prompted to verify their email. After doing so, the account is verified.
---

## TC-04: User Login with MFA

**Title:** Successful login with valid credentials and MFA email code

**Pre-conditions:**
- https://study-share.app is accessible
- A user account exists with MFA enabled
- Tester has access to the user's email inbox

**Steps:**
1. Open https://study-share.app and go to the Login page
2. Enter valid email and password for an MFA-enabled account
3. Click Submit
4. Open the email inbox and retrieve the MFA verification code
5. Enter the code on the MFA verification screen
6. Click Verify

**Expected Result:** User is authenticated and redirected to the dashboard after entering the correct MFA code.

**Actual Result:** User is authenticated and redirected to the dashboard after entering the correct MFA code.

---

## TC-05: File Upload

**Title:** Authenticated user can upload a file

**Pre-conditions:**
- https://study-share.app is accessible
- User is logged in (TC-01 passed)
- A test file is available locally (e.g., a small PDF or TXT file)

**Steps:**
1. Log in and navigate to the file upload section
2. Select a local file using the file picker
3. Submit / upload the file
4. Wait for the upload confirmation message

**Expected Result:** File uploads successfully and appears in the user's file list.

**Actual Result:** File uploads successfully and appears in the user's file list. Drag and drop functionality not working even though UI hints at it being possible.

---

## TC-06: File Download

**Title:** Authenticated user can download a previously uploaded file

**Pre-conditions:**
- https://study-share.app is accessible
- User is logged in
- At least one file has been uploaded (TC-05 passed)

**Steps:**
1. Navigate to the user's file list
2. Select an uploaded file
3. Click Download
4. Save and open the file locally

**Expected Result:** File downloads successfully and its contents match the original uploaded file (not corrupted or garbled).

**Actual Result:** File downloads successfully and its contents match the original uploaded file (not corrupted or garbled).

---

## TC-07: Group Creation

**Title:** Authenticated user can create a new group

**Pre-conditions:**
- https://study-share.app is accessible
- User is logged in

**Steps:**
1. Navigate to the Groups section
2. Click "Create Group" or equivalent
3. Enter a group name
4. Set visibility to Public
5. Submit the form

**Expected Result:** Group is created and appears in the groups list. The creator is automatically assigned as the group owner.

**Actual Result:** Group is created and appears in the groups list. The creator is automatically assigned as the group owner.

---

## TC-08: Group Member Invite and Join (Email)

**Title:** Group owner can invite another user via email, and that user can join the group

**Pre-conditions:**
- https://study-share.app is accessible
- Two user accounts exist (User A and User B, each with a real accessible email inbox)
- A group has been created by User A (TC-07 passed)

**Steps:**
1. Log in as User A (group owner)
2. Navigate to the group and open member management
3. Enter User B's email address and send the invite
4. Open User B's email inbox and find the StudyShare invite email
5. Click the invite link in the email
6. Log in as User B if not already logged in
7. Confirm/accept the invitation on the invite acceptance page

**Expected Result:** User B successfully joins the group and appears in the group's member list with the correct role. The invite link is single-use and expires after acceptance.

**Actual Result:** User B successfully joins the group and appears in the group's member list with the correct role. A defect is that if the users share the same name, they aren't listed as separate members. Also the invite doesn't redirect the user to the group or site at all, but they do join the group. 

---

## TC-09: File Sharing within a Group

**Title:** Group member can share a file with the group and other members can view it

**Pre-conditions:**
- https://study-share.app is accessible
- User is logged in and is a member of a group (TC-08 passed)
- User has uploaded a file (TC-05 passed)

**Steps:**
1. Navigate to the group
2. Share an existing uploaded file with the group (or upload directly to the group)
3. Log out and log in as another group member (User B)
4. Navigate to the same group
5. Locate and view the shared file

**Expected Result:** The shared file is visible to other group members. Users outside the group cannot access the file.

**Actual Result:** The shared file is visible to other group members. Users outside the group cannot access the file. Users can download the files uploaded to the group.

---

## TC-10: Peer-to-Peer Collaboration Session (WebRTC)

**Title:** Two users can establish a peer-to-peer WebRTC collaboration session

**Pre-conditions:**
- https://study-share.app is accessible
- Two browser windows open (or two devices), each logged in as a different user
- Both users are members of the same group

**Steps:**
1. Open Browser Window A — log in as User A
2. Open Browser Window B — log in as User B
3. User A initiates a collaboration session
4. User B joins the same session
5. Verify both users can see each other's presence or shared content in real time

**Expected Result:** A WebRTC peer connection is established. Both users can interact within the session in real time.

**Actual Result:** Both users can interact within the session in real time.

---

## TC-11: Unauthenticated API Access Rejected

**Title:** Protected API endpoints return 401 for unauthenticated requests

**Pre-conditions:**
- Postman installed
- https://study-share.app is accessible

**Steps:**
1. Open Postman
2. Send `GET https://study-share.app/api/files` with no cookies or auth headers
3. Send `GET https://study-share.app/api/groups` with no cookies or auth headers

**Expected Result:** Both requests return HTTP 401 Unauthorized. No data is returned.

**Actual Result:** Both requests return HTTP 401 Unauthorized. No data is returned.

---

## TC-12: Logout and Session Invalidation

**Title:** Authenticated user can log out and session is invalidated

**Pre-conditions:**
- https://study-share.app is accessible
- User is logged in

**Steps:**
1. While logged in, click the Logout button
2. Attempt to navigate directly to a protected page via URL (e.g., the dashboard or file list)
3. Optionally use Postman to send a request with the old session cookie

**Expected Result:** User is redirected to the login page after logout. Attempting to access protected routes redirects to login. The session is invalidated on the server.

**Actual Result:** User was redirected to the home page after logout. Logged out user can't access protected routes. The session is invalidated on the server.

---

## TC-13: File Deletion and Ownership Enforcement

**Title:** File owner can delete their own file; non-owners cannot

**Pre-conditions:**
- https://study-share.app is accessible
- User A is logged in and has uploaded at least one file (TC-05 passed)
- User B is logged in with a separate account

**Steps:**
1. Log in as User A
2. Navigate to the file list and locate an uploaded file
3. Click Delete on the file and confirm the action
4. Verify the file no longer appears in the file list
5. Note the file ID from the URL or Postman before deletion
6. Log in as User B and send `DELETE https://study-share.app/api/files/:id` in Postman using User B's session cookie

**Expected Result:** Step 3 — file deleted successfully for User A. Step 6 — request rejected with 403 or 401. User B cannot delete files they do not own.

**Actual Result:** Step 3 — file deleted successfully for User A. Step 6 — request rejected with 403 or 401. User B cannot delete files they do not own.

---

## TC-14: Public Group Discovery and Join

**Title:** Any authenticated user can discover and join a public group without an invite

**Pre-conditions:**
- https://study-share.app is accessible
- User A has created a public group (TC-07 passed)
- User B is logged in and is not a member of the group

**Steps:**
1. Log in as User B
2. Navigate to the group discovery / browse groups page
3. Find User A's public group in the list
4. Click Join (no invite link required)
5. Verify User B now appears as a member of the group

**Expected Result:** User B successfully joins the public group. The group appears in User B's group list with the appropriate default role.

**Actual Result:** User B successfully joins the public group. The group appears in User B's group list with the appropriate default role.

---

## TC-15: Collaborative Editor (Real-Time Co-Editing)

**Title:** Two users in the same group can collaboratively edit a document in real time

**Pre-conditions:**
- https://study-share.app is accessible
- Two browser windows open, each logged in as a different user (User A and User B)
- Both users are members of the same group

**Steps:**
1. User A opens the collaborative editor for a shared document/session
2. User B opens the same document/session in a separate browser window
3. User A types text into the editor
4. Observe User B's window for real-time updates
5. User B types additional text
6. Observe User A's window for real-time updates

**Expected Result:** Edits made by either user appear in the other user's editor in real time without a page refresh. Both users see a consistent merged view of the document.

**Actual Result:** Edits made by either user appear in the other user's editor in real time without a page refresh. Both users see a consistent merged view of the document.
