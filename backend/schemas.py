from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, EmailStr, Field


class UserRegister(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    role: str = Field("requester", pattern="^(requester|volunteer|ngo)$")
    phone: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class PasswordChangeIn(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=6, max_length=128)


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    role: str
    phone: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class OrganizationCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=180)
    registration_number: Optional[str] = None
    address: str = Field(..., min_length=3, max_length=255)
    city: str = ""
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    contact_phone: Optional[str] = None


class OrganizationVerify(BaseModel):
    verification_status: str = Field(..., pattern="^(pending|verified|rejected)$")


class OrganizationOut(BaseModel):
    id: int
    owner_user_id: int
    name: str
    registration_number: Optional[str] = None
    address: str
    city: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    contact_phone: Optional[str] = None
    verification_status: str
    verified_by: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class VolunteerProfileUpsert(BaseModel):
    skills: str = Field(..., min_length=2, max_length=300)
    availability: str = Field("available", pattern="^(available|busy|offline)$")
    city: str = ""
    phone: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class VolunteerVerify(BaseModel):
    verification_status: str = Field(..., pattern="^(pending|verified|rejected)$")


class VolunteerOut(BaseModel):
    id: int
    user_id: int
    user_name: Optional[str] = None
    user_email: Optional[str] = None
    user_phone: Optional[str] = None
    skills: str
    availability: str
    city: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    verification_status: str
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class EmergencyRequestCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=180)
    category: str = Field(..., pattern="^(food|water|shelter|medical|rescue)$")
    description: str = Field(..., min_length=10)
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    location_label: str = ""
    urgency: str = Field("medium", pattern="^(low|medium|high|critical)$")
    people_affected: int = Field(1, ge=1, le=50000)
    photo_url: Optional[str] = None


class RequestStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(pending|verified|assigned|in_progress|completed|rejected)$")
    category: Optional[str] = Field(None, pattern="^(food|water|shelter|medical|rescue)$")
    urgency: Optional[str] = Field(None, pattern="^(low|medium|high|critical)$")
    completion_notes: Optional[str] = None
    completion_photo_url: Optional[str] = None


class EmergencyRequestOut(BaseModel):
    id: int
    user_id: int
    requester_name: Optional[str] = None
    requester_phone: Optional[str] = None
    title: str
    category: str
    ai_suggested_category: Optional[str] = None
    ai_confidence: Optional[float] = None
    ai_reasoning: Optional[str] = None
    potential_duplicate_of_id: Optional[int] = None
    description: str
    latitude: float
    longitude: float
    location_label: str
    urgency: str
    status: str
    people_affected: int
    photo_url: Optional[str] = None
    completion_notes: Optional[str] = None
    completion_photo_url: Optional[str] = None
    verified_by: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class ClassifyPreviewIn(BaseModel):
    title: str = ""
    description: str = Field(..., min_length=3)
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class ClassifyPreviewOut(BaseModel):
    suggested_category: str
    suggested_urgency: str
    confidence: float
    reasoning: str
    matched_keywords: List[str]
    potential_duplicate_id: Optional[int] = None
    potential_duplicate_title: Optional[str] = None
    human_review_note: str


class ResourceCreate(BaseModel):
    organization_id: Optional[int] = None
    resource_type: str = Field(..., pattern="^(food|water|medical|shelter_kit|rescue_gear)$")
    name: str = Field(..., min_length=2, max_length=150)
    quantity: int = Field(..., ge=0)
    unit: str = Field("units", min_length=1, max_length=40)
    availability: str = Field("available", pattern="^(available|low_stock|depleted)$")
    location_label: str = ""
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class ResourceUpdate(BaseModel):
    quantity: Optional[int] = Field(None, ge=0)
    availability: Optional[str] = Field(None, pattern="^(available|low_stock|depleted)$")


class ResourceOut(BaseModel):
    id: int
    organization_id: int
    organization_name: Optional[str] = None
    organization_verified: bool = False
    resource_type: str
    name: str
    quantity: int
    unit: str
    availability: str
    location_label: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class ShelterCreate(BaseModel):
    organization_id: Optional[int] = None
    name: str = Field(..., min_length=2, max_length=180)
    address: str = Field(..., min_length=3, max_length=255)
    city: str = ""
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    capacity: int = Field(50, ge=1)
    occupied: int = Field(0, ge=0)
    status: str = Field("open", pattern="^(open|full|closed)$")
    contact_phone: Optional[str] = None


class ShelterOut(BaseModel):
    id: int
    organization_id: Optional[int] = None
    name: str
    address: str
    city: str
    latitude: float
    longitude: float
    capacity: int
    occupied: int
    status: str
    is_verified: bool
    contact_phone: Optional[str] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class AssignmentCreate(BaseModel):
    request_id: int
    volunteer_id: Optional[int] = None
    organization_id: Optional[int] = None
    notes: Optional[str] = None


class AssignmentStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(assigned|accepted|en_route|completed|declined)$")
    notes: Optional[str] = None


class AssignmentOut(BaseModel):
    id: int
    request_id: int
    request_title: Optional[str] = None
    request_description: Optional[str] = None
    request_category: Optional[str] = None
    request_urgency: Optional[str] = None
    request_location: Optional[str] = None
    request_latitude: Optional[float] = None
    request_longitude: Optional[float] = None
    people_affected: Optional[int] = None
    request_photo_url: Optional[str] = None
    requester_name: Optional[str] = None
    requester_phone: Optional[str] = None
    volunteer_id: Optional[int] = None
    volunteer_name: Optional[str] = None
    organization_id: Optional[int] = None
    organization_name: Optional[str] = None
    assigned_by: int
    status: str
    notes: Optional[str] = None
    assigned_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class NotificationOut(BaseModel):
    id: int
    user_id: int
    title: str
    message: str
    type: str
    read_status: bool
    related_request_id: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True


class ActivityLogOut(BaseModel):
    id: int
    user_id: Optional[int] = None
    user_name: str
    role: str
    action: str
    entity_type: str
    entity_id: Optional[int] = None
    details: Optional[str] = None
    timestamp: datetime

    class Config:
        from_attributes = True
