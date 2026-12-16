<p align="center">
  <img src="frontend/public/disaster-relief-logo.png" alt="DisasterRelief Logo" width="400" />
</p>

# DisasterRelief — Emergency Resource Coordination Platform

**One Platform. Coordinated Relief. Stronger Communities.**

DisasterRelief is a full-stack emergency response and resource coordination web application built with **React + Vite + Tailwind CSS + Leaflet** on the frontend and **Python FastAPI + SQLAlchemy + WebSockets** on the backend. It brings affected citizens, volunteers, relief NGOs, and administrators onto a single transparent platform to report urgent needs, verify requests, match nearby resources, dispatch support, and track aid delivery in real time.

---

## 1. Real-World Problem & Motivation

During floods, fires, landslides, earthquakes, and urban emergencies:
- Help requests are scattered across phone calls, social media, and messaging groups.
- Affected citizens struggle to locate verified safe shelters and clean supplies.
- Relief organizations lack visibility into where critical shortages are concentrated.
- Volunteers do not have a unified view of approved tasks or requester contact details.
- Duplicate or unverified reports waste scarce rescue boats, medical kits, and rations.

DisasterRelief centralizes emergency reporting, verification, smart resource matching, live geospatial mapping, and audit logging in one coordinated workflow.

---

## 2. System Architecture & End-to-End Workflow

![DisasterRelief System Architecture and Workflow](docs/workflow-diagram.svg)

### Complete 5-Step Relief Workflow

```mermaid
flowchart LR
  A["1. Citizen Reports Need\n(Location Search, GPS, Photo, Urgency)"] --> B["2. AI Triage & Duplicate Check\n(Human Reviewable Only)"]
  B --> C["3. Admin / NGO Verification\n(Approve & Moderate)"]
  C --> D["4. Smart Matching & Dispatch\n(Verified Supplies, Shelters, Volunteers)"]
  D --> E["5. Field Execution & Live Tracking\n(WebSockets + Audit Logs)"]
```

1. **Report Emergency (`/report`):** Citizens submit a title, category (`rescue`, `medical`, `water`, `food`, `shelter`), urgency (`low`, `medium`, `high`, `critical`), number of people affected, description, and optional photo evidence. Location is captured effortlessly using **OpenStreetMap Nominatim autocomplete suggestions**, browser **GPS**, or clicking directly on the interactive **Leaflet map** (with automatic reverse geocoding).
2. **AI Triage & Duplicate Detection (`backend/services/ai_matcher.py`):** Before and upon submission, the built-in classifier suggests category and urgency with a confidence score and checks for potentially duplicate active requests within a **3.5 km** radius. All AI suggestions are strictly advisory and require human verification.
3. **Verification & Moderation (`/admin`, `/ngo`):** Administrators verify NGOs, volunteers, shelters, and incoming emergency reports before public display or dispatch.
4. **Smart Resource Matching & Assignment (`/ngo`):** Verified NGOs and coordinators inspect ranked matches across verified supply inventories, confirmed safe shelters with free beds, and verified available volunteers (scored by category match + Haversine distance) and assign teams.
5. **Live Tracking & Resolution (`/volunteer`, `/my-requests`, `/map`):** Volunteers view full requester contact details, location links, and uploaded evidence, update task status (`accepted`, `en_route`, `completed`, `declined`) with field notes, and trigger real-time WebSocket updates and persistent notifications.

---

## 3. User Roles & Capabilities

| Role | Dashboard Route | Key Capabilities |
| :--- | :--- | :--- |
| **Citizen / Requester** | `/my-requests`, `/report` | Register/log in, submit emergency reports with map pin & photo, preview AI classification, track live request status & resolution notes, receive notifications. |
| **Volunteer** | `/volunteer` | Manage phone/skills/availability/city profile, view approved tasks & assigned calls with full requester contact/location/photo, self-accept tasks, edit status & field notes. |
| **NGO / Relief Org** | `/ngo` | Register organization for admin verification, publish & manage relief supply stock (gated behind verification), review requests, view Smart Match recommendations, assign volunteers. |
| **Admin Coordinator** | `/admin` | Verify or reject NGOs, volunteers, and shelters; moderate emergency requests; monitor full operations map; view analytics charts & KPIs; inspect audit/activity logs; update admin password. |

---

## 4. Key Implemented Features

- **Unified Role-Based Authentication (`/login`, `/register`):** JWT-authenticated access with bcrypt password hashing, public registration restricted to `requester`, `volunteer`, and `ngo` roles, and an integrated **Admin Login** tab on `/login`.
- **Interactive Live Map (`/map`):** Powered by **Leaflet + OpenStreetMap** (zero external API keys required) with category filters, toggleable layers for verified requests, confirmed safe shelters, and NGO supply hubs, plus clickable popups showing details and uploaded photos.
- **Location Autocomplete & Reverse Geocoding (`/locations/search`, `/locations/reverse`):** Powered by OpenStreetMap Nominatim with built-in Indian city fallback data so citizens never need to know raw latitude/longitude numbers.
- **Photo Evidence Upload (`/uploads`):** Multipart image upload stored locally on the backend (`uploads/`) and displayed across Citizen, Volunteer, NGO, Admin, Home, and Live Map views.
- **AI Emergency Classifier & Smart Matcher:**
  - `classify_emergency_text`: Scans title and description keywords to suggest category, urgency, and confidence (`0.45`–`0.96`).
  - `detect_potential_duplicate`: Computes Haversine distance (`<= 3.5 km`) and token overlap to flag potential duplicate reports.
  - `match_resources_for_request`: Ranks verified NGO supplies (`+50` type match, `+0..30` proximity bonus), open verified shelters, and verified available volunteers.
- **Real-Time WebSockets & Notifications (`/ws`, `/notifications`):** Broadcasts live request, assignment, resource, and verification events across connected dashboards.
- **Admin Analytics & Audit Logs (`/analytics/dashboard`, `/activity-logs`):** Tracks request counts by status/category/urgency, supply stockpiles, shelter bed availability, and every login, verification, and status action.

---

## 5. Database Design

Defined with SQLAlchemy ORM in [`backend/models.py`](backend/models.py) (defaults to local SQLite for zero-config startup; supports PostgreSQL via `DATABASE_URL`):

- `users`: `id`, `name`, `email`, `password_hash`, `role`, `phone`, `created_at`
- `organizations`: `id`, `owner_user_id`, `name`, `registration_number`, `address`, `city`, `latitude`, `longitude`, `contact_phone`, `verification_status`, `verified_by`
- `volunteers`: `id`, `user_id`, `skills`, `availability`, `city`, `latitude`, `longitude`, `verification_status`
- `emergency_requests`: `id`, `user_id`, `title`, `category`, `ai_suggested_category`, `ai_confidence`, `ai_reasoning`, `potential_duplicate_of_id`, `description`, `latitude`, `longitude`, `location_label`, `urgency`, `status`, `people_affected`, `photo_url`, `completion_notes`, `verified_by`
- `resources`: `id`, `organization_id`, `resource_type`, `name`, `quantity`, `unit`, `availability`, `location_label`, `latitude`, `longitude`
- `shelters`: `id`, `organization_id`, `name`, `address`, `city`, `latitude`, `longitude`, `capacity`, `occupied`, `status`, `is_verified`, `contact_phone`
- `assignments`: `id`, `request_id`, `volunteer_id`, `organization_id`, `assigned_by`, `status`, `notes`, `assigned_at`, `updated_at`
- `notifications`: `id`, `user_id`, `title`, `message`, `type`, `read_status`, `related_request_id`, `created_at`
- `activity_logs`: `id`, `user_id`, `user_name`, `role`, `action`, `entity_type`, `entity_id`, `details`, `timestamp`

---

## 6. API Endpoints Overview

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/auth/register`, `/auth/login` | User registration & JWT login |
| `GET` | `/auth/me` | Fetch authenticated user profile |
| `POST` | `/auth/change-password` | Update current user/admin password |
| `POST` | `/requests/classify` | Preview AI category, urgency & duplicate check |
| `POST` | `/requests` | Submit emergency assistance request |
| `GET` | `/requests`, `/requests/{id}` | List / inspect requests (privacy-masked for public viewers) |
| `GET` | `/requests/{id}/matches` | Get Smart Match suggestions for coordinators |
| `PATCH` | `/requests/{id}/status` | Verify, reject, or update request status |
| `GET` | `/locations/search`, `/locations/reverse` | Location autocomplete & coordinate-to-address lookup |
| `POST` | `/uploads` | Upload emergency photo evidence |
| `POST`, `GET` | `/volunteers/profile`, `/volunteers/tasks` | Manage volunteer profile & view approved tasks |
| `POST`, `GET`, `PATCH` | `/assignments`, `/assignments/{id}/status` | Assign teams & update task progress |
| `POST`, `GET`, `PATCH` | `/organizations/register`, `/organizations`, `/organizations/{id}/verify` | Register & admin-verify NGOs |
| `POST`, `GET`, `PATCH` | `/resources`, `/resources/{id}` | Manage verified NGO supply inventory |
| `GET`, `POST`, `PATCH` | `/shelters`, `/shelters/{id}/verify` | Manage & verify safe shelters |
| `GET` | `/analytics/dashboard`, `/activity-logs`, `/notifications` | Admin metrics, audit logs & user alerts |
| `WS` | `/ws` | Real-time status & notification stream |

---

## 7. Project Folder Structure

```text
DisasterRelief/
├── backend/
│   ├── routers/
│   │   ├── analytics.py       # Dashboard KPIs, notifications, audit logs
│   │   ├── auth.py            # Register, login, JWT profile, password update
│   │   ├── locations.py       # OpenStreetMap Nominatim search & reverse lookup
│   │   ├── organizations.py   # NGO registration & verification
│   │   ├── requests.py        # Emergency reporting, AI preview & moderation
│   │   ├── resources.py       # Supplies & verified shelters
│   │   └── volunteers.py      # Volunteer profiles, tasks & assignments
│   ├── services/
│   │   ├── ai_matcher.py      # Keyword classifier, duplicate check, smart matcher
│   │   ├── audit.py           # Activity logging & notification helpers
│   │   └── ws_manager.py      # WebSocket connection manager
│   ├── tests/
│   │   └── test_api.py        # End-to-end API workflow tests
│   ├── auth.py                # Password hashing & role-based JWT guards
│   ├── database.py            # SQLAlchemy engine & env config
│   ├── main.py                # FastAPI entrypoint, CORS, static uploads, WS
│   ├── models.py              # Database ORM models
│   ├── schemas.py             # Pydantic validation schemas
│   ├── seed.py                # Initial sample data seeder
│   └── requirements.txt
├── frontend/
│   ├── public/
│   │   └── disaster-relief-logo.png
│   ├── src/
│   │   ├── components/        # MapView, Navbar, SafetyBanner, StatusBadge
│   │   ├── context/           # AuthContext + WebSocket listener
│   │   ├── pages/             # Home, Login, Register, ReportEmergency, LiveMap, Dashboards
│   │   ├── services/          # API fetch, upload & asset URL helpers
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── docs/
│   └── workflow-diagram.svg   # System architecture & workflow diagram
├── uploads/                   # Local uploaded emergency photos
├── .env.example               # Environment variable template
├── render.yaml                # Render Blueprint (API + Static Site)
├── start.ps1                  # Windows one-step local launcher
└── README.md
```

---

## 8. Technology Stack

- **Frontend:** React 18, React Router, Vite 6, Tailwind CSS v4, Lucide Icons, Leaflet + React-Leaflet + OpenStreetMap
- **Backend:** Python 3.13, FastAPI, SQLAlchemy 2, Pydantic v2, Python-JOSE (JWT), Passlib/Bcrypt, HTTPX, WebSockets
- **Database:** SQLite (default zero-config) / PostgreSQL (production via `DATABASE_URL`)

---

## 9. Local Setup & Testing

### Prerequisites
- Python 3.10+
- Node.js 18+

### 1. Configure Environment (Optional)
Copy `.env.example` to `.env` and customize values such as `SECRET_KEY`, `DATABASE_URL`, and `ADMIN_INITIAL_PASSWORD`.

### 2. Backend Setup
```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS/Linux:
# source venv/bin/activate
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. On Windows, you can also run `./start.ps1` from the project root to launch both servers together.

### 4. Run Automated Tests & Production Build
```bash
# Backend API integration test suite
cd backend
pytest -v

# Frontend production bundle
cd ../frontend
npm run build
```

---

## 10. Deploying on Render

This repository includes [`render.yaml`](render.yaml) to deploy both services from a single GitHub repository:

1. Push the repository to GitHub.
2. In the Render dashboard, select **New + -> Blueprint** and connect your repository.
3. Render provisions:
   - **`disaster-relief-api`** (Python Web Service from `backend/`)
   - **`disaster-relief-web`** (Static Site from `frontend/` with SPA rewrite `/* -> /index.html` and `VITE_API_URL` linked automatically)
4. Configure your private environment variables in Render (`ADMIN_INITIAL_PASSWORD`, and optionally `DATABASE_URL` for PostgreSQL and `CORS_ORIGINS`).

---

## 11. Safety, Privacy & Real-World Safeguards

- **Not a Replacement for Emergency Services:** A persistent Life-Safety Notice directs users in immediate danger to **112 ERSS** (`https://112.gov.in/`) and **NDMA India** (`https://ndma.gov.in/`).
- **Verified Shelters Only:** Unverified shelters are excluded from public safe-shelter listings until confirmed by an administrator.
- **Organization Verification Gate:** Unverified NGOs cannot publish or claim relief resources or coordinate assignments.
- **Location & Identity Privacy:** Public/unauthenticated map endpoints mask precise coordinates and hide requester names and phone numbers; full details are visible only to authorized responders and the requester.
- **Human-in-the-Loop AI:** AI category/urgency classification and resource matching are strictly advisory and never auto-dispatch responders.
- **Audit Trail:** Administrative actions, verifications, logins, and status changes are recorded in `activity_logs`.
