# Gather — Availability Planner

A full-stack availability planning app. Students mark their free times on a weekly grid; admins view the combined heatmap, spot perfect slots (bright green = everyone free), and manage settings.

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18 + Vite + Tailwind CSS |
| Backend | Node.js + Express |
| Database | Supabase (PostgreSQL) |
| Auth | JWT (bcrypt passwords) |

---

## Project Structure

```
availability-app/
├── backend/
│   ├── src/
│   │   ├── index.js            # Express entry point
│   │   ├── supabase.js         # Supabase client
│   │   ├── middleware.js       # JWT + role guards
│   │   └── routes/
│   │       ├── auth.js         # /api/auth/*
│   │       ├── availability.js # /api/availability/*
│   │       ├── settings.js     # /api/settings
│   │       └── users.js        # /api/users (admin)
│   ├── supabase_schema.sql     # Run this in Supabase SQL Editor
│   ├── .env.example
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── AvailabilityGrid.jsx  # Core grid with drag, tooltips, heatmap
    │   │   ├── Navbar.jsx
    │   │   └── ProtectedRoute.jsx
    │   ├── context/
    │   │   └── AuthContext.jsx
    │   ├── pages/
    │   │   ├── Login.jsx
    │   │   ├── Register.jsx
    │   │   ├── StudentDashboard.jsx
    │   │   └── AdminDashboard.jsx
    │   ├── utils/
    │   │   ├── api.js           # Axios instance
    │   │   └── slots.js         # Time slot helpers
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css
    ├── vite.config.js
    ├── tailwind.config.js
    └── package.json
```

---

## Setup

### 1. Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run the contents of `backend/supabase_schema.sql`
3. Copy your **Project URL** and **service_role** key from *Settings → API*

### 2. Backend

```bash
cd backend
cp .env.example .env
# Fill in SUPABASE_URL, SUPABASE_SERVICE_KEY, JWT_SECRET
npm install
npm run dev        # runs on http://localhost:4000
```

### 3. Seed an Admin Account

After the backend is running, call the seed endpoint once:

```bash
curl -X POST http://localhost:4000/api/auth/seed-admin \
  -H "Content-Type: application/json" \
  -d '{
    "secret": "YOUR_JWT_SECRET_VALUE",
    "name": "Admin",
    "email": "admin@yourapp.com",
    "password": "securepassword"
  }'
```

### 4. Frontend

```bash
cd frontend
npm install
npm run dev        # runs on http://localhost:5173
```

The Vite dev server proxies `/api/*` → `http://localhost:4000` automatically.

---

## Features

### Student Dashboard
- Register / login with email + password
- Interactive weekly grid (Mon–Sun, 24h)
- **Click or drag** to select/deselect availability slots
- Save button persists to database
- Stats: total slots selected, hours available

### Admin Dashboard
- **Overview tab** — group heatmap
  - Colour-coded by % of students available
  - **Bright green + glow** = every student is free
  - **Hover tooltip** shows exactly who can and can't make a time
- **Users tab** — list all students, see slot counts, delete users
- **Settings tab** — toggle interval between **30 min** and **1 hour**

---

## API Reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | — | Student registration |
| POST | `/api/auth/login` | — | Login → JWT |
| POST | `/api/auth/seed-admin` | secret | Create admin (one-time) |
| GET | `/api/settings` | JWT | Get current interval |
| PATCH | `/api/settings` | Admin JWT | Update interval (30/60) |
| GET | `/api/availability/mine` | JWT | Get my slots |
| PUT | `/api/availability/mine` | JWT | Replace all my slots |
| GET | `/api/availability/all` | JWT | All slots + user map |
| GET | `/api/users` | Admin JWT | List all users |
| DELETE | `/api/users/:id` | Admin JWT | Remove user |

---

## Environment Variables

```env
# backend/.env
PORT=4000
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_KEY=eyJh...
JWT_SECRET=change-me-to-something-long-and-random
```
