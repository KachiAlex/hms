# HMS Voyager - Architecture Overview

**Version**: 1.0  
**Last Updated**: November 2025

---

## System Architecture

### High-Level Overview

HMS Voyager follows a **multi-tenant SaaS architecture** designed for scalability, security, and maintainability.

```
┌─────────────────────────────────────────────────────────┐
│                    Client Layer                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐             │
│  │   Web    │  │  Mobile  │  │  Admin   │             │
│  │   App    │  │   App    │  │ Dashboard│             │
│  └──────────┘  └──────────┘  └──────────┘             │
└─────────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│                  API Gateway Layer                       │
│  ┌──────────────────────────────────────────────┐      │
│  │  Authentication │ Rate Limiting │ Routing    │      │
│  └──────────────────────────────────────────────┘      │
└─────────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│                  Application Layer                       │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐             │
│  │ Patient  │  │  EMR     │  │ Billing  │             │
│  │ Service  │  │ Service  │  │ Service  │             │
│  └──────────┘  └──────────┘  └──────────┘             │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐             │
│  │ Queue    │  │  Admin   │  │ Reports  │             │
│  │ Service  │  │ Service  │  │ Service  │             │
│  └──────────┘  └──────────┘  └──────────┘             │
└─────────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│                    Data Layer                            │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐             │
│  │ Primary  │  │  Cache   │  │  Search  │             │
│  │ Database │  │  (Redis) │  │ (Elastic)│             │
│  └──────────┘  └──────────┘  └──────────┘             │
└─────────────────────────────────────────────────────────┘
```

---

## Multi-Tenant Architecture

### Tenant Isolation Strategy

**Database-per-Tenant** (Future)
- Complete data isolation
- Customizable schemas
- Better performance
- Higher cost

**Shared Database, Separate Schemas** (Recommended)
- Good isolation
- Cost-effective
- Easier maintenance
- Current implementation

**Shared Database, Shared Schema** (Current MVP)
- Tenant ID in all tables
- Lowest cost
- Fastest to implement
- Requires careful data isolation

### Tenant Identification

```javascript
// Current Implementation
{
  tenantId: "tenant_abc123",
  domain: "hospital-name",
  subdomain: "hospital-name.hmsvoyager.com"
}
```

---

## Technology Stack

### Frontend (Current)
- **HTML5**: Structure
- **CSS3**: Styling with CSS Variables
- **JavaScript (ES6+)**: Vanilla JS, no frameworks
- **LocalStorage**: Temporary data persistence

### Frontend (Planned)
- **Framework**: React / Vue.js
- **State Management**: Redux / Vuex
- **UI Library**: Material-UI / Vuetify
- **Build Tool**: Webpack / Vite

### Backend (Planned)
- **Runtime**: Node.js / Python / Java
- **Framework**: Express.js / FastAPI / Spring Boot
- **API**: RESTful + GraphQL (optional)
- **Authentication**: JWT + OAuth 2.0

### Database
- **Primary**: PostgreSQL (relational data)
- **Cache**: Redis (sessions, frequently accessed data)
- **Search**: Elasticsearch (full-text search)
- **File Storage**: AWS S3 / Azure Blob Storage

### Infrastructure
- **Hosting**: AWS / Azure / GCP
- **CDN**: CloudFront / CloudFlare
- **Monitoring**: CloudWatch / Datadog
- **Logging**: ELK Stack / Splunk

---

## Security Architecture

### Authentication & Authorization

```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │ 1. Login Request
       ▼
┌─────────────┐
│ Auth Service│
└──────┬──────┘
       │ 2. Validate Credentials
       ▼
┌─────────────┐
│   Database  │
└──────┬──────┘
       │ 3. User Data
       ▼
┌─────────────┐
│ Auth Service│
└──────┬──────┘
       │ 4. JWT Token
       ▼
┌─────────────┐
│   Client    │
└─────────────┘
```

### Security Layers

1. **Network Security**
   - TLS 1.2+ encryption
   - VPN for on-premise
   - DDoS protection
   - Firewall rules

2. **Application Security**
   - Input validation
   - SQL injection prevention
   - XSS protection
   - CSRF tokens

3. **Data Security**
   - Encryption at rest (AES-256)
   - Encryption in transit (TLS)
   - Key management
   - Data masking

4. **Access Control**
   - Role-Based Access Control (RBAC)
   - Multi-Factor Authentication (MFA)
   - Session management
   - Audit logging

---

## Data Models

### Core Entities

#### Tenant
```javascript
{
  id: String,
  name: String,
  domain: String,
  email: String,
  phone: String,
  status: Enum['active', 'inactive', 'suspended'],
  plan: Enum['basic', 'professional', 'enterprise'],
  createdAt: DateTime,
  updatedAt: DateTime
}
```

#### User
```javascript
{
  id: String,
  tenantId: String, // Foreign Key
  firstName: String,
  lastName: String,
  email: String,
  phone: String,
  role: Enum['admin', 'manager', 'staff', 'viewer'],
  status: Enum['active', 'inactive', 'suspended'],
  department: String,
  password: String (hashed),
  lastLogin: DateTime,
  createdAt: DateTime,
  updatedAt: DateTime
}
```

#### Patient (Planned)
```javascript
{
  id: String,
  tenantId: String,
  patientId: String, // Unique per tenant
  firstName: String,
  lastName: String,
  dateOfBirth: Date,
  gender: Enum,
  phone: String,
  email: String,
  address: Object,
  insurance: Object,
  createdAt: DateTime,
  updatedAt: DateTime
}
```

---

## API Design

### RESTful Principles

**Base URL**: `https://api.hmsvoyager.com/v1`

### Endpoints Structure

```
GET    /tenants              # List tenants (admin only)
POST   /tenants              # Create tenant
GET    /tenants/:id          # Get tenant
PUT    /tenants/:id          # Update tenant
DELETE /tenants/:id          # Delete tenant

GET    /users                # List users
POST   /users                # Create user
GET    /users/:id            # Get user
PUT    /users/:id            # Update user
DELETE /users/:id            # Delete user

GET    /patients             # List patients
POST   /patients             # Create patient
GET    /patients/:id         # Get patient
PUT    /patients/:id         # Update patient

GET    /appointments         # List appointments
POST   /appointments         # Create appointment
GET    /appointments/:id     # Get appointment
PUT    /appointments/:id     # Update appointment

GET    /billing              # List invoices
POST   /billing              # Create invoice
GET    /billing/:id          # Get invoice
POST   /billing/:id/pay      # Process payment
```

### Response Format

```json
{
  "success": true,
  "data": { ... },
  "message": "Operation successful",
  "timestamp": "2025-11-15T10:30:00Z"
}
```

---

## Scalability Considerations

### Horizontal Scaling
- Stateless application servers
- Load balancing
- Database read replicas
- Caching layer

### Performance Optimization
- Database indexing
- Query optimization
- CDN for static assets
- Lazy loading
- Pagination

### Monitoring
- Application performance monitoring (APM)
- Error tracking
- Log aggregation
- Metrics dashboard
- Alerting system

---

## Compliance & Privacy

### Data Protection
- **NDPR**: Nigerian Data Protection Regulation
- **HIPAA**: Health Insurance Portability and Accountability Act
- **GDPR**: General Data Protection Regulation

### Implementation
- Data encryption
- Access controls
- Audit trails
- Consent management
- Data retention policies
- Right to deletion

---

## Deployment Architecture

### Development
- Local development environment
- Feature branches
- Code reviews
- Automated testing

### Staging
- Production-like environment
- Integration testing
- User acceptance testing
- Performance testing

### Production
- Multi-region deployment
- Auto-scaling
- Backup and disaster recovery
- 24/7 monitoring

---

## Future Enhancements

### Microservices Migration
- Service decomposition
- API gateway
- Service mesh
- Event-driven architecture

### Cloud-Native
- Containerization (Docker)
- Orchestration (Kubernetes)
- Serverless functions
- Managed services

---

**Document Version**: 1.0  
**Next Review**: December 2025

