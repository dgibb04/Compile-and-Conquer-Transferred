# Compile & Conquer - Sprint 2 Product Increment

## Increment Name
**Sprint 2: Hybrid P2P & Metadata Enhanced Collaboration**

This increment bridges the gap between the Sprint 1 prototype and the target hybrid architecture. It introduces a fully operational peer-to-peer file transfer pipeline with server fallback, local SQLite caching for offline resilience, and a metadata search system.

---

### Public URL:
*   The app is deployed at `https://study-share.app`.
    - This uses docker compose on a Digital Ocean VM to orchestrate the services (also uses nginx)
    - This has the core features, but some of the sprint 2 updates haven't to be tested in production, so there might be some bugs still (especially with how peer networking can change a lot between local and over internet).
        - We plan to address this during the testing phase in the coming weeks.
    - For the local deployment instructions with the updates from sprint 2, see below under 'Deployment & Setup'.
    

## Core User Journey & End-to-End Flow

### Scenario: Collaborative Study Session with P2P File Sharing

1.  **Upload & Tagging**:
    *   **Student A** logs into the desktop app (Electron).
    *   They upload a large dataset for their group project, adding tags: `#SE3350`, `#ProjectData`, `#Sprint2`.
    *   **System Action**: The file is stored immediately in Student A's local SQLite cache. Metadata (tags, filename, size) is sent to the central server, but the heavy file content remains primarily on the peer to save server bandwidth.

2.  **Discovery & Search**:
    *   **Student B** (in the library) uses the new Search bar to look for `#ProjectData`.
    *   **System Action**: The backend searches the new `file_tags` and metadata tables and returns the result, indicating that "Student A" has the file.

3.  **Hybrid Retrieval (The "Smart" Download)**:
    *   **Student B** clicks "Download".
    *   **System Action**:
        *   The client checks if Student A is online via the Signaling Server.
        *   **Outcome A (P2P)**: Student A is online. The file is transferred directly between peers via WebRTC/Data Channels. Speed is maximized, and the server load is zero.
        *   **Outcome B (Fallback)**: Student A is offline. The system automatically retrieves the backup copy from the central server.
    *   The file is saved to Student B's local cache for future offline access.

4.  **Unified Collaboration**:
    *   Both students open the `Project_Report.md` file in the collaborative editor.
    *   They edit in real-time. When they finish, the final document state is persisted to the backend to ensure a permanent record exists.

---

## New Features in Sprint 2

### 1. Hybrid P2P File Pipeline
*   **Intelligent Routing**: The system now dynamically chooses between Peer-to-Peer transfer (preferred) and Server Fallback.
*   **Peer-First**: Large files transfer directly between users, reducing server costs and latency.
*   **Reliability**: Automatic server backup ensures files are never lost even if all peers go offline.

### 2. Local Storage & Edge Caching
*   **SQLite Integration**: The Electron client now uses `better-sqlite3` to manage a local database.
*   **Offline Availability**: Files viewed or edited are cached locally. Users can access their "Recent Files" even without an internet connection.

### 3. Advanced Metadata & Search
*   **Tagging**: Files now support academic tags (Course ID, Project Name, Topic).
*   **Search API**: New endpoints (`/api/files/search`) allow full-text search across filenames, tags, and authors.
*   **Academic Context**: Metadata schema updated to better support university workflows (e.g., filtering by "Instructor Uploads" vs "Student Shared").

---

## Deployment & Setup

### Deployment Environment
The system is designed to be deployed as a hybrid cluster:
*   **Services**: Dockerized Backend (Node.js), Signaling Server, and PostgreSQL database.
*   **Clients**: Electron Desktop App (Windows/macOS/Linux).
    - Or access online in a browser just with restricted local storage functionality.

### Running the Sprint 2 Product

**Prerequisite**: Ensure you have Docker Desktop installed and running.

1.  **Configure Environment**:
    *   Ensure all `.env` files are populated as per `SETUP_INSTRUCTIONS.md`. (copy env.example files)
    *   Run ```npm install``` in the following locations
        - `src/prototypes/backend`
        - `src/prototypes/peer-client`
        - `src/prototypes/signalling-server`

2.  **Start Infrastructure**:
    * Run from project root:
    ```bash
    npm run dev:services
    ```
    *   This spins up the PostgreSQL database and Signaling Server.

3.  **Start Backend**:
    ```bash
    npm run dev:backend
    ```
    *   Launches the Express API for the central backend.

4.  **Start Client**:
    ```bash
    npm run dev:frontend
    ```
    *   Launches the frontend, and opens a window for the electron app.

### Local URLs / Access
*   **Local Backend API**: `http://localhost:4000`
*   **Signaling Server**: `ws://localhost:4444`
*   **Client**: Runs locally via Electron, and at `http://localhost:5173`

### Note on Credentials:
*   To use the full set of features in the app, authentication is required.
*   Since our authentication flow requires email (2 factor) authentication, we typically wouldn't be able to provide working credentials since anyone using them still wouldn't have access to the mailbox for that email to recieve the verification code.
*   To work around this, we've implemented a way to mark a test account to not require email verification.
*   However, you can still test the email verfication code by using your own email to register at `https://study-share.app`

### Credentials (Testing only, no 2 factor auth):
- Email: test@example.com
- Password: password123

### Test data
- If you want a file to test uploading and sending, there's a test .txt file in this folder
- Any file will work though

For more installation details, please refer to `SETUP_INSTRUCTIONS.md` in the root directory.