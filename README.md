# MediSlot — Clinic Appointment Booking System (ITUE301 Set B)

Full-stack clinic appointment booking platform built with **React (Vite)**, **Express.js**, **MongoDB + Mongoose**, **JWT + bcryptjs**, **node-cache**, and **Node.js EventEmitter**.

---

## 1. MongoDB Setup

1. Ensure MongoDB Server is running locally on `mongodb://127.0.0.1:27017` (or use a MongoDB Atlas connection string).
2. Create `backend/.env` from `backend/.env.example`:
   ```env
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=your_jwt_secret_here
   PORT=5000
   ```
3. Seed initial doctors (including 1 unavailable doctor) and demo accounts:
   ```bash
   cd backend
   npm run seed
   ```
   - Demo Patient: `patient@medislot.com` / `password123`
   - Demo Doctor: `doctor@medislot.com` / `password123`

---

## 2. Backend Run Instructions

```bash
cd backend
npm install
npm start
```
The Express server starts via `node server.js` on `http://localhost:5000`.

---

## 3. Frontend Run Instructions

1. Create `frontend/.env` from `frontend/.env.example`:
   ```env
   VITE_API_URL=http://localhost:5000/api/v1
   ```
2. Install dependencies and start Vite dev server:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

---

## 4. Richardson Maturity Model (Task 3)

This API reaches **Level 2** of the Richardson Maturity Model.  
It exposes distinct resource-oriented URIs (`/api/v1/doctors`, `/api/v1/appointments`, `/api/v1/appointments/:id/cancel`) and uses proper HTTP verbs (`GET`, `POST`, `PATCH`) along with semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without implementing HATEOAS hypermedia links (Level 3).

---

## 5. Lazy Loading Bundle Size Measurement (Task 2)

`DoctorPanel` is loaded with `React.lazy(() => import('./pages/DoctorPanel'))` and `<Suspense fallback={...}>`.

| Build Configuration | Main JS Bundle Size | Separate DoctorPanel Chunk |
| :--- | :--- | :--- |
| **Before Lazy Loading** (eager import) | `269.68 kB` (gzip: `85.24 kB`) | None (bundled into main JS) |
| **After Lazy Loading** (`React.lazy` + `Suspense`) | `270.93 kB` (gzip: `85.76 kB`) | `DoctorPanel-D2QxSrwk.js` — `0.63 kB` (gzip: `0.38 kB`) |

*(Note: Vite adds ~1.2 kB for its dynamic module-preload helper on the first split chunk; `DoctorPanel` is isolated into its own chunk and downloaded only when `/doctor` is opened.)*

---

## 6. In-Memory Cache Timing Evidence (Task 5)

Measured on `GET /api/v1/doctors` using `node-cache` (60s TTL, key `doctors:all`):

| Run # | Cache `MISS` (MongoDB) | Cache `HIT` (`node-cache`) |
| :--- | :--- | :--- |
| Run 1 | `17.26 ms` | `1.84 ms` |
| Run 2 | `4.52 ms` | `0.98 ms` |
| Run 3 | `10.16 ms` | `0.89 ms` |
| **Average** | **`10.65 ms`** | **`1.24 ms`** |

**Interpretation:** Serving `GET /api/v1/doctors` from `node-cache` eliminates the MongoDB network/query round-trip, reducing average server response time from `10.65 ms` to `1.24 ms` (~8.6× faster).

---

## 7. Scaling Analysis: 3 Backend Instances Behind a Load Balancer (Task 5)

When running 3 stateless Express instances behind a load balancer, in-memory `node-cache` causes stale/inconsistent reads across instances (an invalidation `cache.del()` on Instance A leaves Instances B and C serving old doctor availability), and the in-process `EventEmitter` only runs listeners inside the originating instance and loses queued reminders if that process crashes. Additionally, the `findOne` + `create` slot-clash check has a race condition (TOCTOU) when two patients book the same slot simultaneously on different instances. To keep services stateless, replace `node-cache` with a shared **Redis** cache, replace the in-process `EventEmitter` with a durable message broker (**BullMQ/Redis** or **RabbitMQ**), and enforce a **MongoDB partial unique index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` with `partialFilterExpression: { status: { $ne: 'cancelled' } }` so the database atomically rejects concurrent double-bookings.
