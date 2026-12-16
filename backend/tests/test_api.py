import os
import sys
from pathlib import Path

os.environ["DATABASE_URL"] = "sqlite:///./test_disaster_relief.db"

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from fastapi.testclient import TestClient  # noqa: E402
from database import Base, engine  # noqa: E402
from main import app  # noqa: E402


def setup_module():
    test_db = BACKEND_DIR / "test_disaster_relief.db"
    if test_db.exists():
        test_db.unlink()
    Base.metadata.create_all(bind=engine)


def teardown_module():
    engine.dispose()
    test_db = BACKEND_DIR / "test_disaster_relief.db"
    if test_db.exists():
        test_db.unlink()


def test_full_relief_workflow():
    with TestClient(app) as client:
        # 1. Health check
        res = client.get("/health")
        assert res.status_code == 200

        # 2. Seeded admin login
        admin_login = client.post(
            "/auth/login",
            json={"email": "admin@disasterrelief.org", "password": "Relief@123"},
        )
        assert admin_login.status_code == 200
        admin_token = admin_login.json()["access_token"]
        admin_headers = {"Authorization": f"Bearer {admin_token}"}

        # 3. Register a new requester
        reg = client.post(
            "/auth/register",
            json={
                "name": "Meera Nair",
                "email": "meera@example.com",
                "password": "Password123",
                "role": "requester",
                "phone": "+91-99999-00001",
            },
        )
        assert reg.status_code == 201
        req_token = reg.json()["access_token"]
        req_headers = {"Authorization": f"Bearer {req_token}"}

        # 4. AI classify preview
        classify = client.post(
            "/requests/classify",
            json={
                "title": "Need urgent insulin and first aid",
                "description": "Elderly patient bleeding and needs medicine immediately near Kochi",
                "latitude": 9.9854,
                "longitude": 76.2882,
            },
        )
        assert classify.status_code == 200
        assert classify.json()["suggested_category"] == "medical"
        assert classify.json()["suggested_urgency"] == "critical"

        # 5. Submit emergency request
        created = client.post(
            "/requests",
            headers=req_headers,
            json={
                "title": "Urgent medical help and oxygen cylinder",
                "category": "medical",
                "description": "Elderly resident needs oxygen and first aid kits after flood.",
                "latitude": 9.985,
                "longitude": 76.288,
                "location_label": "Kaloor Junction, Kochi",
                "urgency": "critical",
                "people_affected": 3,
            },
        )
        assert created.status_code == 201
        req_id = created.json()["id"]
        assert created.json()["status"] == "pending"

        # 6. Admin verifies request
        verified = client.patch(
            f"/requests/{req_id}/status",
            headers=admin_headers,
            json={"status": "verified"},
        )
        assert verified.status_code == 200
        assert verified.json()["status"] == "verified"

        # 7. Smart matches endpoint returns human-reviewable matches
        matches = client.get(f"/requests/{req_id}/matches", headers=admin_headers)
        assert matches.status_code == 200
        data = matches.json()
        assert data["human_review_required"] is True
        assert len(data["resources"]) >= 1
        assert len(data["shelters"]) >= 1
        assert len(data["volunteers"]) >= 1

        # 8. Unverified NGO cannot add resource; verified admin can assign
        seva_login = client.post(
            "/auth/login",
            json={"email": "seva@disasterrelief.org", "password": "Relief@123"},
        )
        seva_headers = {"Authorization": f"Bearer {seva_login.json()['access_token']}"}
        blocked_res = client.post(
            "/resources",
            headers=seva_headers,
            json={
                "resource_type": "food",
                "name": "Unverified Food Packs",
                "quantity": 50,
                "unit": "packs",
            },
        )
        assert blocked_res.status_code == 403

        # 9. Assign volunteer and complete
        vol_id = data["volunteers"][0]["volunteer_id"]
        assign = client.post(
            "/assignments",
            headers=admin_headers,
            json={"request_id": req_id, "volunteer_id": vol_id, "notes": "Dispatch immediately"},
        )
        assert assign.status_code == 201
        assign_id = assign.json()["id"]

        done = client.patch(
            f"/assignments/{assign_id}/status",
            headers=admin_headers,
            json={"status": "completed", "notes": "Delivered oxygen and first aid"},
        )
        assert done.status_code == 200
        assert done.json()["status"] == "completed"
        assert done.json()["requester_phone"] == "+91-99999-00001"
        assert done.json()["request_description"] is not None

        # 10. Public shelter listing never exposes unverified shelters
        public_shelters = client.get("/shelters")
        assert public_shelters.status_code == 200
        assert all(s["is_verified"] is True for s in public_shelters.json())

        # 11. Admin can change password and log in with new password
        pw_res = client.post(
            "/auth/change-password",
            headers=admin_headers,
            json={"current_password": "Relief@123", "new_password": "MyCustomAdmin#99"},
        )
        assert pw_res.status_code == 200

        old_login = client.post(
            "/auth/login",
            json={"email": "admin@disasterrelief.org", "password": "Relief@123"},
        )
        assert old_login.status_code == 401

        new_login = client.post(
            "/auth/login",
            json={"email": "admin@disasterrelief.org", "password": "MyCustomAdmin#99"},
        )
        assert new_login.status_code == 200

        # 12. Location search & reverse geocode endpoints
        loc_search = client.get("/locations/search?q=Kochi")
        assert loc_search.status_code == 200
        assert len(loc_search.json()) >= 1
        assert "lat" in loc_search.json()[0] and "lon" in loc_search.json()[0]

        loc_rev = client.get("/locations/reverse?lat=9.9312&lon=76.2673")
        assert loc_rev.status_code == 200
        assert "display_name" in loc_rev.json()

        # 13. Photo upload & static serving
        up = client.post(
            "/uploads",
            files={"file": ("evidence.png", b"\x89PNG\r\n\x1a\nfakeimgdata", "image/png")},
        )
        assert up.status_code == 200
        up_url = up.json()["url"]
        fetched = client.get(up_url)
        assert fetched.status_code == 200
        up_file = BACKEND_DIR.parent / "uploads" / up.json()["filename"]
        if up_file.exists():
            up_file.unlink()
