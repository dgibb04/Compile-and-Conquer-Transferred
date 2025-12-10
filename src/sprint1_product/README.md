# Compile & Conquer - Full Local Development Setup

This guide contains the complete instructions to set up the Database, Signaling Server, Backend API, and Electron Frontend on your local machine.

### Source Code From Sprint 1:
- src/prototypes/backend
- src/prototypes/peer-client
- src/prototypes/signaling-server


### NOTE:
- Running the sprint 1 product increment requires getting an app password for your email account to let you use the mandatory MFA for signing in.
- Our app requires access to an email account that we can use to send users the MFA code to sign in.
- So to test our app properly, we can't just add premade test accounts to the database schema, since MFA won't work correctly with that.
    - Unfortunately, this makes testing locally a bit more difficult since we can't just provide premade accounts for easy testing of our authentication functionality.
    - You need access to the email you create the account with to enter the code you get sent.
### Important:
- If you prefer to not test the increment using your own email and get the google app password for it, we have a new google account already set up for this we can give you access to, so you don't have to use your own account.
- Please email David at dgibb3@uwo.ca for access (commiting the credentials directly to GitHub would be insecure)
    

**Prerequisites:**
- **Node.js 18+** (LTS recommended)
- **PostgreSQL** (Postgres.app for macOS or the standard installer for Windows)
    - https://www.postgresql.org/download/
    - Follow the steps here to download and install the correct version for your computer
- **Git**

---

## 1. Database Setup (PostgreSQL)

Before running the backend, you must configure the database.

### Step A: Create the Database
Open your terminal or command prompt.

**macOS (using Postgres.app):**
```bash
/Applications/Postgres.app/Contents/Versions/latest/bin/psql postgres
```
**Windows:**


```Bash

"C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -d postgres
```
Inside the SQL shell, run:

```SQL
CREATE DATABASE compileconquer;
\q
```

### Step B: Run Migrations
Navigate to the backend folder to apply the schema.

```Bash
cd src/prototypes/backend
```

Run the schema file (Adjust path to psql if necessary):

macOS:

```Bash
/Applications/Postgres.app/Contents/Versions/latest/bin/psql -d compileconquer -f src/database/migrations/schema.sql
```
Windows:

```Bash
"C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -d compileconquer -f src/database/migrations/schema.sql
```

Success Indicator: You should see multiple CREATE TABLE messages (users, mfa_codes, files, session, groups, etc.).

## 2. Signaling Server Setup
This server allows peers to find each other for the collaborative editor.

Open a new terminal tab/window:

```Bash
cd src/prototypes/signaling-server
npm install
node node_modules/y-webrtc/bin/server.js
```
Keep this terminal running in the background.

## 3. Backend Setup (Express)
Open a new terminal tab/window:

### Step A: Install Dependencies

```Bash
cd src/prototypes/backend
npm install
```
### Step B: Environment Variables
Create a file named .env inside src/backend/ and paste the following content:

```
# DATABASE
# Replace YOUR_MAC_USERNAME with your actual computer username
DATABASE_URL=postgres://YOUR_MAC_USERNAME@localhost:5432/compileconquer

# SESSION / AUTH
SESSION_SECRET=supersecretkeyhere
MFA_TOKEN_SECRET=anothersecretkey

# EMAIL (Gmail App Password required)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=yourgmail@gmail.com
# NOTE: This must be a 16-character App Password, not your login password.
SMTP_PASS=your-16-character-app-password
SMTP_FROM="Compile & Conquer <no-reply@compile.app>"

NODE_ENV=development
PORT=4000
```
### Step C: Launch Backend

```Bash
npm run dev
```
Success Indicator: You should see Backend server running on port 4000.

## 4. Frontend Setup (Electron + React)
Open a new terminal tab/window:

### Step A: Install Dependencies

```Bash

cd src/prototypes/peer-client
npm install
```

### Step B: Development Mode (Hot Reload)

```Bash
npm run dev
```
This will start the Vite server and launch the Electron desktop window.

### Step C: Build for Production (Optional)
To create an installer (.dmg, .exe, .AppImage):

Windows Users: Enable "Developer Mode" in Windows Settings to avoid signing errors.

Command:

```Bash
npm run build
```
Artifacts: Check the release/ folder for your installer.

### Step D: Set up .env

- Create a file named .env in /src/peer-client/ 
    - (where .env.example is located)
- Put the following text in the file:
```
VITE_SIGNALING_URL = "ws://localhost:4444"
```

## 5. Troubleshooting & Testing

### Common Issues
- Error: "secret option required for sessions"

    - The backend .env file is missing or not being read. Ensure import "./config/env.js"; is at the very top of server.js.

- MFA Email Not Sending

    - Ensure you are using a Gmail App Password.

    - Ensure 2-Factor Authentication is enabled on your Google Account (required to generate App Passwords).

- Electron doesn't launch

    - Ensure only one Vite instance is running.

    - Delete dist/ and dist-electron/ folders and try running npm run dev again.

### Testing the Auth Flow
You can test the API manually using curl or Postman:

1. Register:

```Bash

POST http://localhost:4000/api/auth/register
Body: { "name": "Test", "email": "test@test.com", "password": "Password123" }
```
2. Login:

```Bash

POST http://localhost:4000/api/auth/login
```
3. Check DB:

```Bash

psql compileconquer
SELECT * FROM users;
```


## 6. Execution Flow Script
### Phase 1: Infrastructure Verification (Sanity Check)
Before testing features, ensure the four pillars of the architecture are active.

1. Check Terminal 1 (Database): Ensure PostgreSQL is running and the compileconquer database exists.

2. Check Terminal 2 (Signaling): Verify the Signaling Server is running (node_modules/y-webrtc/bin/server.js) on port 4444.

3. Check Terminal 3 (Backend): Verify Express Backend is running on port 4000.

4. Check Terminal 4 (Frontend): Verify Vite/Electron is running (usually port 5173/5174).

You should see no crash logs in any terminal. The Signaling server should be waiting for connections.


### Phase 2: Authentication Flow (The "MFA" Check)
This tests the Backend API and SMTP service integration.

#### Step 1: Registration & MFA Trigger
1. Launch the Electron App (npm run dev in src/prototypes/peer-client).

2. Navigate to the Register screen.

3. Enter a Name, Email, and Password.

    - Note: Use a real email address you have access to (or the provided test credentials if you emailed David), as the system enforces real MFA.

4. Click Register.

#### Step 2: Verification
1. Check your email inbox for a code

2. Enter the code into the application prompt.

3. Action: Check the Backend Terminal. You should see logs indicating a session was created.

4. Action: Check the Database (Optional).

```Bash
psql compileconquer
SELECT * FROM users;
```


### Phase 3: File System (Upload/Download)
This tests the PostgreSQL BYTEA storage and API endpoints.

1. Locate the File Upload UI in the dashboard.

2. Action: Upload a small text file or image, such as anything in the source code, or even this readme file.

3. Verify: The file appears in the file list.

4. Action: Click to download/open the file.

5. Verify: The file retrieves correctly from the backend.


### Phase 4: Real-Time Collaboration (The P2P Engine)
This tests the Signaling Server, WebRTC, and Yjs CRDT synchronization.

#### Step 1: Setup Peer 2
To test collaboration, you need a second client.

1. If your machine allows, open a second instance of the terminal and run npm run dev again (if it spawns a second Electron window). Possibly a second tab at localhost:5173 could work too.

2. Alternative: If you ran npm run build, execute the installed application (.exe or .dmg) as Peer 1, and run the dev version as Peer 2.

#### Step 2: Connect Peers
1. Log in as User B on the second client (or try using the same account). Or to just test the collaborative editing room, we have it set up so user don't need to be logged in to access this yet.

2. Navigate to the same Group or Document Room on both clients.

3. Check Terminal 2 (Signaling Server): You should see logs indicating that two peers have connected to the same room/channel.

#### Step 3: Co-Editing & Awareness
1. Action: Type "Hello from Peer 1" in the first window.

2. Observation: Watch the second window. The text should appear character-by-character in real-time.

3. Action: Move the mouse/cursor in Peer 1.

4. Observation: Verify that Peer 2 sees a colored cursor or name tag indicating Peer 1's presence (Awareness).


### More Troubleshooting:
- If the collaboration step fails, use the following checklist based on the documentation:
    1. "MFA Email Not Sending": Check that the .env file has the correct 16-character Google App Password (not the login password).
    2. "Secret option required": Verify import "./config/env.js"; is at the top of server.js.
    3. No Syncing: Ensure both clients are pointing to ws://localhost:4444 in their .env files.



### Appendix: How to Get a Gmail App Password
To send emails via Nodemailer, you cannot use your regular Gmail password. You must generate a specific "App Password."

1.  **Enable 2-Factor Authentication (2FA):**
    * Go to your [Google Account Security Page](https://myaccount.google.com/security).
    * Under "How you sign in to Google," ensure **2-Step Verification** is turned **ON**. (App Passwords are not available unless 2FA is enabled).

2.  **Generate the Password:**
    * In the search bar at the top of the Google Account page, type **"App Passwords"** and select it.
    * *Alternatively, look inside the "2-Step Verification" settings page at the very bottom.*
    * **App name:** Type a name (e.g., "CompileConquer Local").
    * Click **Create**.

3.  **Copy the Code:**
    * Google will show a 16-character code in a yellow box (e.g., `abcd efgh ijkl mnop`).
    * Copy this code **without spaces**.
    * Paste it into your `.env` file as the `SMTP_PASS` value.