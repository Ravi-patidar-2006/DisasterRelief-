from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from auth import get_current_user, get_optional_user, require_roles
from database import get_db
from models import EmergencyRequest, User
from schemas import (
    ClassifyPreviewIn,
    ClassifyPreviewOut,
    EmergencyRequestCreate,
    EmergencyRequestOut,
    RequestStatusUpdate,
)
from services.ai_matcher import (
    classify_emergency_text,
    detect_potential_duplicate,
    match_resources_for_request,
)
from services.audit import create_notification, log_activity
from services.ws_manager import ws_manager

router = APIRouter(prefix="/requests", tags=["Emergency Requests"])


def _serialize_request(req: EmergencyRequest, viewer: Optional[User]) -> EmergencyRequestOut:
    # Protect precise coordinates and personal names from unauthenticated/public map viewers
    is_privileged = viewer is not None and (
        viewer.role in ("admin", "ngo", "volunteer") or viewer.id == req.user_id
    )
    lat = req.latitude if is_privileged else round(req.latitude, 2)
    lon = req.longitude if is_privileged else round(req.longitude, 2)
    requester_name = req.requester.name if (is_privileged and req.requester) else "Verified Citizen"
    requester_phone = req.requester.phone if (is_privileged and req.requester) else None

    return EmergencyRequestOut(
        id=req.id,
        user_id=req.user_id,
        requester_name=requester_name,
        requester_phone=requester_phone,
        title=req.title,
        category=req.category,
        ai_suggested_category=req.ai_suggested_category,
        ai_confidence=req.ai_confidence,
        ai_reasoning=req.ai_reasoning,
        potential_duplicate_of_id=req.potential_duplicate_of_id,
        description=req.description,
        latitude=lat,
        longitude=lon,
        location_label=req.location_label,
        urgency=req.urgency,
        status=req.status,
        people_affected=req.people_affected,
        photo_url=req.photo_url,
        completion_notes=req.completion_notes,
        completion_photo_url=req.completion_photo_url,
        verified_by=req.verified_by,
        created_at=req.created_at,
        updated_at=req.updated_at,
    )


@router.post("/classify", response_model=ClassifyPreviewOut)
def preview_classification(
    payload: ClassifyPreviewIn,
    db: Session = Depends(get_db),
):
    cat, urg, conf, reasoning, keywords = classify_emergency_text(payload.title, payload.description)
    dup = detect_potential_duplicate(db, payload.title, payload.description, payload.latitude, payload.longitude)
    return ClassifyPreviewOut(
        suggested_category=cat,
        suggested_urgency=urg,
        confidence=conf,
        reasoning=reasoning,
        matched_keywords=keywords,
        potential_duplicate_id=dup.id if dup else None,
        potential_duplicate_title=dup.title if dup else None,
        human_review_note="AI suggestion only — always reviewed by an authorized coordinator before dispatch.",
    )


@router.post("", response_model=EmergencyRequestOut, status_code=status.HTTP_201_CREATED)
async def create_request(
    payload: EmergencyRequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ai_cat, _, ai_conf, ai_reason, _ = classify_emergency_text(payload.title, payload.description)
    dup = detect_potential_duplicate(
        db, payload.title, payload.description, payload.latitude, payload.longitude
    )

    req = EmergencyRequest(
        user_id=current_user.id,
        title=payload.title.strip(),
        category=payload.category,
        ai_suggested_category=ai_cat,
        ai_confidence=ai_conf,
        ai_reasoning=ai_reason,
        potential_duplicate_of_id=dup.id if dup else None,
        description=payload.description.strip(),
        latitude=payload.latitude,
        longitude=payload.longitude,
        location_label=payload.location_label.strip() or f"{payload.latitude:.4f}, {payload.longitude:.4f}",
        urgency=payload.urgency,
        status="pending",
        people_affected=payload.people_affected,
        photo_url=payload.photo_url,
    )
    db.add(req)
    db.flush()

    log_activity(
        db,
        current_user,
        "Submitted Emergency Request",
        "emergency_request",
        req.id,
        f"Category: {req.category}, Urgency: {req.urgency}",
    )

    admins = db.query(User).filter(User.role == "admin").all()
    for adm in admins:
        create_notification(
            db,
            adm.id,
            f"New {req.urgency.upper()} Request #{req.id}",
            f"{req.title} ({req.location_label}) awaits verification.",
            notif_type="alert",
            related_request_id=req.id,
        )

    db.commit()
    db.refresh(req)

    serialized = _serialize_request(req, current_user)
    await ws_manager.broadcast("request_created", {"id": req.id, "title": req.title, "urgency": req.urgency})
    return serialized


@router.get("", response_model=List[EmergencyRequestOut])
def list_requests(
    status_filter: Optional[str] = Query(None, alias="status"),
    category: Optional[str] = None,
    scope: str = Query("approved", description="approved | mine | all"),
    db: Session = Depends(get_db),
    viewer: Optional[User] = Depends(get_optional_user),
):
    query = db.query(EmergencyRequest)

    if scope == "mine":
        if not viewer:
            raise HTTPException(status_code=401, detail="Authentication required for 'mine' scope")
        query = query.filter(EmergencyRequest.user_id == viewer.id)
    elif scope == "all":
        if not viewer or viewer.role not in ("admin", "ngo"):
            # Fallback to approved + own requests for non-coordinators
            if viewer:
                query = query.filter(
                    (EmergencyRequest.status.in_(["verified", "assigned", "in_progress", "completed"]))
                    | (EmergencyRequest.user_id == viewer.id)
                )
            else:
                query = query.filter(
                    EmergencyRequest.status.in_(["verified", "assigned", "in_progress", "completed"])
                )
    else:
        query = query.filter(
            EmergencyRequest.status.in_(["verified", "assigned", "in_progress", "completed"])
        )

    if status_filter:
        query = query.filter(EmergencyRequest.status == status_filter)
    if category:
        query = query.filter(EmergencyRequest.category == category)

    requests = query.order_by(EmergencyRequest.created_at.desc()).all()
    return [_serialize_request(r, viewer) for r in requests]


@router.get("/{request_id}", response_model=EmergencyRequestOut)
def get_request(
    request_id: int,
    db: Session = Depends(get_db),
    viewer: Optional[User] = Depends(get_optional_user),
):
    req = db.query(EmergencyRequest).filter(EmergencyRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Emergency request not found")
    if req.status == "pending" and (
        not viewer or (viewer.role not in ("admin", "ngo") and viewer.id != req.user_id)
    ):
        raise HTTPException(status_code=403, detail="Pending request is under review")
    return _serialize_request(req, viewer)


@router.get("/{request_id}/matches")
def get_smart_matches(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "ngo", "volunteer")),
):
    req = db.query(EmergencyRequest).filter(EmergencyRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Emergency request not found")
    return match_resources_for_request(db, req)


@router.patch("/{request_id}/status", response_model=EmergencyRequestOut)
async def update_request_status(
    request_id: int,
    payload: RequestStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "ngo", "volunteer")),
):
    req = db.query(EmergencyRequest).filter(EmergencyRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Emergency request not found")

    if current_user.role == "volunteer" and payload.status in ("verified", "rejected"):
        raise HTTPException(status_code=403, detail="Only admins or verified NGOs can verify or reject requests")

    req.status = payload.status
    if payload.category:
        req.category = payload.category
    if payload.urgency:
        req.urgency = payload.urgency
    if payload.completion_notes is not None:
        req.completion_notes = payload.completion_notes
    if payload.completion_photo_url is not None:
        req.completion_photo_url = payload.completion_photo_url
    if payload.status == "verified" and req.verified_by is None:
        req.verified_by = current_user.id

    log_activity(
        db,
        current_user,
        f"Updated Request Status -> {payload.status}",
        "emergency_request",
        req.id,
        payload.completion_notes or "",
    )
    create_notification(
        db,
        req.user_id,
        f"Request #{req.id} {payload.status.replace('_', ' ').title()}",
        f"Your request '{req.title}' status changed to {payload.status}.",
        notif_type="info",
        related_request_id=req.id,
    )

    db.commit()
    db.refresh(req)

    await ws_manager.broadcast("request_updated", {"id": req.id, "status": req.status})
    await ws_manager.send_to_user(
        req.user_id,
        "notification",
        {"title": f"Request #{req.id} updated", "status": req.status},
    )
    return _serialize_request(req, current_user)
