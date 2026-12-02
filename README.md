# MessHunt — Mess & Accommodation Discovery Web Application

MessHunt is a full-stack web application for discovering and managing mess/hostel accommodations. It provides role-based portals for **Students**, **Mess Owners**, and **Admins**.

## Current Architecture

- **Frontend (single):** React + Vite (`frontend/`)
- **Backend:** Node.js + Express (`backend/`)
- **Database:** MongoDB + Mongoose
- **Auth:** JWT (Bearer token) + bcrypt password hashing
- **Maps:** Leaflet / OpenStreetMap (existing frontend map implementation)
- **Production serving:** Express serves the React production build (`frontend/dist`) and SPA fallback; `/api/*` and `/uploads/*` remain backend-served.

> Legacy root HTML/CSS/Vanilla JS frontend files were removed after migration. React + Vite is the only frontend.

## Main Features

- User registration and login (Student/Owner/Admin roles)
- Forgot password / OTP verification / reset password flow (development demo OTP mode, env-controlled; no real email delivery)
- Mess discovery: search by mess name, location, accommodation type, budget, food preference, nearby places, facilities
- Map view and “Locate on Map” behavior (where coordinates/data are available)
- Mess listing cards and details page
- Student: favourites, reviews/ratings, booking/visit requests, dashboard
- Owner: listing management, image uploads, booking/review management, dashboard
- Admin: user/listing moderation, reports, review moderation, dashboard stats
- Protected routes and role-based access control

## Project Structure (high level)

```text
MessHunt/
├── backend/                  # Express API, models, controllers, routes, middleware, config
│   ├── config/
│   ├── controllers/
│   ├── data/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/                 # React + Vite frontend
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── data/
│   │   ├── pages/
│   │   ├── services/
│   │   └── styles/
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── uploads/                  # Uploaded images/files (served at /uploads)
├── assets/                   # Project assets (logos/static assets kept in repo)
├── README.md
└── package.json              # Root metadata (backend/frontend have their own package configs)
```

## Environment Setup

1. Copy `backend/.env.example` to `backend/.env`.
2. Set required values in `backend/.env` (do **not** commit real secrets).

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/messhunt
JWT_SECRET=your_strong_private_secret
JWT_EXPIRES_IN=7d

# Development-only demo OTP for forgot-password flow
# DEMO_OTP_MODE=true
# NODE_ENV=development
```

**Notes:**
- Use a strong, private `JWT_SECRET` in real deployments.
- `DEMO_OTP_MODE` should only be enabled for development/demo and never expose OTPs in production.
- Never commit real `.env` credentials, DB URIs with secrets, or API keys.

## Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend (in a separate terminal)
cd ../frontend
npm install
```

## Run in Development

```bash
# Terminal 1 - Backend (Express API)
cd backend
npm start

# Terminal 2 - Frontend (Vite dev server)
cd frontend
npm run dev -- --host 127.0.0.1 --port 5173
```

## Production Build & Run

```bash
# Build frontend
cd frontend
npm run build

# Start backend (serves frontend/dist + API)
cd ../backend
npm start
```

## Application URLs

| Mode | URL | Notes |
|---|---|---|
| Frontend dev | `http://127.0.0.1:5173/` | Vite dev server; proxies `/api` and `/uploads` to backend |
| Backend API | `http://localhost:5000/` | Express server |
| API health check | `http://localhost:5000/api/health` | Backend health endpoint |
| Production app (via Express) | `http://localhost:5000/` | Serves React build from `frontend/dist` with SPA fallback |

## API / Routing Notes

- Backend API routes are under `/api/*`.
- Uploaded files are served under `/uploads/*`.
- Express SPA fallback serves `frontend/dist/index.html` for non-API client routes, so direct URL navigation/refresh works in production mode.
- Vite dev server handles client routing during development.

## Security / Data Notes

- Do not commit `.env` files or secrets.
- Do not expose JWT secrets, DB credentials, or API keys in docs/code.
- MongoDB data and uploads should be preserved during code/config changes.
- Demo OTP password reset is for development/demo only and is not real email ownership verification.
