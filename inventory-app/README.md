# Sari-Sari Store & Small Shop Inventory Tracker 🇵🇭

A full-stack, mobile-first, installable **Progressive Web App (PWA)** designed specifically for small business owners (like sari-sari store and neighborhood shop owners in the Philippines) to track sales, manage product inventory levels, restock items from their phone, and receive automated SMS alerts when items run low.

Designed with **mobile-first guidelines**, incorporating large 48px+ tap targets, clear green branding colors, and offline sync capability.

---

## 🏗️ Architecture & Features

### 💻 Tech Stack
- **Frontend**: React (Vite) + Tailwind CSS (v4)
- **Backend**: Node.js + Express
- **Database**: Supabase PostgreSQL (Fully integrated with a seamless local-JSON mock fallback if credentials are omitted for instant development)
- **SMS Alerts**: Semaphore API (Philippines SMS gateway provider)

### 🚀 Key Capabilities
- **PWA Support**: Offline-capable, add-to-home-screen ready for Android/iOS with service-worker asset caching.
- **Offline Sync Queue**: Owner can log sales, restock, or add products while offline (e.g. inside a market with bad signal). Actions are queued locally in `localStorage`, update UI states optimistically, and automatically replay/sync when the connection is restored.
- **Semaphore SMS Notification**: Triggers an automated SMS alert to the store owner's mobile number whenever a sale brings a product's stock to or below its custom threshold limit.
- **Success Feedback**: Instantly pops up color-coded toast messages after every successful sale, restock, edit, or connection sync.

---

## 📂 Project Structure

```
inventory-app/
├── backend/           # Node.js + Express server
│   ├── config/        # Database & Supabase configuration
│   ├── middleware/    # Auth token verification middleware
│   ├── routes/        # Auth, Products, Sales, Restock routes
│   ├── services/      # Semaphore SMS integration
│   ├── index.js       # Main server entrypoint
│   ├── seed.js        # DB seeding utility for development
│   └── test-flow.js   # Automated integration test flow
└── frontend/          # React PWA SPA
    ├── public/        # PWA icons & manifest assets
    ├── src/
    │   ├── components/# Layout wrappers, SyncManager, Toast system
    │   ├── pages/     # Login, Dashboard, Product List, Sale, Restock, Edit
    │   ├── utils/     # API request wrapper & local offlineQueue handlers
    │   ├── App.jsx    # React Router routes mapping
    │   └── main.jsx   # Register service worker
```

---

## 🛠️ Getting Started & Setup

### Prerequisites
- Node.js (v18+)
- npm

### 1. Configure the Backend
Navigate to the `backend/` directory from the root:
```bash
cd inventory-app/backend
npm install
```

Copy the environment template and configure your values (or leave them empty to run in local Mock mode instantly!):
```bash
cp .env.example .env
```

#### `.env` Variables:
- `PORT` (default: 5000)
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_API_KEY` (Supabase credential fields)
- `SEMAPHORE_API_KEY` (To send SMS alerts, leaves mock log in console if empty)

Seed the database with default sample products:
```bash
npm run seed
```

Start the backend API server:
```bash
npm run dev
```

### 2. Configure the Frontend
Navigate to the `frontend/` directory from the root:
```bash
cd inventory-app/frontend
npm install
```

Copy the environment template and set your API endpoint:
```bash
cp .env.example .env
```
*(By default: `VITE_API_URL=http://localhost:5000`)*

Start the frontend Vite server:
```bash
npm run dev
```

Open `http://localhost:5173/` on your browser (or use responsive device view to preview mobile responsiveness).

---

## 🔐 Demo Credentials

Use these seeded credentials to log in:
- **Email**: `owner@tindahan.com`
- **Password**: `password123`

*(Staff credential `staff@tindahan.com` with `password123` is also available for limited role access testing)*

---

## 🧪 Verification & Testing

To run automated end-to-end API tests that verify connection, products query, mock SMS triggers, and sales registration:
```bash
cd backend
node test-flow.js
```
*(Output will log successful request cycles, SMS alerts, and residual stock checks)*
