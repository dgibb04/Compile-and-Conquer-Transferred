# Docker Deployment Guide

This project uses Docker Compose to orchestrate multiple services:
- **Frontend** (React/Vite) - served via nginx
- **Backend** (Node.js/Express) - API server
- **Signaling Server** (WebSocket) - for peer-to-peer collaboration
- **PostgreSQL** - database

## Architecture

Each service runs in its own container (microservices approach), which provides:
- **Isolation**: Services can be updated independently
- **Scalability**: Scale individual services as needed
- **Maintainability**: Easier to debug and maintain
- **Resource efficiency**: Only scale what you need

## Prerequisites

- Docker Engine 20.10+
- Docker Compose 2.0+
- At least 2GB RAM available for Docker

## Quick Start

1. **Copy environment file:**
   ```bash
   cp .env.example .env
   ```

2. **Edit `.env` file** with your configuration:
   - Update `SESSION_SECRET` and `MFA_TOKEN_SECRET` with secure random strings
   - Configure SMTP settings for email (MFA)
   - Adjust ports if needed

3. **Build and start all services:**
   ```bash
   docker-compose up -d --build
   ```

4. **Check service status:**
   ```bash
   docker-compose ps
   ```

5. **View logs:**
   ```bash
   # All services
   docker-compose logs -f
   
   # Specific service
   docker-compose logs -f backend
   docker-compose logs -f frontend
   docker-compose logs -f signaling
   docker-compose logs -f postgres
   ```

## Accessing Services

- **Frontend**: http://localhost:3000 (or port specified in `.env`)
- **Backend API**: http://localhost:4000
- **Signaling Server**: ws://localhost:8080
- **PostgreSQL**: localhost:5432

## Database Setup

The database schema is automatically initialized on first startup via the `schema.sql` file mounted in the postgres container.

To manually run migrations or connect to the database:

```bash
# Connect to PostgreSQL
docker-compose exec postgres psql -U postgres -d compileconquer

# Or from your host machine (if you have psql installed)
psql -h localhost -p 5432 -U postgres -d compileconquer
```

## Development vs Production

### Development

For development with hot-reload and volume mounts:

```bash
# Run in development mode with volume mounts
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```

This will:
- Mount source code as volumes for live reloading
- Use development Dockerfiles with dev dependencies
- Enable hot-reload for frontend and backend

**Note**: The development setup uses the Vite dev server (port 5173) instead of nginx. Update `FRONTEND_PORT` in `.env` if needed.

### Production

For production deployment:

1. **Set secure environment variables** in `.env`
2. **Use a reverse proxy** (nginx/traefik) in front of services
3. **Enable HTTPS** with SSL certificates
4. **Set up backups** for the PostgreSQL volume
5. **Configure resource limits** in docker-compose.yml

## Common Commands

```bash
# Start services
docker-compose up -d

# Stop services
docker-compose down

# Stop and remove volumes (⚠️ deletes database data)
docker-compose down -v

# Rebuild a specific service
docker-compose build backend
docker-compose up -d backend

# View resource usage
docker stats

# Execute commands in containers
docker-compose exec backend sh
docker-compose exec postgres psql -U postgres -d compileconquer
```

## Troubleshooting

### Port conflicts
If ports are already in use, change them in `.env`:
```bash
BACKEND_PORT=4001
FRONTEND_PORT=3001
```

### Database connection issues
Ensure the postgres service is healthy:
```bash
docker-compose ps postgres
docker-compose logs postgres
```

### Frontend can't connect to backend
Check that `VITE_API_URL` in `.env` matches your backend URL. For production, use the actual domain/IP.

### Build failures
Clear Docker cache and rebuild:
```bash
docker-compose build --no-cache
docker-compose up -d
```

### Health checks failing
Check service logs:
```bash
docker-compose logs [service-name]
```

## Security Considerations

1. **Change default passwords** in `.env`
2. **Use secrets management** (Docker secrets, HashiCorp Vault) in production
3. **Limit exposed ports** - only expose what's necessary
4. **Use a reverse proxy** with SSL/TLS
5. **Regularly update** base images and dependencies
6. **Scan images** for vulnerabilities:
   ```bash
   docker scan compile-conquer-backend
   ```

## Scaling Services

Scale individual services:

```bash
# Scale backend to 3 instances
docker-compose up -d --scale backend=3

# Scale frontend to 2 instances (with load balancer)
docker-compose up -d --scale frontend=2
```

Note: For production scaling, consider using Docker Swarm or Kubernetes.

## Backup and Restore

### Backup PostgreSQL
```bash
docker-compose exec postgres pg_dump -U postgres compileconquer > backup.sql
```

### Restore PostgreSQL
```bash
docker-compose exec -T postgres psql -U postgres compileconquer < backup.sql
```

## Monitoring

Consider adding monitoring services:
- Prometheus + Grafana for metrics
- ELK stack for logging
- Health check endpoints are already configured
