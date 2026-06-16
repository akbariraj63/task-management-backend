# Technical Q&A Assignment — Answers

**TruBot AI — Full Stack Lead or Developer (MERN Stack)**

---

## Part 1: Technical Knowledge Assessment

### Section 1: MongoDB & Database Design

#### 1. Schema Design — Multi-tenant SaaS (users, roles, permissions)

**Approach:** Use a **shared database with tenant-scoped documents** (tenantId on every collection).

```javascript
// tenants
{ _id, name, slug, plan, settings, createdAt }

// users (scoped to tenant)
{ _id, tenantId, email, passwordHash, name, roleId, status }

// roles (per tenant or system-wide templates)
{ _id, tenantId, name, permissions: ['tasks:read', 'tasks:write'] }

// permissions (reference collection)
{ _id, key: 'tasks:write', description: '...' }
```

**Data isolation:**
- Every query includes `tenantId` filter — enforced in a Mongoose plugin or repository layer
- Compound unique index: `{ tenantId: 1, email: 1 }`
- Never trust client-supplied tenantId; derive from JWT claims
- Optional: separate databases per enterprise tenant for strict isolation

**Query optimization:**
- Index `{ tenantId: 1, status: 1 }`, `{ tenantId: 1, assignee: 1 }`
- Avoid cross-tenant aggregations without tenant filter

---

#### 2. Performance Optimization — Indexing at Scale

**Single-field indexes:** Best when filtering/sorting on one field (e.g., `email`, `createdAt`).

**Compound indexes:** Multiple fields in one index — supports queries on prefix fields.

```javascript
// Supports: { status }, { status, assignee }, { status, assignee, dueDate }
db.tasks.createIndex({ status: 1, assignee: 1, dueDate: -1 });
```

**When to use compound vs single:**
| Use compound | Use single-field |
|---|---|
| Multi-field filters together | Single-field lookups |
| Sort + filter on same fields | Low-cardinality standalone fields |
| Covered queries (projection from index) | Unique constraints |

**Additional strategies:**
- Use `.explain('executionStats')` to detect COLLSCAN
- Partial indexes for active records only: `{ partialFilterExpression: { status: { $ne: 'archived' } } }`
- TTL indexes for session/expiry data
- Avoid over-indexing (slows writes)

---

#### 3. Aggregation Pipeline — Monthly Active Users by Tenant

```javascript
db.sessions.aggregate([
  {
    $match: {
      startedAt: {
        $gte: ISODate('2025-01-01'),
        $lt: ISODate('2025-02-01')
      }
    }
  },
  {
    $group: {
      _id: { tenantId: '$tenantId', userId: '$userId' },
      totalDuration: { $sum: '$durationSeconds' },
      sessionCount: { $sum: 1 }
    }
  },
  {
    $group: {
      _id: '$_id.tenantId',
      monthlyActiveUsers: { $sum: 1 },
      avgSessionDuration: { $avg: { $divide: ['$totalDuration', '$sessionCount'] } }
    }
  },
  {
    $project: {
      _id: 0,
      tenantId: '$_id',
      monthlyActiveUsers: 1,
      avgSessionDuration: { $round: ['$avgSessionDuration', 2] }
    }
  },
  { $sort: { tenantId: 1 } }
]);
```

---

### Section 2: Express.js & Node.js Backend

#### 4. Middleware Architecture

**Recommended order (first → last):**

```
1. Security (helmet, cors)
2. Body parsing (express.json)
3. Rate limiting
4. Request logging
5. Authentication (verify JWT → attach req.user)
6. Authorization / RBAC (check permissions for route)
7. Validation (express-validator)
8. Route handlers
9. 404 handler
10. Global error handler (4-arg middleware)
```

**Why order matters:**
- Auth must run before RBAC and protected routes
- Validation after auth if rules depend on user role
- Error handler must be last to catch all thrown errors
- Rate limiting early to reject abuse before expensive work

---

#### 5. REST vs GraphQL for 8–10 Microservices

| Factor | REST | GraphQL |
|--------|------|---------|
| Simple CRUD | ✅ Excellent | Overkill |
| Multiple clients, varied data needs | Multiple round trips | ✅ Single query |
| Team familiarity | Higher | Learning curve |
| Caching | HTTP cache friendly | Complex |
| Service boundaries | Clear per resource | Federation needed |

**Recommendation for 8–10 microservices:**
- **REST** for service-to-service and simple domains
- **GraphQL gateway (Apollo Federation)** if mobile/web need flexible aggregated views
- **Event-driven (Kafka/RabbitMQ)** for async cross-service workflows

**Decision factors:** Client diversity, over/under-fetching pain, team skills, caching needs, API versioning strategy.

---

#### 6. Callbacks vs Promises vs Async/Await

| Pattern | Pros | Cons |
|---------|------|------|
| Callbacks | Simple, native | Callback hell, error handling inconsistent |
| Promises | Chainable, `.catch()` | Verbose chains |
| Async/await | Readable, try/catch | Easy to forget await |

**Error propagation in nested async:**
```javascript
// Prefer async/await with try/catch
async function processOrder(orderId) {
  try {
    const order = await Order.findById(orderId);
    const payment = await chargePayment(order);
    await fulfillOrder(order, payment);
  } catch (err) {
    logger.error(err);
    throw err; // or handle gracefully
  }
}

// Or Promise.all for parallel independent ops
const [user, tasks] = await Promise.all([
  User.findById(id),
  Task.find({ userId: id })
]);
```

---

#### 7. Memory Leaks in Node.js

**Common causes:**
- Global variables holding growing arrays/maps
- Unremoved event listeners (`EventEmitter.on` without `.off`)
- Closures retaining large scopes
- Timers/intervals not cleared
- Caching without eviction (unbounded Map)
- Socket connections not closed

**Identification (production):**
- `node --inspect` + Chrome DevTools heap snapshots
- `clinic doctor` / `clinic heapprofiler`
- Monitor `process.memoryUsage()` over time
- APM tools (Datadog, New Relic)

**Fixes:**
- Remove listeners on cleanup
- Use `WeakMap` for caches tied to object lifecycle
- Set max cache size (LRU)
- Graceful shutdown: close DB, HTTP server, sockets
- Stream large files instead of buffering

---

## Part 2: React & Full Stack Integration

### Section 1: React & Frontend Architecture

#### 8. Redux vs Context API vs Zustand (50+ components)

| Solution | Best for |
|----------|----------|
| **Redux Toolkit** | Complex global state, time-travel debugging, middleware (thunks, sagas), large teams |
| **Context API** | Theme, locale, auth user — infrequent updates, shallow tree |
| **Zustand** | Medium complexity, minimal boilerplate, selective subscriptions |

**Recommendation:**
- **Zustand or Redux Toolkit** for app-wide task/user state at 50+ components
- **Context** only for theme/i18n (avoid re-render issues with frequent updates)
- **Local state** for form UI, modals

---

#### 9. React Performance — Slow Load & Sluggish UI

**Debugging strategy:**
1. **Measure:** Lighthouse, React DevTools Profiler, Web Vitals (LCP, INP)
2. **Bundle analysis:** `vite-bundle-visualizer` / webpack-bundle-analyzer
3. **Network:** Waterfall in DevTools — large payloads, missing compression

**Optimizations:**
- Code splitting: `React.lazy()` + `Suspense` per route
- Tree-shake dependencies; replace heavy libs
- Memoize expensive components: `React.memo`, `useMemo`, `useCallback`
- Virtualize long lists (`react-window`)
- Optimize images (WebP, lazy load)
- Server-side rendering or static generation if SEO/TTI critical
- Debounce search/filter inputs
- Move derived state out of render

---

#### 10. Reusable Table Component Design

**Props:**
```typescript
interface DataTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  loading?: boolean;
  pagination?: { page: number; pageSize: number; total: number; onChange: (p) => void };
  sort?: { field: string; direction: 'asc' | 'desc'; onChange: (s) => void };
  filters?: FilterConfig[];
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
}
```

**Hooks:**
- `useTableSort()` — sort state + handler
- `useTablePagination()` — page/limit state
- `useTableFilters()` — filter state with debounced apply
- `useColumnVisibility()` — persisted column preferences

**Features:** Controlled components, render props for custom cells, accessible `<table>` semantics.

---

#### 11. HOC vs Render Props vs Custom Hooks

| Pattern | Use case | Example |
|---------|----------|---------|
| **HOC** | Cross-cutting concerns wrapping components | `withAuth(Component)` — inject user prop |
| **Render Props** | Share stateful logic with flexible UI | `<DataProvider render={(data) => <List data={data} />} />` |
| **Custom Hooks** | Reusable stateful logic (preferred today) | `useAuth()`, `useFetch(url)`, `useDebounce(value)` |

**Modern preference:** Custom hooks replace most HOC/render-prop patterns with cleaner composition.

---

### Section 2: Full Stack Integration

#### 12. Real-time Notifications — WebSockets vs SSE vs Polling

| Approach | Pros | Cons |
|----------|------|------|
| **WebSockets** | Bidirectional, low latency | Connection management, scaling (sticky sessions / Redis adapter) |
| **SSE** | Simple, auto-reconnect, HTTP-friendly | Server → client only |
| **Polling** | Easiest, stateless | High latency, wasted requests |

**MERN recommendation:** Socket.io for bidirectional task updates; SSE for notification feed if one-way suffices.

**Scaling:** Socket.io with Redis adapter across multiple Node instances.

---

#### 13. Large File Uploads (100MB+) with Progress & Resumable Upload

**Frontend:**
- Chunk files (e.g., 5MB chunks) with `Blob.slice()`
- Track progress per chunk; display overall %
- Use presigned URLs (S3/GCS) for direct upload to object storage
- Library: `tus-js-client` or `uppy` for resumable uploads

**Backend:**
- Initiate upload → return uploadId + presigned URLs per chunk
- Complete multipart upload on final chunk
- Queue virus scan (ClamAV) via job queue (Bull/BullMQ)
- Store metadata in MongoDB; files in object storage

**Flow:**
```
Client → POST /uploads/init → uploadId
Client → PUT chunks to S3 (presigned)
Client → POST /uploads/complete → trigger scan job
Worker → scan → update status → notify client via WebSocket
```

---

#### 14. Multi-layer Caching — E-commerce

| Layer | What to cache | TTL |
|-------|---------------|-----|
| **Browser** | Static assets (JS/CSS/images), product images | Long (hash in filename) |
| **CDN** | Static assets, product images, category pages | Hours–days |
| **Redis** | Product catalog, session cart, hot search results, API responses | Minutes–hours |
| **MongoDB** | Materialized views, denormalized product summaries | Updated on write |

**Cache invalidation:** Event-driven purge on product update (publish to Redis pub/sub → CDN purge API).

**Don't cache:** User-specific cart/checkout, payment data, personalized pricing without user key.

---

## Part 3: System Design & Architecture

#### 15. Monolith → Microservices

**Identify boundaries (Domain-Driven Design):**
- Auth Service, User Service, Task Service, Notification Service, Billing Service
- Bounded contexts with clear ownership

**Inter-service communication:**
- Sync: REST/gRPC for queries needing immediate response
- Async: Message queue (RabbitMQ/Kafka) for events (task.created → notify)

**Shared auth:**
- Central Auth Service issues JWT; other services validate signature
- API Gateway validates token once, forwards claims

**Data consistency:**
- Saga pattern for distributed transactions
- Eventual consistency with outbox pattern
- Avoid shared databases; each service owns its data

---

#### 16. Scale 1,000 → 100,000 Concurrent Users

| Concern | Solution |
|---------|----------|
| **Load balancing** | ALB/nginx, multiple API instances, health checks |
| **Database** | Read replicas for reads; sharding by tenantId if needed |
| **Sessions** | Stateless JWT or Redis session store (not in-memory) |
| **Static assets** | CDN (CloudFront/Cloudflare) |
| **WebSockets** | Redis adapter for Socket.io horizontal scaling |
| **Caching** | Redis for hot data |
| **Auto-scaling** | Kubernetes HPA or cloud auto-scaling groups |

---

#### 17. Error Handling & Monitoring

| Layer | Tools / Patterns |
|-------|------------------|
| **Frontend** | Error boundaries, Sentry, toast notifications, retry logic |
| **Backend** | Centralized error handler, structured logging (Winston/Pino), Sentry |
| **Database** | Slow query logs, MongoDB Atlas monitoring |
| **Infrastructure** | Prometheus + Grafana, Datadog, PagerDuty alerts |

**Patterns:** Correlation IDs across requests, log levels (error/warn/info), alert on error rate spikes, health check endpoints.

---

## Part 4: Security & Best Practices

#### 18. JWT with Refresh Tokens

**Storage:**
- **Access token:** Memory (Zustand/state) — not localStorage (XSS risk)
- **Refresh token:** HttpOnly, Secure, SameSite cookie OR encrypted storage with rotation

**Frontend expiration handling:**
- Axios interceptor catches 401 → call `/auth/refresh` → retry original request
- On refresh failure → redirect to login
- Proactive refresh before expiry (optional timer)

**Backend:**
- Short access token TTL (15 min)
- Rotate refresh token on each use
- Invalidate refresh token on logout (DB blacklist or delete)

---

#### 19. Security Vulnerabilities

**NoSQL Injection:**
- Use Mongoose with typed schemas
- Validate/sanitize input with express-validator
- Never pass raw `req.body` to `$where` or `$regex` from user input

**XSS:**
- Escape output in templates; React escapes by default
- Sanitize HTML if using `dangerouslySetInnerHTML` (DOMPurify)
- Content-Security-Policy headers

**CSRF:**
- SameSite cookies
- CSRF tokens for cookie-based auth
- JWT in Authorization header (not vulnerable to CSRF)

**Rate limiting & DDoS:**
- express-rate-limit per IP
- WAF (Cloudflare/AWS WAF)
- CAPTCHA on auth endpoints after N failures

---

#### 20. GDPR-Compliant Data Deletion

**Strategy:**
1. **Data mapping:** Document all collections/services holding PII
2. **Deletion API:** `DELETE /users/:id/gdpr` — authenticated + verified
3. **Orchestration:** Saga/event to propagate deletion to all microservices
4. **MongoDB:** Delete or anonymize across collections in transaction where possible
5. **Backups:** Retention policy; exclude deleted users from restore
6. **Audit log:** Record deletion request (without retaining PII)
7. **Third parties:** Trigger deletion webhooks (email provider, analytics)
8. **Grace period:** Optional 30-day soft delete before hard delete

---

## Part 5: Leadership & Code Quality

#### 21. Code Review — Issues in Snippet

```javascript
app.get('/api/users/:id', async (req, res) => {
  const user = await User.findById(req.params.id);
  res.json(user);
});
```

**Issues:**
1. **No authentication** — endpoint is public
2. **No authorization** — any user can fetch any user by ID
3. **No input validation** — invalid ObjectId throws unhandled error
4. **No error handling** — no try/catch, no 404 if user not found
5. **Password leak risk** — returns full user document including password hash
6. **No rate limiting**
7. **Inconsistent response format** — no `{ success, data }` wrapper

**Fixed version:**
```javascript
app.get('/api/users/:id', authenticate, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw new ValidationError('Invalid user ID');
    }
    const user = await User.findById(req.params.id).select('name email');
    if (!user) throw new NotFoundError('User not found');
    res.json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
});
```

---

#### 22. Team Standards (Lead Developer)

**Coding standards:**
- ESLint + Prettier in CI (fail on lint errors)
- TypeScript strict mode
- Conventional Commits
- ADRs (Architecture Decision Records) for major choices

**Git workflow:**
- Trunk-based or GitFlow: `main` protected, feature branches `feature/TICKET-123-desc`
- PR required, no direct push to main
- Squash merge for clean history

**Code review:**
- PR template (what, why, how to test)
- At least 1 approval required
- Review checklist: security, tests, docs, breaking changes
- Rotate reviewers for knowledge sharing

---

#### 23. Technical Debt Prioritization

**Framework:**
1. **Assess impact:** Does debt block features or cause incidents?
2. **Quantify cost:** Time lost per sprint on workarounds
3. **Allocate capacity:** 20% sprint capacity for debt (boy scout rule)
4. **Prioritize:** High-impact + low-effort first (quick wins)
5. **Bundle with features:** Refactor auth while adding OAuth
6. **Communicate:** Debt register visible to stakeholders
7. **Prevent:** Definition of Done includes tests + no new lint violations

---

#### 24. Mentoring Junior on React Hooks

**Approach:**
1. **Assess gaps:** useState vs useEffect vs custom hooks — pair programming session
2. **Rules of hooks:** Only at top level, only in React functions
3. **useEffect pitfalls:** Dependency array, cleanup functions — common bug source
4. **Exercises:** Convert class component to hooks; build `useFetch` together
5. **Resources:** React docs, Kent C. Dodds blog, internal examples
6. **Code review feedback:** Gentle, specific, with suggested fix
7. **Gradual ownership:** Small hook-based tasks → larger features
8. **Check-ins:** Weekly 1:1 on progress and blockers

---

*End of Technical Q&A Answers*
