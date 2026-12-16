import os
from sqlalchemy.orm import Session

from auth import hash_password
from models import (
    ActivityLog,
    Assignment,
    EmergencyRequest,
    Notification,
    Organization,
    Resource,
    Shelter,
    User,
    VolunteerProfile,
)


def seed_database(db: Session) -> None:
    if db.query(User).first() is not None:
        return

    demo_pw = hash_password("Relief@123")
    admin_pw = hash_password(os.getenv("ADMIN_INITIAL_PASSWORD", "Relief@123"))

    admin = User(
        name="Ravi Nandan Kulmi",
        email="admin@disasterrelief.org",
        password_hash=admin_pw,
        role="admin",
        phone="+91-98100-11200",
    )
    ngo_user_1 = User(
        name="Dr. Priya Nair",
        email="ngo@disasterrelief.org",
        password_hash=demo_pw,
        role="ngo",
        phone="+91-98450-22334",
    )
    ngo_user_2 = User(
        name="Rohan Deshmukh",
        email="seva@disasterrelief.org",
        password_hash=demo_pw,
        role="ngo",
        phone="+91-98220-44556",
    )
    vol_user_1 = User(
        name="Kabir Sharma",
        email="volunteer@disasterrelief.org",
        password_hash=demo_pw,
        role="volunteer",
        phone="+91-98711-55667",
    )
    vol_user_2 = User(
        name="Ananya Iyer",
        email="ananya.vol@disasterrelief.org",
        password_hash=demo_pw,
        role="volunteer",
        phone="+91-98401-66778",
    )
    req_user_1 = User(
        name="Suresh Verma",
        email="requester@disasterrelief.org",
        password_hash=demo_pw,
        role="requester",
        phone="+91-97123-88990",
    )

    db.add_all([admin, ngo_user_1, ngo_user_2, vol_user_1, vol_user_2, req_user_1])
    db.flush()

    org_1 = Organization(
        owner_user_id=ngo_user_1.id,
        name="Sahayata Rapid Relief Foundation",
        registration_number="NGO-KL-2021-4092",
        address="MG Road Relief Hub, Kochi",
        city="Kochi",
        latitude=9.9312,
        longitude=76.2673,
        contact_phone="+91-484-2351100",
        verification_status="verified",
        verified_by=admin.id,
    )
    org_2 = Organization(
        owner_user_id=ngo_user_2.id,
        name="SevaGram Emergency Network",
        registration_number="NGO-MH-2023-1844",
        address="Shivaji Nagar Sector 4, Pune",
        city="Pune",
        latitude=18.5308,
        longitude=73.8475,
        contact_phone="+91-20-25531200",
        verification_status="pending",
    )
    db.add_all([org_1, org_2])
    db.flush()

    vol_1 = VolunteerProfile(
        user_id=vol_user_1.id,
        skills="Water Rescue, Boat Operations, First Aid, Medical Triage",
        availability="available",
        city="Kochi",
        latitude=9.9674,
        longitude=76.2981,
        verification_status="verified",
    )
    vol_2 = VolunteerProfile(
        user_id=vol_user_2.id,
        skills="Food Distribution, Shelter Setup, Trauma Counseling",
        availability="available",
        city="Kochi",
        latitude=9.9816,
        longitude=76.2999,
        verification_status="verified",
    )
    db.add_all([vol_1, vol_2])
    db.flush()

    resources = [
        Resource(
            organization_id=org_1.id,
            resource_type="food",
            name="Ready-to-Eat Meal & Baby Food Packs",
            quantity=450,
            unit="packs",
            availability="available",
            location_label="Ernakulam South Depot, Kochi",
            latitude=9.9682,
            longitude=76.2907,
        ),
        Resource(
            organization_id=org_1.id,
            resource_type="water",
            name="Clean Drinking Water Cans (20L) + Chlorine Tablets",
            quantity=280,
            unit="cans",
            availability="available",
            location_label="Aluva Relief Base, Kochi",
            latitude=10.1004,
            longitude=76.3570,
        ),
        Resource(
            organization_id=org_1.id,
            resource_type="medical",
            name="Emergency Trauma, Insulin & ORS Medical Kits",
            quantity=120,
            unit="kits",
            availability="available",
            location_label="General Hospital Annex, Kochi",
            latitude=9.9742,
            longitude=76.2799,
        ),
        Resource(
            organization_id=org_1.id,
            resource_type="rescue_gear",
            name="Inflatable Rescue Boats & Life Jackets",
            quantity=14,
            unit="sets",
            availability="low_stock",
            location_label="Willingdon Island Dock, Kochi",
            latitude=9.9537,
            longitude=76.2654,
        ),
    ]
    db.add_all(resources)

    shelters = [
        Shelter(
            organization_id=org_1.id,
            name="St. Teresa's Relief Camp & Shelter",
            address="Park Avenue, Ernakulam, Kochi",
            city="Kochi",
            latitude=9.9786,
            longitude=76.2775,
            capacity=320,
            occupied=185,
            status="open",
            is_verified=True,
            contact_phone="+91-484-2361199",
        ),
        Shelter(
            organization_id=org_1.id,
            name="Aluva Municipal School Safe Center",
            address="Station Road, Aluva, Kochi",
            city="Kochi",
            latitude=10.1076,
            longitude=76.3516,
            capacity=200,
            occupied=140,
            status="open",
            is_verified=True,
            contact_phone="+91-484-2624411",
        ),
        Shelter(
            organization_id=org_2.id,
            name="Kakkanad Community Hall (Pending Verification)",
            address="Civil Line Rd, Kakkanad, Kochi",
            city="Kochi",
            latitude=10.0159,
            longitude=76.3419,
            capacity=150,
            occupied=20,
            status="open",
            is_verified=False,
            contact_phone="+91-484-2429900",
        ),
    ]
    db.add_all(shelters)

    req_1 = EmergencyRequest(
        user_id=req_user_1.id,
        title="Family stranded on rooftop due to floodwater",
        category="rescue",
        ai_suggested_category="rescue",
        ai_confidence=0.92,
        ai_reasoning="Matched 3 'rescue' indicator(s): stranded, floodwater, rooftop.",
        description="Water level reached 5 feet near Periyar riverbank ward 4. Six people including two elderly need evacuation boat.",
        latitude=10.0952,
        longitude=76.3489,
        location_label="Periyar Riverbank Ward 4, Aluva",
        urgency="critical",
        status="assigned",
        people_affected=6,
        verified_by=admin.id,
    )
    req_2 = EmergencyRequest(
        user_id=req_user_1.id,
        title="Insulin and ORS needed for 18 clinic patients",
        category="medical",
        ai_suggested_category="medical",
        ai_confidence=0.90,
        ai_reasoning="Matched 3 'medical' indicator(s): insulin, ors, patients.",
        description="Local primary health point cut off by waterlogging; urgent need for insulin vials, fever medicine, and ORS packets.",
        latitude=9.9854,
        longitude=76.2882,
        location_label="Kaloor East Clinic, Kochi",
        urgency="high",
        status="verified",
        people_affected=18,
        verified_by=admin.id,
    )
    req_3 = EmergencyRequest(
        user_id=req_user_1.id,
        title="Clean drinking water & baby food for 35 people",
        category="water",
        ai_suggested_category="water",
        ai_confidence=0.86,
        ai_reasoning="Matched 2 'water' indicator(s): drinking, water.",
        description="Tap water pipeline damaged in Edappally North; 35 residents including 7 infants need clean drinking water and milk.",
        latitude=10.0261,
        longitude=76.3125,
        location_label="Edappally North Colony, Kochi",
        urgency="high",
        status="pending",
        people_affected=35,
    )
    req_4 = EmergencyRequest(
        user_id=req_user_1.id,
        title="Emergency tarpaulins and blankets delivered",
        category="shelter",
        ai_suggested_category="shelter",
        ai_confidence=0.84,
        ai_reasoning="Matched 2 'shelter' indicator(s): tarpaulins, blankets.",
        description="12 families relocated after roof damage received temporary shelter kits.",
        latitude=9.9465,
        longitude=76.2621,
        location_label="Fort Kochi Sector 2",
        urgency="medium",
        status="completed",
        people_affected=42,
        completion_notes="Delivered 15 tarpaulins and 45 blankets with local volunteer team.",
        verified_by=admin.id,
    )
    db.add_all([req_1, req_2, req_3, req_4])
    db.flush()

    assignment_1 = Assignment(
        request_id=req_1.id,
        volunteer_id=vol_1.id,
        organization_id=org_1.id,
        assigned_by=ngo_user_1.id,
        status="en_route",
        notes="Inflatable boat dispatched from Aluva Relief Base.",
    )
    db.add(assignment_1)

    db.add_all([
        Notification(
            user_id=req_user_1.id,
            title="Rescue Team En Route",
            message="Volunteer Kabir Sharma (Sahayata Rapid Relief) is en route for Request #1.",
            type="assignment",
            related_request_id=req_1.id,
        ),
        Notification(
            user_id=vol_user_1.id,
            title="Active Rescue Assignment",
            message="Assigned to Critical Request #1: Family stranded on rooftop in Aluva.",
            type="alert",
            related_request_id=req_1.id,
        ),
        Notification(
            user_id=admin.id,
            title="NGO Verification Pending",
            message="SevaGram Emergency Network submitted registration for admin review.",
            type="verification",
        ),
    ])

    db.add_all([
        ActivityLog(
            user_id=admin.id,
            user_name=admin.name,
            role="admin",
            action="Verified Organization",
            entity_type="organization",
            entity_id=org_1.id,
            details="Verified Sahayata Rapid Relief Foundation (NGO-KL-2021-4092)",
        ),
        ActivityLog(
            user_id=ngo_user_1.id,
            user_name=ngo_user_1.name,
            role="ngo",
            action="Assigned Volunteer",
            entity_type="assignment",
            entity_id=1,
            details="Dispatched Kabir Sharma to Request #1",
        ),
    ])

    db.commit()
