# Keystones — Field Service Work Order Management

Spring Boot backend (`com.zidio.keystones`) + React frontend for raising, dispatching and
auditing field-service work orders.

```
.
├── src/main/java/com/zidio/keystones   # Spring Boot API (port 6969)
├── frontend/                           # Vite + React 19 + Tailwind 4 SPA
├── server.mjs                          # dependency-free static server used by the Docker image
└── scripts/verify-contract.mjs         # asserts every frontend call matches a backend route
```

## 1. Backend

```bash
cp .env.example .env          # fill DB_PASSWORD, MAIL_*, JWT_SECRET
./mvnw spring-boot:run        # http://localhost:6969
```

`application.properties` reads every secret from the environment
(`${DB_USERNAME:root}`, `${DB_PASSWORD}`, `${MAIL_USERNAME}`, `${MAIL_PASSWORD}`,
`${JWT_SECRET}`, `${FRONTEND_URL:http://localhost:5173}`).

On first start, a `CommandLineRunner` seeder creates an administrator when no user exists:

| Email                | Password    | Role  |
| -------------------- | ----------- | ----- |
| `admin@keystones.com` | `Admin@1234` | ADMIN |

**Change this password immediately in any shared environment.**

CORS is open for `http://localhost:5173` and `http://localhost:3000` with credentials.

## 2. Frontend

```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173 (proxies /api -> localhost:6969)
npm run build                 # production bundle in frontend/dist
```

Set `VITE_API_BASE_URL` when the API is not same-origin (defaults to `/api` via the dev proxy).

## 3. Work order workflow

```
NEW -> ASSIGNED -> IN_PROGRESS -> COMPLETED -> CLOSED
         |            |   ^          |
         v            v   |          v
      ON_HOLD <-------+   +----------+ (reopen)
   any state -> CANCELLED
```

Every creation, assignment and transition writes a `WorkOrderHistory` row
(`fromStatus`, `toStatus`, `changedBy`, `changedAt`, `note`) rendered as the audit timeline.
Invalid transitions are rejected with `400 Bad Request`.

## 4. API surface

| Area          | Endpoints |
| ------------- | --------- |
| Auth          | `POST /api/user_auth/login\|register\|logout\|forgot-password\|reset-password`, `GET /api/user_auth/me`, `GET /api/user_auth/users`, `PATCH /api/user_auth/users/{id}/role` |
| Work orders   | `GET/POST /api/work-orders`, `GET/PUT/DELETE /api/work-orders/{id}`, `PATCH .../{id}/assign`, `PATCH .../{id}/status`, `GET .../{id}/history`, `GET /api/work-orders/history`, `GET /api/work-orders/dashboard/stats`, `GET /api/work-orders/my-customer` |
| Customers     | `GET /api/customers`, `POST /api/customers/create`, `GET /api/customers/getCus/{id}`, `PUT /api/customers/update/{id}`, `DELETE /api/customers/delete/{id}` |
| Sites         | `GET /api/sites/all/{customerId}`, `POST /api/sites/create`, `PUT /api/sites/update/{id}`, `DELETE /api/sites/delete/{id}` |
| Technicians   | `GET /api/technician/all`, `POST /api/technician/create`, `PUT /api/technician/update/{id}`, `DELETE /api/technician/delete/{id}` |
| Notifications | `POST /api/notifications/send`, `POST /api/email/notify` |

## 5. Verification

```bash
mvn -q -DskipTests compile          # backend compiles
cd frontend && npm run check:contract && npm run build
```

`verify-contract.mjs` parses the Spring controller annotations and fails if the frontend
calls an endpoint that does not exist.

## 6. Deployment

The Docker image builds `frontend/` and serves the SPA on port `3000` with a
dependency-free static server (`server.mjs`) and SPA fallback. The Spring Boot API is a
separate service: point `VITE_API_BASE_URL` at it and give it a MySQL instance.
