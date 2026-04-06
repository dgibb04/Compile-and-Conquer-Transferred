
````md
# Compile & Conquer – Backend

This backend provides user authentication, session management, MFA (email-based), and a PostgreSQL database layer.

It uses:

- Node.js (Express)
- PostgreSQL (Postgres.app)
- express-session + connect-pg-simple
- bcrypt
- nodemailer

---

## 1. Install Dependencies

```sh
cd src/prototypes/backend
npm install
```

---

## 2. Environment Variables (.env)

Create the file:

```
src/prototypes/backend/.env
```

Add:

```ini
# DATABASE (Postgres.app local DB)
DATABASE_URL=postgres://YOUR_MAC_USERNAME@localhost:5432/compileconquer

# SESSION / AUTH
SESSION_SECRET=supersecretkeyhere
MFA_TOKEN_SECRET=anothersecretkey

# FILE ENCRYPTION (required for uploads/downloads)
FILE_ENCRYPTION_KEY=64_char_hex_string_for_aes256

# EMAIL (development uses SMTP; production uses Resend)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=yourgmail@gmail.com
SMTP_PASS=your-16-character-app-password
SMTP_FROM="Compile & Conquer <no-reply@compile.app>"

# Resend (production)
RESEND_API_KEY=xxxxxx
EMAIL_FROM="Compile & Conquer <no-reply@compile.app>"

# Frontend origin for invite links
FRONTEND_ORIGIN=http://localhost:5173

# Optional: allow raw downloads when legacy encryption fails
ALLOW_LEGACY_FILE_DOWNLOADS=false

NODE_ENV=development
PORT=4000
```

Replace `YOUR_MAC_USERNAME` with your macOS username.

---

## 3. Create the Database

Open a terminal and start psql (adjust the executable path if needed):

```sh
# macOS (Postgres.app default):
/Applications/Postgres.app/Contents/Versions/latest/bin/psql postgres

# Windows (PostgreSQL installer default):
"C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -d postgres
```

Inside psql:

```sql
CREATE DATABASE compileconquer;
\q
```

---

## 4. Run Database Migrations

The main schema file includes groups, invites, and group files.

```sh
cd src/prototypes/backend

# macOS (Postgres.app):
/Applications/Postgres.app/Contents/Versions/latest/bin/psql -d compileconquer -f src/database/migrations/schema.sql

# Windows:
"C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -d compileconquer -f src/database/migrations/schema.sql
```

You should see `CREATE TABLE` messages. Tables created include:

- users
- mfa_codes
- files
- session
- groups
- group_members
- group_invitations
- group_files

---

## 5. Launch the Backend

```sh
npm run dev
```

Expected output:

```
[dotenv] injecting env from .env
Backend server running on port 4000
```

Backend URL:

```
http://localhost:4000
```

---

## 6. Test Registration & Login

### Registration

```sh
POST /api/auth/register
{
  "name": "Test User",
  "email": "test@example.com",
  "password": "StrongPassword123"
}
```

### Login

```sh
POST /api/auth/login
```

Response:

```json
{ "status": "MFA_REQUIRED", "mfaToken": "..." }
```

### MFA verification

```sh
POST /api/auth/mfa/verify
```

---

## 7. Inspect the Database

Open psql:

```sh
/Applications/Postgres.app/Contents/Versions/latest/bin/psql compileconquer
# Windows:
"C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -d compileconquer
```

Useful commands:

```sql
\dt
SELECT * FROM users;
SELECT * FROM mfa_codes;
SELECT * FROM session;
\d+ groups;  -- confirm password_hash column is present
\d+ group_invitations;
\d+ group_files;
\q
```

## Group Invites

- Invites are sent via email and link to `/groups/invite?token=...` on the frontend.
- The backend accepts invites at `GET /api/groups/invitations/accept?token=...`.

---

## Troubleshooting

### Error: "secret option required for sessions"

Your `.env` is not loading.  
Fix:

- Ensure `.env` is in `src/prototypes/backend/`
- Ensure `import "./config/env.js";` is at the top of `server.js`

### MFA Email Not Sending?

- Use a **Gmail App Password**, not your normal password
- SMTP_USER must match your Gmail address
- App Passwords must be enabled in your Google account

---
