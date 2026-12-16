<p align="center">
  <img src="frontend/public/disaster-relief-logo.png" alt="DisasterRelief Logo" width="380" />
</p>

# DisasterRelief — Emergency Resource Coordination Platform

A full-stack emergency coordination platform connecting **affected citizens**, **volunteers**, **verified NGOs**, and **administrators** into one transparent relief workflow.

## System Architecture & Workflow

![DisasterRelief System Architecture and Workflow](docs/workflow-diagram.svg)

### End-to-End Relief Workflow

```mermaid
flowchart LR
  A["1. Citizen Reports Need\n(GPS Pin, Photo, Urgency)"] --> B["2. AI Classifier & Duplicate Check\n(Human Reviewable)"]
  B --> C["3. Admin / NGO Verification\n(Approve & Moderate)"]
  C --> D["4. Smart Matching & Dispatch\n(Supplies, Shelters, Volunteers)"]
  D --> E["5. Live Tracking & Resolution\n(WebSockets + Audit Logs)"]
```

1. **Report Emergency (`/report`):** Affected citizens submit location (via OpenStreetMap autocomplete, GPS, or map click), category, urgency, people affected, description, and optional photo evidence.
2. **AI Triage & Duplicate Detection:** Built-in classifier previews category/urgency and flags nearby duplicate reports within 3.5 km (always requires human review before dispatch).
3. **Verify & Moderate (`/admin`):** Administrators verify NGOs, volunteers, shelters, and incoming emergency requests.
4. **Smart Resource Matching (`/ngo`):** Verified NGOs and coordinators match requests against verified supply stock, confirmed safe shelters, and available volunteers, then assign assistance.
5. **Field Execution & Live Updates (`/volunteer`, `/map`):** Volunteers view full requester contact/location details, update task progress (`Accepted`, `En Route`, `Completed`), and live WebSocket alerts notify requesters and coordinators in real time.

## Tech Stack
- **Frontend:** React 18, Vite, Tailwind CSS v4, Leaflet + OpenStreetMap
- **Backend:** Python FastAPI, SQLAlchemy, JWT Auth, WebSockets
- **Database:** SQLite by default (zero setup); PostgreSQL supported via `DATABASE_URL` in `.env`

## Quick Start (Local)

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

## Deploy on Render (Blueprint)
This repository includes [`render.yaml`](render.yaml) to deploy both the **FastAPI Backend** (`disaster-relief-api`) and **React Static Site** (`disaster-relief-web`) from one GitHub repository:
1. Push this repo to GitHub.
2. On Render, click **New + -> Blueprint** and select the repository.
3. Set `ADMIN_INITIAL_PASSWORD` in Render environment variables (or update it later inside `/admin` -> **Admin Password**).

## User Roles & Access
- **Citizens / Volunteers / NGOs:** Register and log in via `/register` and `/login`.
- **Admin Coordinator:** Sign in via the **Admin Login** tab on `/login` using privately configured administrator credentials (`ADMIN_INITIAL_PASSWORD` environment variable, updatable anytime in `/admin` -> **Admin Password**).

## Safety Notes
- Does not replace official emergency services (links to **112 ERSS** and **NDMA India**).
- Unverified shelters are hidden from public safe-shelter views.
- AI request classification and smart resource matching always require human coordinator review.
