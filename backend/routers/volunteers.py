from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from auth import get_current_user, require_roles
from database import get_db
from models import Assignment, EmergencyRequest, Organization, User, VolunteerProfile
from schemas import (
    AssignmentCreate,
    AssignmentOut,
    AssignmentStatusUpdate,
    EmergencyRequestOut,
    VolunteerOut,
    VolunteerProfileUpsert,
    VolunteerVerify,
)
from services.audit import create_notification, log_activity
from services.ws_manager import ws_manager

router = APIRouter(tags=["Volunteers & Assignments"])


def _to_volunteer_out(vol: VolunteerProfile) -> VolunteerOut:
    return VolunteerOut(
        id=vol.id,
        user_id=vol.user_id,
        user_name=vol.user.name if vol.user else None,
        user_email=vol.user.email if vol.user else None,
        user_phone=vol.user.phone if vol.user else None,
        skills=vol.skills,
        availability=vol.availability,
        city=vol.city,
        latitude=vol.latitude,
        longitude=vol.longitude,
        verification_status=vol.verification_status,
        updated_at=vol.updated_at,
    )


def _to_assignment_out(a: Assignment) -> AssignmentOut:
    req = a.request
    return AssignmentOut(
        id=a.id,
        request_id=a.request_id,
        request_title=req.title if req else None,
        request_description=req.description if req else None,
        request_category=req.category if req else None,
        request_urgency=req.urgency if req else None,
        request_location=req.location_label if req else None,
        request_latitude=req.latitude if req else None,
        request_longitude=req.longitude if req else None,
        people_affected=req.people_affected if req else None,
        request_photo_url=req.photo_url if req else None,
        requester_name=req.requester.name if (req and req.requester) else None,
        requester_phone=req.requester.phone if (req and req.requester) else None,
        volunteer_id=a.volunteer_id,
        volunteer_name=a.volunteer.user.name if (a.volunteer and a.volunteer.user) else None,
        organization_id=a.organization_id,
        organization_name=a.organization.name if a.organization else None,
        assigned_by=a.assigned_by,
        status=a.status,
        notes=a.notes,
        assigned_at=a.assigned_at,
        updated_at=a.updated_at,
    )


@router.post("/volunteers/profile", response_model=VolunteerOut)
def upsert_volunteer_profile(
    payload: VolunteerProfileUpsert,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("volunteer", "admin")),
):
    profile = db.query(VolunteerProfile).filter(VolunteerProfile.user_id == current_user.id).first()
    if profile:
        profile.skills = payload.skills
        profile.availability = payload.availability
        profile.city = payload.city
        profile.latitude = payload.latitude
        profile.longitude = payload.longitude
    else:
        profile = VolunteerProfile(
            user_id=current_user.id,
            skills=payload.skills,
            availability=payload.availability,
            city=payload.city,
            latitude=payload.latitude,
            longitude=payload.longitude,
            verification_status="pending",
        )
        db.add(profile)

    if payload.phone is not None:
        current_user.phone = payload.phone.strip()

    log_activity(db, current_user, "Updated Volunteer Profile", "volunteer", current_user.id, payload.skills)
    db.commit()
    db.refresh(profile)
    return _to_volunteer_out(profile)


@router.get("/volunteers/profile", response_model=VolunteerOut)
def get_my_volunteer_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("volunteer", "admin")),
):
    profile = db.query(VolunteerProfile).filter(VolunteerProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Volunteer profile not found")
    return _to_volunteer_out(profile)


@router.get("/volunteers", response_model=List[VolunteerOut])
def list_volunteers(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "ngo")),
):
    vols = db.query(VolunteerProfile).all()
    return [_to_volunteer_out(v) for v in vols]


@router.patch("/volunteers/{volunteer_id}/verify", response_model=VolunteerOut)
async def verify_volunteer(
    volunteer_id: int,
    payload: VolunteerVerify,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    vol = db.query(VolunteerProfile).filter(VolunteerProfile.id == volunteer_id).first()
    if not vol:
        raise HTTPException(status_code=404, detail="Volunteer not found")
    vol.verification_status = payload.verification_status
    log_activity(
        db,
        current_user,
        f"Volunteer Verification -> {payload.verification_status}",
        "volunteer",
        vol.id,
    )
    create_notification(
        db,
        vol.user_id,
        "Volunteer Verification Updated",
        f"Your volunteer status is now '{payload.verification_status}'.",
        notif_type="verification",
    )
    db.commit()
    db.refresh(vol)
    await ws_manager.send_to_user(vol.user_id, "notification", {"status": payload.verification_status})
    return _to_volunteer_out(vol)


@router.get("/volunteers/tasks", response_model=List[EmergencyRequestOut])
def get_available_tasks(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("volunteer", "ngo", "admin")),
):
    tasks = (
        db.query(EmergencyRequest)
        .filter(EmergencyRequest.status.in_(["verified", "assigned", "in_progress"]))
        .order_by(EmergencyRequest.created_at.desc())
        .all()
    )
    return [
        EmergencyRequestOut(
            id=r.id,
            user_id=r.user_id,
            requester_name=r.requester.name if r.requester else None,
            requester_phone=r.requester.phone if r.requester else None,
            title=r.title,
            category=r.category,
            ai_suggested_category=r.ai_suggested_category,
            ai_confidence=r.ai_confidence,
            ai_reasoning=r.ai_reasoning,
            potential_duplicate_of_id=r.potential_duplicate_of_id,
            description=r.description,
            latitude=r.latitude,
            longitude=r.longitude,
            location_label=r.location_label,
            urgency=r.urgency,
            status=r.status,
            people_affected=r.people_affected,
            photo_url=r.photo_url,
            completion_notes=r.completion_notes,
            completion_photo_url=r.completion_photo_url,
            verified_by=r.verified_by,
            created_at=r.created_at,
            updated_at=r.updated_at,
        )
        for r in tasks
    ]


@router.post("/assignments", response_model=AssignmentOut, status_code=status.HTTP_201_CREATED)
async def create_assignment(
    payload: AssignmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "ngo", "volunteer")),
):
    req = db.query(EmergencyRequest).filter(EmergencyRequest.id == payload.request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Emergency request not found")

    if req.status == "pending":
        raise HTTPException(status_code=400, detail="Request must be verified before assignment")

    volunteer_id = payload.volunteer_id
    organization_id = payload.organization_id

    if current_user.role == "ngo":
        org = (
            db.query(Organization)
            .filter(Organization.owner_user_id == current_user.id)
            .first()
        )
        if not org or org.verification_status != "verified":
            raise HTTPException(
                status_code=403,
                detail="Your organization must be verified by an admin before coordinating assignments",
            )
        organization_id = organization_id or org.id

    if current_user.role == "volunteer" and volunteer_id is None:
        my_vol = db.query(VolunteerProfile).filter(VolunteerProfile.user_id == current_user.id).first()
        if not my_vol or my_vol.verification_status != "verified":
            raise HTTPException(status_code=403, detail="Verified volunteer profile required to self-assign")
        volunteer_id = my_vol.id

    if volunteer_id is None and organization_id is None:
        raise HTTPException(status_code=400, detail="Specify either volunteer_id or organization_id")

    assignment = Assignment(
        request_id=req.id,
        volunteer_id=volunteer_id,
        organization_id=organization_id,
        assigned_by=current_user.id,
        status="accepted" if current_user.role == "volunteer" else "assigned",
        notes=payload.notes,
    )
    db.add(assignment)

    if req.status in ("verified", "assigned"):
        req.status = "assigned"

    log_activity(
        db,
        current_user,
        "Assigned Assistance",
        "assignment",
        req.id,
        f"Volunteer #{volunteer_id or '-'} / Org #{organization_id or '-'}",
    )

    create_notification(
        db,
        req.user_id,
        f"Help Assigned to Request #{req.id}",
        f"An authorized team has been assigned to '{req.title}'.",
        notif_type="assignment",
        related_request_id=req.id,
    )
    if volunteer_id:
        vol = db.query(VolunteerProfile).filter(VolunteerProfile.id == volunteer_id).first()
        if vol:
            create_notification(
                db,
                vol.user_id,
                f"New Task Assignment #{req.id}",
                f"You were assigned to '{req.title}' ({req.location_label}).",
                notif_type="assignment",
                related_request_id=req.id,
            )

    db.commit()
    db.refresh(assignment)
    await ws_manager.broadcast("assignment_created", {"request_id": req.id, "assignment_id": assignment.id})
    return _to_assignment_out(assignment)


@router.get("/assignments", response_model=List[AssignmentOut])
def list_assignments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Assignment)
    if current_user.role == "volunteer":
        vol = db.query(VolunteerProfile).filter(VolunteerProfile.user_id == current_user.id).first()
        if not vol:
            return []
        query = query.filter(Assignment.volunteer_id == vol.id)
    elif current_user.role == "requester":
        query = query.join(EmergencyRequest).filter(EmergencyRequest.user_id == current_user.id)

    items = query.order_by(Assignment.assigned_at.desc()).all()
    return [_to_assignment_out(a) for a in items]


@router.patch("/assignments/{assignment_id}/status", response_model=AssignmentOut)
async def update_assignment_status(
    assignment_id: int,
    payload: AssignmentStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("volunteer", "ngo", "admin")),
):
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")

    assignment.status = payload.status
    if payload.notes is not None:
        assignment.notes = payload.notes

    req = assignment.request
    if req:
        if payload.status in ("accepted", "en_route"):
            req.status = "in_progress"
        elif payload.status == "completed":
            req.status = "completed"
            if payload.notes:
                req.completion_notes = payload.notes

        create_notification(
            db,
            req.user_id,
            f"Assignment Update: {payload.status.replace('_', ' ').title()}",
            f"Update for '{req.title}': {payload.notes or payload.status}",
            notif_type="assignment",
            related_request_id=req.id,
        )

    log_activity(
        db,
        current_user,
        f"Assignment Status -> {payload.status}",
        "assignment",
        assignment.id,
        payload.notes or "",
    )
    db.commit()
    db.refresh(assignment)
    await ws_manager.broadcast("assignment_updated", {"assignment_id": assignment.id, "status": assignment.status})
    return _to_assignment_out(assignment)
