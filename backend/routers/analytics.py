from collections import Counter
from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from auth import get_current_user, require_roles
from database import get_db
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
from schemas import ActivityLogOut, NotificationOut

router = APIRouter(tags=["Analytics & Notifications"])


@router.get("/analytics/dashboard")
def get_dashboard_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "ngo")),
):
    requests = db.query(EmergencyRequest).all()
    resources = db.query(Resource).all()
    orgs = db.query(Organization).all()
    volunteers = db.query(VolunteerProfile).all()
    shelters = db.query(Shelter).filter(Shelter.is_verified.is_(True)).all()
    assignments = db.query(Assignment).all()

    by_status = Counter(r.status for r in requests)
    by_category = Counter(r.category for r in requests)
    by_urgency = Counter(r.urgency for r in requests)
    resource_totals = Counter()
    for res in resources:
        resource_totals[res.resource_type] += res.quantity

    total_shelter_capacity = sum(s.capacity for s in shelters)
    total_shelter_occupied = sum(s.occupied for s in shelters)

    return {
        "summary": {
            "total_requests": len(requests),
            "pending_requests": by_status.get("pending", 0),
            "active_requests": by_status.get("verified", 0) + by_status.get("assigned", 0) + by_status.get("in_progress", 0),
            "completed_requests": by_status.get("completed", 0),
            "total_people_affected": sum(r.people_affected for r in requests),
            "verified_ngos": sum(1 for o in orgs if o.verification_status == "verified"),
            "pending_ngos": sum(1 for o in orgs if o.verification_status == "pending"),
            "verified_volunteers": sum(1 for v in volunteers if v.verification_status == "verified"),
            "available_volunteers": sum(1 for v in volunteers if v.availability == "available"),
            "active_assignments": sum(1 for a in assignments if a.status != "completed"),
            "verified_shelters": len(shelters),
            "shelter_free_beds": max(0, total_shelter_capacity - total_shelter_occupied),
        },
        "requests_by_status": dict(by_status),
        "requests_by_category": dict(by_category),
        "requests_by_urgency": dict(by_urgency),
        "resources_by_type": dict(resource_totals),
    }


@router.get("/notifications", response_model=List[NotificationOut])
def list_my_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    notifs = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .limit(40)
        .all()
    )
    return [NotificationOut.model_validate(n) for n in notifs]


@router.patch("/notifications/{notif_id}/read", response_model=NotificationOut)
def mark_notification_read(
    notif_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    notif = (
        db.query(Notification)
        .filter(Notification.id == notif_id, Notification.user_id == current_user.id)
        .first()
    )
    if notif:
        notif.read_status = True
        db.commit()
        db.refresh(notif)
    return NotificationOut.model_validate(notif)


@router.get("/activity-logs", response_model=List[ActivityLogOut])
def list_activity_logs(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    logs = db.query(ActivityLog).order_by(ActivityLog.timestamp.desc()).limit(100).all()
    return [ActivityLogOut.model_validate(l) for l in logs]
