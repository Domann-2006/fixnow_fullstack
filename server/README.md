# FixNow — Backend API

> Node.js + Express + MongoDB REST API powering the FixNow premium home-services marketplace.

---

## Quick Start

```bash
# 1. Install dependencies
cd server
npm install

# 2. Configure environment
cp .env.example .env
# → Edit .env: set MONGO_URI and JWT_SECRET

# 3. Seed the database
npm run seed

# 4. Start dev server (auto-restarts on change)
npm run dev

# 5. Start production server
npm start
```

Health check: `GET http://localhost:5000/api/health`

---

## Project Structure

```
server/
├── index.js                    # Express app bootstrap
├── package.json
├── .env.example                # Environment variable template
│
├── config/
│   └── db.js                   # Mongoose connection
│
├── models/
│   ├── User.js                 # Core user account (customer or artisan)
│   ├── Artisan.js              # Extended artisan profile
│   ├── Service.js              # Service category catalogue
│   └── Booking.js             # Booking lifecycle document
│
├── controllers/
│   ├── authController.js       # signup, login, getMe, refreshToken
│   ├── serviceController.js    # CRUD for services
│   ├── artisanController.js    # list, profile, 5-step onboarding
│   ├── bookingController.js    # create, list, status, review
│   └── userController.js       # profile, password, dashboard
│
├── routes/
│   ├── authRoutes.js
│   ├── serviceRoutes.js
│   ├── artisanRoutes.js
│   ├── bookingRoutes.js
│   └── userRoutes.js
│
├── middleware/
│   ├── authMiddleware.js       # protect, authorize, optionalAuth
│   ├── errorMiddleware.js      # notFound + centralised errorHandler
│   ├── validateMiddleware.js   # express-validator wrapper
│   └── uploadMiddleware.js     # Multer image uploads
│
└── utils/
    └── seed.js                 # Seed script for dev data
```

---

## Environment Variables

| Variable        | Description                              | Example                                    |
|-----------------|------------------------------------------|--------------------------------------------|
| `PORT`          | Server port                              | `5000`                                     |
| `NODE_ENV`      | `development` or `production`            | `development`                              |
| `MONGO_URI`     | MongoDB connection string                | `mongodb://127.0.0.1:27017/fixnow`         |
| `JWT_SECRET`    | Secret used to sign JWTs                 | (use a long random string in production)   |
| `JWT_EXPIRES_IN`| Token expiry                             | `7d`                                       |
| `CLIENT_URL`    | Frontend origin (for CORS)               | `http://localhost:3000`                    |

---

## API Reference

### Authentication

| Method | Endpoint           | Auth     | Description                    |
|--------|--------------------|----------|--------------------------------|
| POST   | /api/auth/signup   | Public   | Register a new user or artisan |
| POST   | /api/auth/login    | Public   | Login and receive JWT          |
| GET    | /api/auth/me       | Required | Get current user profile       |
| POST   | /api/auth/refresh  | Required | Issue a fresh token            |

**Signup body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "secret123",
  "role": "user",
  "phone": "+2348012345678"
}
```

**Login body:**
```json
{
  "email": "john@example.com",
  "password": "secret123"
}
```

**Auth response:**
```json
{
  "success": true,
  "token": "eyJhbGc...",
  "user": { "_id": "...", "name": "...", "email": "...", "role": "user" }
}
```

All protected endpoints require:
```
Authorization: Bearer <token>
```

---

### Services

| Method | Endpoint                    | Auth     | Description                |
|--------|-----------------------------|----------|----------------------------|
| GET    | /api/services               | Public   | List all services          |
| GET    | /api/services/categories    | Public   | List distinct categories   |
| GET    | /api/services/:id           | Public   | Single service + artisans  |
| POST   | /api/services               | Admin    | Create service             |
| PUT    | /api/services/:id           | Admin    | Update service             |
| DELETE | /api/services/:id           | Admin    | Soft-delete service        |

**Query params for GET /api/services:**
- `category` — filter by category name
- `q` — text search
- `page`, `limit` — pagination

---

### Artisans

| Method | Endpoint                    | Auth     | Description                      |
|--------|-----------------------------|----------|----------------------------------|
| GET    | /api/artisans               | Public   | List artisans (with filters)     |
| GET    | /api/artisans/me            | Artisan  | Own artisan profile              |
| GET    | /api/artisans/:id           | Public   | Single artisan profile           |
| PUT    | /api/artisans/onboarding    | Artisan  | Submit onboarding step (1–5)     |
| PUT    | /api/artisans/availability  | Artisan  | Toggle available flag            |

**Query params for GET /api/artisans:**
- `service` — filter by service name or ID
- `city` — filter by city
- `rating` — minimum average rating
- `available` — `"true"` or `"false"`
- `q` — text search on name/bio
- `sort` — `rating` | `jobs` | `price_asc` | `price_desc`
- `page`, `limit`

**Onboarding body (step 3 example):**
```json
{
  "step": 3,
  "primaryService": "Electrical Work",
  "subSpecialties": ["Solar Installation", "Smart Home Wiring"],
  "serviceIds": ["<serviceObjectId>"],
  "callOutFee": 3000,
  "hourlyRate": 5000
}
```

---

### Bookings

| Method | Endpoint                      | Auth            | Description                        |
|--------|-------------------------------|-----------------|------------------------------------|
| POST   | /api/bookings                 | User            | Create a booking                   |
| GET    | /api/bookings/user            | User            | My bookings (as customer)          |
| GET    | /api/bookings/artisan         | Artisan         | My bookings (as artisan)           |
| GET    | /api/bookings/:id             | Owner/Artisan   | Single booking detail              |
| PATCH  | /api/bookings/:id/status      | Artisan/Admin   | Update status                      |
| PATCH  | /api/bookings/:id/cancel      | User/Artisan    | Cancel booking                     |
| POST   | /api/bookings/:id/review      | User            | Submit star rating + comment       |

**Create booking body:**
```json
{
  "artisanId": "<ObjectId>",
  "serviceId": "<ObjectId>",
  "scheduledDate": "2025-08-15",
  "timeSlot": "Morning (8am – 12pm)",
  "address": { "street": "12 Adeola St", "city": "Lagos", "state": "Lagos" },
  "notes": "Please bring your own tools.",
  "estimatedHours": 2
}
```

**Booking status flow:**
```
pending → confirmed → in_progress → completed
        ↘ cancelled
```

---

### Users

| Method | Endpoint                      | Auth   | Description                  |
|--------|-------------------------------|--------|------------------------------|
| GET    | /api/users/profile            | Auth   | Own profile                  |
| PUT    | /api/users/profile            | Auth   | Update name/phone/avatar     |
| PUT    | /api/users/password           | Auth   | Change password              |
| GET    | /api/users/dashboard          | Auth   | Booking stats + recent       |
| GET    | /api/users                    | Admin  | All users (paginated)        |
| PATCH  | /api/users/:id/deactivate     | Admin  | Toggle account active flag   |

---

## Error Response Format

All errors follow the same shape:

```json
{
  "success": false,
  "message": "Human-readable description",
  "errors": [
    { "field": "email", "message": "Please provide a valid email" }
  ]
}
```

| Code | Meaning                            |
|------|------------------------------------|
| 400  | Bad request                        |
| 401  | Unauthenticated / invalid token    |
| 403  | Forbidden (wrong role)             |
| 404  | Resource not found                 |
| 409  | Conflict (duplicate / bad state)   |
| 422  | Validation failed                  |
| 500  | Internal server error              |

---

## Demo Credentials (after `npm run seed`)

| Role    | Email             | Password      |
|---------|-------------------|---------------|
| Admin   | admin@fixnow.com  | Admin@12345   |
| User    | chidi@demo.com    | Demo@12345    |
| User    | amara@demo.com    | Demo@12345    |
| Artisan | emeka@demo.com    | Demo@12345    |
| Artisan | fatima@demo.com   | Demo@12345    |
| Artisan | tunde@demo.com    | Demo@12345    |

---

## Deployment (Render)

1. Create a new **Web Service** on [render.com](https://render.com)
2. Connect your GitHub repo
3. Set:
   - **Root directory:** `server`
   - **Build command:** `npm install`
   - **Start command:** `npm start`
4. Add environment variables from `.env.example`
5. Use a **MongoDB Atlas** free cluster for `MONGO_URI`

---

## Tech Stack

| Layer       | Technology                        |
|-------------|-----------------------------------|
| Runtime     | Node.js 18+                       |
| Framework   | Express 4                         |
| Database    | MongoDB via Mongoose 8            |
| Auth        | JWT (jsonwebtoken) + bcryptjs     |
| Validation  | express-validator                 |
| File upload | Multer (disk → swap for S3)       |
| Dev tooling | nodemon                           |
