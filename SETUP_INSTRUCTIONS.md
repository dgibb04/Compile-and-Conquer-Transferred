## Set up local development environment

### Requirements:
- Docker Desktop [download here](https://www.docker.com/products/docker-desktop/)
- Gmail account with app password
    - Contact david for the test account if needed: dgibb3@uwo.ca

### Steps:
1. Copy env.example files into .env files (each in the same respective folder)
    - First in the frontend: src/prototypes/peer-client/env.example
    - Then in the backend: src/prototypes/backend/env.example
    - Lastly in the project root: env.example

2. Fill in the same values in each .env file
   - **Note:** `REDIS_URL` is now included. Set to `redis://localhost:6379` for local development (Redis container is automatically started by Docker)

3. Run each service (from terminal here at the project root)
    - npm run dev:services
    - npm run dev:backend
    - npm run dev:frontend

### Notes:
- **Redis is now included in Docker Compose** — it starts automatically when you run `docker compose up`
- No separate Redis installation needed; the Docker container handles it
- To inspect Redis data during development: `docker compose exec redis redis-cli`
- Might need to run ```npm install``` in:
    - src/prototypes/peer-client
    - src/prototypes/backend
    - src/prototypes/signalling-server

### Test Credentials (No MFA)
- Email: test@example.com
- Password: password123

### If test login still fails
- Your local DB may have been initialized before the seeded password was fixed.
- Reset the seeded test user password directly:
  - `docker compose exec -T postgres psql -U postgres -d compileconquer -c "UPDATE users SET password_hash='\$2b\$10\$80olDXvbSgh554o7YW0m5OAW83WUj2cbC6nbwzNdtp.hMFaIa2NqO', mfa_enabled=FALSE WHERE email='test@example.com';"`
