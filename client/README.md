# FixNow — Frontend Client

Static HTML + Vanilla JS frontend connected to the FixNow Express API.
Zero build step — open files directly in a browser or serve with any static server.

---

## Project Structure

```
client/
├── pages/
│   ├── login.html              Auth — login & signup (Customer / Artisan tabs)
│   ├── home.html               Home — greeting, service categories, top artisans
│   ├── services.html           Browse Services — grid with live search + category filter
│   ├── artisans.html           Select Artisan — filtered list, Book Now buttons
│   ├── artisan-profile.html    Artisan Profile — full bio, portfolio, stats, Book Now
│   ├── booking.html            Booking Details — interactive calendar + time slots
│   ├── bookings.html           My Bookings — list with status tabs, cancel, review
│   ├── profile.html            My Profile — edit name/phone, change password, stats
│   └── artisan-onboarding.html Artisan Onboarding — step 3 of 5 (skills & pricing)
│
└── scripts/
    └── api.js                  Shared utilities: API client, Auth, UI helpers, Router
```

---

## Quick Start

### 1. Start the backend
```bash
cd server
npm install
cp .env.example .env   # fill in MONGO_URI
npm run seed           # populate demo data
npm run dev            # runs on :5000
```

### 2. Serve the frontend

**Option A — VS Code Live Server**
Right-click `client/pages/home.html` → Open with Live Server
(ensure CORS allows `http://127.0.0.1:5500` — already in server config)

**Option B — npx serve**
```bash
cd client
npx serve .
# Open http://localhost:3000/pages/login.html
```

**Option C — Python**
```bash
cd client
python3 -m http.server 3000
# Open http://localhost:3000/pages/login.html
```

---

## Page Flow

```
login.html
   │
   ├── (role: user)    → home.html
   │       ├── category click   → services.html
   │       │       └── service click → artisans.html
   │       │               └── Book Now → booking.html → bookings.html
   │       ├── artisan card      → artisan-profile.html
   │       │       └── BOOK NOW  → booking.html
   │       └── bottom nav        → bookings.html / profile.html
   │
   └── (role: artisan) → artisan-onboarding.html → home.html
```

---

## scripts/api.js — Shared Utilities

All pages include `<script src="../scripts/api.js"></script>` which exposes:

| Object | Purpose |
|---|---|
| `API.get(path)` | Authenticated GET to backend |
| `API.post(path, body)` | Authenticated POST |
| `API.put(path, body)` | Authenticated PUT |
| `API.patch(path, body)` | Authenticated PATCH |
| `API.del(path)` | Authenticated DELETE |
| `Auth.isLoggedIn()` | Check JWT presence |
| `Auth.requireAuth()` | Redirect to login if not authed |
| `Auth.getUser()` | Cached user from localStorage |
| `Auth.logout()` | Clear tokens + redirect |
| `BookingDraft.set(data)` | Persist booking state across pages |
| `BookingDraft.get()` | Read booking state |
| `Router.go(page, params)` | Navigate with query params |
| `Router.params()` | Read current URL query params |
| `UI.toast(msg, type)` | Non-intrusive toast notification |
| `UI.setLoading(btn, bool)` | Show spinner on button |
| `UI.currency(n)` | Format as ₦1,234 |
| `UI.stars(rating)` | Render star icons |
| `UI.showError(el, msg)` | Error state inside container |
| `UI.showEmpty(el, msg)` | Empty state inside container |

---

## Authentication Flow

1. User lands on `login.html`
2. Enters email → clicks Continue → password field appears (email-first UX)
3. On success: JWT + user object stored in `localStorage`
4. All API calls attach `Authorization: Bearer <token>` automatically
5. On 401 response: auto-redirect to login

---

## Booking Flow

```
artisans.html        → BookingDraft.set({ artisanId, serviceId, serviceName })
booking.html         → pick date + time slot → POST /bookings
bookings.html        → view status, cancel, leave review
```

`BookingDraft` persists through localStorage so the artisanId survives
the page navigation between artisan selection and booking confirmation.

---

## Demo Accounts (after npm run seed)

| Role    | Email            | Password    |
|---------|------------------|-------------|
| User    | chidi@demo.com   | Demo@12345  |
| Artisan | emeka@demo.com   | Demo@12345  |
| Admin   | admin@fixnow.com | Admin@12345 |

---

## Connecting to Production Backend

In `scripts/api.js`, change:
```js
const API_BASE = 'http://localhost:5000/api';
```
to your deployed API URL (e.g. Render):
```js
const API_BASE = 'https://fixnow-api.onrender.com/api';
```
