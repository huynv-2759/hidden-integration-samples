# Payment Gateway System - Docker Deployment

Complete payment gateway system with Backend API và Frontend App.

## 🚀 Quick Start

### Prerequisites
- Docker 20.10+
- Docker Compose 2.0+

### Run Everything
```bash
# Clone repository
git clone <repo-url>
cd fake-repo

# Copy environment variables
cp .env.example .env
# Edit .env and add your API keys

# Start all services
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f backend
docker-compose logs -f frontend
```

## 📦 Services

### Core Services
- **Backend API** (Port 3001): Node.js/TypeScript API
- **Frontend App** (Port 3000): React/TypeScript SPA
- **PostgreSQL** (Port 5432): Main database
- **Redis** (Port 6379): Caching & sessions
- **Elasticsearch** (Port 9200): Search & analytics

### Mock Services (for development)
- **Mock Auth Service** (Port 3010)
- **Mock Notification Service** (Port 3020)
- **Mock Fraud Detection** (Port 5000)

### Management UIs
- **Adminer** (Port 8080): Database management
- **Redis Commander** (Port 8081): Redis management

## 🔧 Development

### Build and run specific service
```bash
# Backend only
docker-compose up -d postgres redis elasticsearch backend

# Frontend only
docker-compose up -d frontend
```

### Rebuild after code changes
```bash
docker-compose up -d --build backend
docker-compose up -d --build frontend
```

### Run commands inside containers
```bash
# Backend shell
docker-compose exec backend sh

# Run migrations
docker-compose exec backend npm run migrate

# Frontend shell
docker-compose exec frontend sh
```

### View logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f postgres
```

## 🗄️ Database

### Access PostgreSQL
```bash
# Via docker exec
docker-compose exec postgres psql -U admin -d payment_db

# Via Adminer UI
Open http://localhost:8080
System: PostgreSQL
Server: postgres
Username: admin
Password: secret
Database: payment_db
```

### Backup database
```bash
docker-compose exec postgres pg_dump -U admin payment_db > backup.sql
```

### Restore database
```bash
docker-compose exec -T postgres psql -U admin payment_db < backup.sql
```

## 🔴 Redis

### Access Redis
```bash
# Via docker exec
docker-compose exec redis redis-cli

# Via Redis Commander UI
Open http://localhost:8081
```

## 🔍 Elasticsearch

### Check health
```bash
curl http://localhost:9200/_cluster/health?pretty
```

### View indices
```bash
curl http://localhost:9200/_cat/indices?v
```

## 🌐 Access Points

| Service | URL | Credentials |
|---------|-----|-------------|
| Frontend | http://localhost:3000 | - |
| Backend API | http://localhost:3001 | - |
| Adminer | http://localhost:8080 | admin/secret |
| Redis Commander | http://localhost:8081 | - |
| Elasticsearch | http://localhost:9200 | - |

## 🧪 Testing

### Health checks
```bash
# Backend health
curl http://localhost:3001/health

# Database connection
docker-compose exec backend node -e "require('./dist/config/database').initializeDatabase().then(() => console.log('DB OK'))"
```

## 🛑 Stopping Services

```bash
# Stop all services
docker-compose down

# Stop and remove volumes (WARNING: deletes all data)
docker-compose down -v

# Stop specific service
docker-compose stop backend
```

## 📊 Monitoring

### View resource usage
```bash
docker stats
```

### View networks
```bash
docker network ls
docker network inspect fake-repo_payment-network
```

## 🔐 Security Notes

1. Change default passwords in production
2. Use secrets management for API keys
3. Enable SSL/TLS for all services
4. Use proper firewall rules
5. Regular security updates

## 🐛 Troubleshooting

### Service won't start
```bash
# Check logs
docker-compose logs service-name

# Restart service
docker-compose restart service-name

# Rebuild from scratch
docker-compose down -v
docker-compose up -d --build
```

### Database connection issues
```bash
# Check PostgreSQL is ready
docker-compose exec postgres pg_isready -U admin

# Check network connectivity
docker-compose exec backend ping postgres
```

### Port already in use
```bash
# Find process using port
lsof -i :3000
sudo netstat -tulpn | grep :3000

# Kill process or change port in docker-compose.yml
```

## 📝 Notes

- Database data persists in Docker volumes
- Logs are stored in `./backend-api/logs`
- First startup may take 2-3 minutes to download images
- Mock services use MockServer for simulating internal APIs

## 🔄 Production Deployment

For production:
1. Use environment-specific docker-compose files
2. Enable authentication on all services
3. Set up reverse proxy (nginx/traefik)
4. Configure backup strategies
5. Implement monitoring & alerting
6. Use orchestration (Kubernetes/Docker Swarm)
