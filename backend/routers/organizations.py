from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from auth import get_current_user, require_roles
from database import get_db
from models import Organization, User
from schemas import OrganizationCreate, OrganizationOut, OrganizationVerify
from services.audit import create_notification, log_activity
from services.ws_manager import ws_manager

router = APIRouter(prefix="/organizations", tags=["Organizations / NGOs"])


@router.post("/register", response_model=OrganizationOut, status_code=status.HTTP_201_CREATED)
async def register_organization(
    payload: OrganizationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("ngo", "admin")),
):
    org = Organization(
        owner_user_id=current_user.id,
        name=payload.name.strip(),
        registration_number=payload.registration_number,
        address=payload.address.strip(),
        city=payload.city.strip(),
        latitude=payload.latitude,
        longitude=payload.longitude,
        contact_phone=payload.contact_phone or current_user.phone,
        verification_status="pending",
    )
    db.add(org)
    db.flush()

    log_activity(db, current_user, "Registered Organization", "organization", org.id, org.name)
    admins = db.query(User).filter(User.role == "admin").all()
    for adm in admins:
        create_notification(
            db,
            adm.id,
            "New NGO Pending Verification",
            f"{org.name} ({org.city or org.address}) registered for approval.",
            notif_type="verification",
        )

    db.commit()
    db.refresh(org)
    await ws_manager.broadcast("organization_registered", {"id": org.id, "name": org.name})
    return OrganizationOut.model_validate(org)


@router.get("", response_model=List[OrganizationOut])
def list_organizations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role == "admin":
        orgs = db.query(Organization).order_by(Organization.created_at.desc()).all()
    elif current_user.role == "ngo":
        orgs = (
            db.query(Organization)
            .filter((Organization.owner_user_id == current_user.id) | (Organization.verification_status == "verified"))
            .order_by(Organization.created_at.desc())
            .all()
        )
    else:
        orgs = db.query(Organization).filter(Organization.verification_status == "verified").all()
    return [OrganizationOut.model_validate(o) for o in orgs]


@router.patch("/{org_id}/verify", response_model=OrganizationOut)
async def verify_organization(
    org_id: int,
    payload: OrganizationVerify,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    org = db.query(Organization).filter(Organization.id == org_id).first()
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    org.verification_status = payload.verification_status
    org.verified_by = current_user.id

    log_activity(
        db,
        current_user,
        f"NGO Verification -> {payload.verification_status}",
        "organization",
        org.id,
        org.name,
    )
    create_notification(
        db,
        org.owner_user_id,
        "Organization Verification Update",
        f"'{org.name}' has been marked '{payload.verification_status}' by admin.",
        notif_type="verification",
    )
    db.commit()
    db.refresh(org)
    await ws_manager.broadcast("organization_verified", {"id": org.id, "status": org.verification_status})
    return OrganizationOut.model_validate(org)
