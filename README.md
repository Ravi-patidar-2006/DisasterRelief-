# DisasterRelief — Emergency Resource Coordination Platform

A full-stack emergency coordination platform connecting affected citizens, volunteers, verified NGOs, and administrators.

## Tech Stack
- **Frontend:** React 18, Vite, Tailwind CSS v4, Leaflet + OpenStreetMap
- **Backend:** Python FastAPI, SQLAlchemy, JWT Auth, WebSockets
- **Database:** SQLite by default (zero setup); PostgreSQL supported via `DATABASE_URL` in `.env`

## Quick Start

### 1. Backend
```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Demo Accounts (Password: `Relief@123`)
- **Admin:** `admin@disasterrelief.org`
- **Verified NGO:** `ngo@disasterrelief.org`
- **Volunteer:** `volunteer@disasterrelief.org`
- **Requester:** `requester@disasterrelief.org`

## Safety Notes
- Does not replace official emergency services (calls out **112 ERSS** and **NDMA India**).
- Unverified shelters are hidden from public safe-shelter views.
- AI request classification and smart resource matching always require human coordinator review.
