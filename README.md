# Fake Repository with Hidden Knowledge

This repository demonstrates **"hidden knowledge"** patterns commonly found in production codebases - direct API integrations, custom implementations, and services used without official SDKs.

## 📁 Repository Structure

```
fake-repo/
├── backend-api/          # Payment Gateway API (Node.js + TypeScript)
├── frontend-app/         # E-commerce Frontend (React + TypeScript)
├── tests/               # Load testing & security testing
│   ├── load/           # k6 & Artillery load tests
│   ├── postman/        # Newman API security tests
│   └── policies/       # OPA & CIS compliance tests
├── docker-compose.yml   # Complete development environment
├── DOCKER.md           # Docker setup documentation
└── README.md           # This file
```

## 🎯 What is "Hidden Knowledge"?

This repository showcases patterns where developers:
1. **Import libraries directly** without using package managers (NPM, pip, etc.)
2. **Call third-party APIs directly** without official SDKs
3. **Implement custom integrations** for payment gateways, analytics, cloud services
4. **Use undocumented APIs** or private endpoints
5. **Build manual implementations** of standard protocols (OAuth, webhooks, signing)

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose
- Node.js 18+ (for local development)
- Yarn (for local development)

### Run with Docker (Recommended)

```bash
# Start all services
docker-compose up -d

# Check service health
docker-compose ps

# View logs
docker-compose logs -f backend frontend

# Access services
# Backend API: http://localhost:3001
# Frontend: http://localhost:3000
# PostgreSQL: localhost:5432
# Redis: localhost:6379
# Elasticsearch: http://localhost:9200
# Adminer (DB UI): http://localhost:8080
# Redis Commander: http://localhost:8081
```

See [DOCKER.md](./DOCKER.md) for complete Docker documentation.

### Local Development

#### Backend API
```bash
cd backend-api
yarn install
cp .env.example .env
yarn dev
```

#### Frontend App
```bash
cd frontend-app
yarn install
cp .env.example .env
yarn dev
```

## 🔐 Backend API - Direct API Integrations

### Payment Gateways (No Official SDKs)
1. **Stripe** - Manual REST API implementation
   - Custom Signature V4 authentication
   - Direct charge creation without Stripe SDK
   - Manual webhook signature verification

2. **Momo** (Vietnam) - Custom HMAC-SHA256 implementation
   - Direct API calls to Momo gateway
   - Manual request signing with HMAC
   - Custom callback verification

3. **VNPay** (Vietnam) - Custom checksum algorithm
   - Direct integration without SDK
   - Manual SHA512 checksum calculation
   - Custom return URL verification

4. **ZaloPay** (Vietnam) - Custom MAC signing
   - Direct REST API calls
   - Manual HMAC-256 MAC generation
   - Custom callback handling

### Cloud Services (Manual Implementation)
1. **AWS S3** - Manual AWS Signature V4
   - Custom signing implementation
   - Direct multipart upload without AWS SDK
   - Manual presigned URL generation

2. **Elasticsearch** - Direct REST API
   - Custom HTTP client implementation
   - Manual query DSL construction
   - No official Elasticsearch client

### Notification Services (Direct API)
1. **SendGrid** - Direct REST API calls
   - Custom email template rendering
   - Manual API authentication
   - Direct attachment handling

2. **Twilio** - Custom REST implementation
   - Direct SMS API calls without Twilio SDK
   - Manual request signing
   - Custom webhook verification

### Analytics & Tracking (Custom Implementation)
1. **Mixpanel** - Direct track API
   - Custom event batching
   - Manual base64 encoding
   - Direct people profile updates

2. **Segment** - Custom track API
   - Manual event formatting
   - Custom batching implementation
   - Direct identify calls

### Internal Services (Direct Integration)
1. **Auth Service** - Direct microservice calls
2. **Notification Service** - Custom gRPC-like protocol
3. **Fraud Detection** - Direct REST integration

## 🎨 Frontend App - Custom Implementations

### Analytics (No Official SDKs)
1. **Google Analytics 4** - Manual Measurement Protocol
   - Direct GA4 Measurement Protocol API
   - Custom event tracking
   - Manual e-commerce tracking

2. **Facebook Pixel** - Custom implementation
   - Direct Facebook Conversion API
   - Manual browser pixel loading
   - Custom event deduplication

3. **TikTok Pixel** - Direct API integration
   - Manual TikTok Events API calls
   - Custom conversion tracking
   - Direct script loading

### Error Tracking (Custom Implementation)
1. **Sentry** - Manual REST API
   - Custom error capture
   - Manual breadcrumb tracking
   - Direct API submission without Sentry SDK

### Customer Support (Custom Widget Loading)
1. **Intercom** - Direct widget integration
   - Manual script injection
   - Custom user identification
   - Direct event tracking

### Feature Flags (Proprietary Service)
1. **Custom Feature Flags** - Direct API calls
   - Manual flag evaluation
   - Custom A/B testing
   - Direct variant assignment

### Maps & Location (Direct API)
1. **Google Maps** - Manual Places API
   - Direct geocoding API calls
   - Custom map rendering
   - Manual autocomplete implementation

### Real-time Communication (Custom WebSocket)
1. **WebSocket Notifications** - Direct WS connection
   - Custom protocol implementation
   - Manual reconnection logic
   - Direct message handling

### Security (Custom Implementation)
1. **Cloudflare Turnstile** - Direct integration
   - Manual challenge rendering
   - Custom token verification
   - Direct API validation

2. **Device Fingerprinting** - Custom implementation
   - Canvas fingerprinting
   - WebGL fingerprinting
   - Audio context fingerprinting
   - Font detection
   - Hardware concurrency detection

### CDN & Assets (Direct Upload)
1. **Cloudflare R2** - Direct multipart upload
   - Custom S3-compatible implementation
   - Manual chunk uploading
   - Direct presigned URL generation

## 🧪 Testing Infrastructure

### Load Testing
- **k6**: API load testing with custom scenarios
- **Artillery**: Complex user flow testing
- Located in: `tests/load/`

### Security Testing
- **Newman/Postman**: API security tests (SQL injection, XSS, JWT, rate limiting)
- **OWASP ZAP**: Dynamic Application Security Testing (DAST)
- Located in: `tests/postman/`

### Compliance Testing
- **OPA (Open Policy Agent)**: Infrastructure policy enforcement
- **CIS Docker Benchmark**: Container security compliance
- Located in: `tests/policies/`

## 🔄 CI/CD Pipelines

### GitHub Actions Workflows
1. **Backend CI** (`.github/workflows/backend-ci.yml`)
   - Linting (ESLint, Prettier)
   - Security scanning (Snyk)
   - Unit & integration tests (Jest with services)
   - Docker build & publish
   - Container scanning (Trivy)
   - Staging deployment

2. **Frontend CI** (`.github/workflows/frontend-ci.yml`)
   - Linting (ESLint, Prettier)
   - Security scanning (Snyk)
   - Unit tests (Vitest)
   - E2E tests (Playwright)
   - Lighthouse CI (performance)
   - Docker build & publish
   - Cloudflare Pages deployment

3. **Full Stack CI** (`.github/workflows/full-stack-ci.yml`)
   - Code quality (SonarQube, CodeQL)
   - Dependency checks (OWASP Dependency Check)
   - Integration tests (with all services)
   - Load testing (k6, Artillery)
   - Docker Compose testing
   - Multi-language matrix (Node 16/18/20, Python 3.10/3.11)
   - Container security (Trivy, Grype)
   - IaC scanning (Checkov)
   - License compliance
   - Deployment reporting

4. **Security Scan** (`.github/workflows/security-scan.yml`)
   - SAST (Semgrep, Bandit)
   - Secret detection (GitLeaks, TruffleHog)
   - Container scanning (Anchore, Snyk)
   - DAST (OWASP ZAP)
   - Supply chain security (SLSA, SBOM)
   - API security (Newman)
   - Infrastructure security (tfsec, Trivy config)
   - Compliance checks (OPA, CIS Docker Benchmark)

### Security Tools Used
- **Snyk**: Dependency vulnerability scanning
- **Trivy**: Container & IaC vulnerability scanning
- **CodeQL**: Semantic code analysis
- **SonarQube**: Code quality & security
- **OWASP Dependency Check**: Known vulnerability detection
- **OWASP ZAP**: Dynamic security testing
- **Semgrep**: SAST with custom rules
- **Bandit**: Python security linting
- **GitLeaks**: Secret detection in git history
- **TruffleHog**: High entropy string detection
- **Anchore**: Container image scanning
- **Grype**: Vulnerability scanner
- **Checkov**: IaC security scanning
- **tfsec**: Terraform static analysis

### Performance Tools Used
- **k6**: Load testing & performance benchmarking
- **Artillery**: Complex scenario testing
- **Lighthouse CI**: Frontend performance monitoring
- **Playwright**: E2E testing & performance traces

## 🏗️ Infrastructure

### Docker Services
- **postgres**: PostgreSQL 15 database
- **redis**: Redis 7 cache
- **elasticsearch**: Elasticsearch 8.11 search engine
- **backend**: Node.js 18 API server
- **frontend**: nginx-served React app
- **mock-auth-service**: Mock authentication service
- **mock-notification-service**: Mock notification service
- **mock-fraud-service**: Mock fraud detection service
- **adminer**: PostgreSQL web UI
- **redis-commander**: Redis web UI

### Environment Variables
Copy `.env.example` to `.env` and configure:
```bash
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/payment_db

# Redis
REDIS_URL=redis://localhost:6379

# API Keys (Get from respective services)
STRIPE_SECRET_KEY=sk_test_...
SENDGRID_API_KEY=SG....
TWILIO_AUTH_TOKEN=...
MIXPANEL_TOKEN=...
SEGMENT_WRITE_KEY=...
```

## 📊 Project Statistics

- **Backend Services**: 15+ direct API integrations
- **Frontend Integrations**: 13+ custom implementations
- **Payment Gateways**: 4 (Stripe, Momo, VNPay, ZaloPay)
- **Analytics Platforms**: 5 (GA4, Facebook, TikTok, Mixpanel, Segment)
- **Docker Services**: 11 containers
- **CI/CD Workflows**: 4 comprehensive pipelines
- **Security Tools**: 14+ scanning tools
- **Test Suites**: Load, security, compliance

## 🎓 Learning Objectives

This repository demonstrates:
1. **Direct API Integration**: How to integrate with services without SDKs
2. **Custom Protocol Implementation**: Manual signing, authentication, webhooks
3. **Security Best Practices**: Secure handling of credentials, request signing
4. **Microservices Architecture**: Service-to-service communication
5. **DevOps Practices**: Docker, CI/CD, testing, monitoring
6. **Compliance**: Security scanning, policy enforcement, benchmarking

## ⚠️ Disclaimer

This is a **demonstration repository** for educational purposes. In production:
- **Always prefer official SDKs** when available
- **Never hardcode secrets** - use environment variables or secret managers
- **Implement proper error handling** and retries
- **Add comprehensive logging** and monitoring
- **Follow security best practices** for each service
- **Keep dependencies up to date**
- **Implement rate limiting** and circuit breakers
- **Add proper testing** for all integrations

## 🔗 Related Documentation

- [DOCKER.md](./DOCKER.md) - Complete Docker setup guide
- [backend-api/README.md](./backend-api/README.md) - Backend API documentation
- [frontend-app/README.md](./frontend-app/README.md) - Frontend app documentation

## 📝 License

MIT License - This is example code for educational purposes.

## 🤝 Contributing

This is a demonstration repository. Feel free to fork and modify for your learning purposes.

## 📧 Questions?

This repository is designed to show "hidden knowledge" patterns. Each integration demonstrates:
- Why official SDKs aren't always used
- How to implement custom integrations
- Security considerations for direct API calls
- Error handling and retry logic
- Testing strategies for external services

Study the code to understand these patterns in real-world scenarios.
