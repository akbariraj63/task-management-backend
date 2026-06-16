# Architecture Decisions & Trade-offs

## Overview

This project implements a **Task Management API** as specified in the TruBot AI MERN Stack assignment. It follows a classic three-tier architecture: React SPA → Express REST API → MongoDB, with Socket.io for real-time push updates.

---

## Key Decisions

### 1. TypeScript (Bonus)

**Decision:** Use TypeScript for both backend and frontend.

**Rationale:** Type safety reduces runtime errors, improves IDE support, and demonstrates production-grade code quality expected for a Lead Developer role.

**Trade-off:** Slightly more setup overhead vs plain JavaScript, but pays off in maintainability.

---

### 2. JWT with Refresh Tokens

**Decision:** Short-lived access tokens (15 min) + long-lived refresh tokens (7 days), stored hashed in the database.

**Rationale:**
- Access tokens in memory (Zustand) minimize XSS exposure window
- Refresh tokens enable silent re-authentication without re-login
- Server-side refresh token invalidation on logout

**Trade-off:** More complex than single long-lived JWT, but significantly more secure.

---

### 3. Socket.io for Real-time Updates

**Decision:** Socket.io with JWT authentication on connection handshake.

**Rationale:**
- Bidirectional communication for future features (typing indicators, presence)
- Automatic fallback to polling
- Well-supported in MERN ecosystem

**Alternative considered:** Server-Sent Events (SSE) — simpler but unidirectional only.

**Trade-off:** Socket.io adds dependency weight; for this scale, SSE would also suffice.

---

### 4. Zustand for Frontend State

**Decision:** Zustand with persist middleware for auth state only; local component state for tasks.

**Rationale:**
- Tasks are fetched from API and updated via Socket.io — no need for global task store
- Zustand is lightweight vs Redux for auth-only global state
- Persist keeps user logged in across page refreshes

---

### 5. Monolithic API (Not Microservices)

**Decision:** Single Express service with modular structure (routes → controllers → services).

**Rationale:** Assignment scope is a single application. The codebase is structured to allow future service extraction (auth service, task service) if needed.

**Folder structure supports separation of concerns:**
```
routes/ → controllers/ → services/ → models/
```

---

### 6. MongoDB Schema Design

**Users Collection:**
- `name`, `email` (unique), `password` (hashed, select: false), `refreshToken` (hashed)

**Tasks Collection:**
- `title`, `description`, `status`, `priority`, `dueDate`
- `createdBy` → User ref, `assignee` → User ref (optional)
- Compound index on `{ status, assignee, dueDate }` for filter queries

**Assumption:** Single-tenant app (all users see all tasks). Multi-tenancy would add a `tenantId` field to every document.

---

### 7. Error Handling

**Decision:** Custom `AppError` hierarchy + centralized `errorHandler` middleware.

**Pattern:**
```typescript
throw new NotFoundError('Task not found');  // in service
// caught by errorHandler → { success: false, message: '...' }
```

**Rationale:** Consistent API error responses; operational vs programming errors distinguished.

---

### 8. Security Measures

| Measure | Implementation |
|---------|----------------|
| Password hashing | bcrypt (12 rounds) |
| Input validation | express-validator on all write endpoints |
| Rate limiting | 100 req/15 min per IP |
| HTTP headers | Helmet |
| CORS | Restricted to frontend origin |
| NoSQL injection | Mongoose parameterized queries + validation |
| JWT | Signed, short expiry, refresh rotation |

---

### 9. API Documentation

**Decision:** Swagger (OpenAPI 3.0) via swagger-jsdoc + swagger-ui-express.

**Access:** `GET /api/docs`

---

### 10. Docker & CI/CD

- **docker-compose:** MongoDB + backend + frontend (nginx)
- **CI:** GitHub Actions — lint, test, build on push/PR

---

## Assumptions

1. **Single organization** — no multi-tenant isolation required
2. **All authenticated users** can view and manage all tasks (no per-user task visibility)
3. **Email is unique** across the system
4. **File uploads** not in scope for this assignment
5. **Deployment** left to candidate (Render, Railway, Vercel, etc.)

---

## Future Improvements

- Role-based access control (admin vs member)
- Task comments and activity log
- Email notifications on assignment
- Pagination UI on frontend
- E2E tests with Playwright
- Redis caching for task list queries at scale
