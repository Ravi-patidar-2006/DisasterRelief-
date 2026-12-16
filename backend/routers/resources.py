from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from auth import get_optional_user, require_roles
from database import get_db
from models import Organization, Resource, Shelter, User
from schemas import ResourceCreate, ResourceOut, ResourceUpdate, ShelterCreate, ShelterOut
from services.audit import log_activity
from services.ws_manager import ws_manager

router = APIRouter(tags=["Resources & Shelters"])


def _to_resource_out(r: Resource) -> ResourceOut:
    return ResourceOut(
        id=r.id,
        organization_id=r.organization_id,
        organization_name=r.organization.name if r.organization else None,
        organization_verified=(r.organization.verification_status == "verified") if r.organization else False,
        resource_type=r.resource_type,
        name=r.name,
        quantity=r.quantity,
        unit=r.unit,
        availability=r.availability,
        location_label=r.location_label,
        latitude=r.latitude,
        longitude=r.longitude,
        updated_at=r.updated_at,
    )


@router.post("/resources", response_model=ResourceOut, status_code=status.HTTP_201_CREATED)
async def add_resource(
    payload: ResourceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("ngo", "admin")),
):
    org_id = payload.organization_id
    if org_id is None:
        org = db.query(Organization).filter(Organization.owner_user_id == current_user.id).first()
        if not org:
            raise HTTPException(status_code=400, detail="Register an organization first before adding resources")
        org_id = org.id
    else:
        org = db.query(Organization).filter(Organization.id == org_id).first()
        if not org:
            raise HTTPException(status_code=404, detail="Organization not found")

    if current_user.role == "ngo" and org.verification_status != "verified":
        raise HTTPException(
            status_code=403,
            detail="Only verified organizations can publish and distribute relief resources",
        )

    res = Resource(
        organization_id=org_id,
        resource_type=payload.resource_type,
        name=payload.name.strip(),
        quantity=payload.quantity,
        unit=payload.unit.strip(),
        availability=payload.availability,
        location_label=payload.location_label or org.address,
        latitude=payload.latitude if payload.latitude is not None else org.latitude,
        longitude=payload.longitude if payload.longitude is not None else org.longitude,
    )
    db.add(res)
    db.flush()
    log_activity(db, current_user, "Added Relief Resource", "resource", res.id, f"{res.name} ({res.quantity} {res.unit})")
    db.commit()
    db.refresh(res)
    await ws_manager.broadcast("resource_updated", {"id": res.id, "name": res.name})
    return _to_resource_out(res)


@router.get("/resources", response_model=List[ResourceOut])
def list_resources(
    resource_type: Optional[str] = None,
    db: Session = Depends(get_db),
    viewer: Optional[User] = Depends(get_optional_user),
):
    query = db.query(Resource).join(Organization)
    if not viewer or viewer.role not in ("admin", "ngo"):
        query = query.filter(Organization.verification_status == "verified")
    if resource_type:
        query = query.filter(Resource.resource_type == resource_type)
    items = query.order_by(Resource.updated_at.desc()).all()
    return [_to_resource_out(r) for r in items]


@router.patch("/resources/{resource_id}", response_model=ResourceOut)
async def update_resource(
    resource_id: int,
    payload: ResourceUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("ngo", "admin")),
):
    res = db.query(Resource).filter(Resource.id == resource_id).first()
    if not res:
        raise HTTPException(status_code=404, detail="Resource not found")
    if payload.quantity is not None:
        res.quantity = payload.quantity
        if res.quantity == 0:
            res.availability = "depleted"
    if payload.availability is not None:
        res.availability = payload.availability
    log_activity(db, current_user, "Updated Resource Stock", "resource", res.id, f"Qty: {res.quantity}")
    db.commit()
    db.refresh(res)
    await ws_manager.broadcast("resource_updated", {"id": res.id, "quantity": res.quantity})
    return _to_resource_out(res)


@router.get("/shelters", response_model=List[ShelterOut])
def list_shelters(
    include_unverified: bool = Query(False),
    db: Session = Depends(get_db),
    viewer: Optional[User] = Depends(get_optional_user),
):
    # Safety rule: Never present unverified shelters as confirmed safe public locations
    query = db.query(Shelter)
    if not include_unverified or not viewer or viewer.role not in ("admin", "ngo"):
        query = query.filter(Shelter.is_verified.is_(True))
    shelters = query.order_by(Shelter.updated_at.desc()).all()
    return [ShelterOut.model_validate(s) for s in shelters]


@router.post("/shelters", response_model=ShelterOut, status_code=status.HTTP_201_CREATED)
async def create_shelter(
    payload: ShelterCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("ngo", "admin")),
):
    is_verified = current_user.role == "admin"
    shelter = Shelter(
        organization_id=payload.organization_id,
        name=payload.name.strip(),
        address=payload.address.strip(),
        city=payload.city.strip(),
        latitude=payload.latitude,
        longitude=payload.longitude,
        capacity=payload.capacity,
        occupied=payload.occupied,
        status=payload.status,
        is_verified=is_verified,
        contact_phone=payload.contact_phone or current_user.phone,
    )
    db.add(shelter)
    db.flush()
    log_activity(db, current_user, "Added Shelter", "shelter", shelter.id, shelter.name)
    db.commit()
    db.refresh(shelter)
    await ws_manager.broadcast("shelter_updated", {"id": shelter.id, "is_verified": shelter.is_verified})
    return ShelterOut.model_validate(shelter)


@router.patch("/shelters/{shelter_id}/verify", response_model=ShelterOut)
async def verify_shelter(
    shelter_id: int,
    verified: bool = True,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    shelter = db.query(Shelter).filter(Shelter.id == shelter_id).first()
    if not shelter:
        raise HTTPException(status_code=404, detail="Shelter not found")
    shelter.is_verified = verified
    log_activity(db, current_user, f"Shelter Verified -> {verified}", "shelter", shelter.id, shelter.name)
    db.commit()
    db.refresh(shelter)
    await ws_manager.broadcast("shelter_updated", {"id": shelter.id, "is_verified": shelter.is_verified})
    return ShelterOut.model_validate(shelter)
