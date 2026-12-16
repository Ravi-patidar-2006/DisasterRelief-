from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from database import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(180), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(32), nullable=False, default="requester")  # requester | volunteer | ngo | admin
    phone = Column(String(40), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    volunteer_profile = relationship("VolunteerProfile", back_populates="user", uselist=False)
    organizations = relationship("Organization", back_populates="owner", foreign_keys="Organization.owner_user_id")
    requests = relationship("EmergencyRequest", back_populates="requester", foreign_keys="EmergencyRequest.user_id")
    notifications = relationship("Notification", back_populates="user")


class Organization(Base):
    __tablename__ = "organizations"

    id = Column(Integer, primary_key=True, index=True)
    owner_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String(180), nullable=False)
    registration_number = Column(String(100), nullable=True)
    address = Column(String(255), nullable=False)
    city = Column(String(100), nullable=False, default="")
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    contact_phone = Column(String(40), nullable=True)
    verification_status = Column(String(32), nullable=False, default="pending")  # pending | verified | rejected
    verified_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    owner = relationship("User", back_populates="organizations", foreign_keys=[owner_user_id])
    resources = relationship("Resource", back_populates="organization")
    shelters = relationship("Shelter", back_populates="organization")
    assignments = relationship("Assignment", back_populates="organization")


class VolunteerProfile(Base):
    __tablename__ = "volunteers"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    skills = Column(String(300), nullable=False, default="First Aid, Supply Distribution")
    availability = Column(String(32), nullable=False, default="available")  # available | busy | offline
    city = Column(String(100), nullable=False, default="")
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    verification_status = Column(String(32), nullable=False, default="pending")  # pending | verified | rejected
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    user = relationship("User", back_populates="volunteer_profile")
    assignments = relationship("Assignment", back_populates="volunteer")


class EmergencyRequest(Base):
    __tablename__ = "emergency_requests"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(180), nullable=False)
    category = Column(String(40), nullable=False)  # food | water | shelter | medical | rescue
    ai_suggested_category = Column(String(40), nullable=True)
    ai_confidence = Column(Float, nullable=True)
    ai_reasoning = Column(String(300), nullable=True)
    potential_duplicate_of_id = Column(Integer, ForeignKey("emergency_requests.id"), nullable=True)
    description = Column(Text, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    location_label = Column(String(200), nullable=False, default="")
    urgency = Column(String(32), nullable=False, default="medium")  # low | medium | high | critical
    status = Column(String(32), nullable=False, default="pending")  # pending | verified | assigned | in_progress | completed | rejected
    people_affected = Column(Integer, nullable=False, default=1)
    photo_url = Column(String(300), nullable=True)
    completion_notes = Column(Text, nullable=True)
    completion_photo_url = Column(String(300), nullable=True)
    verified_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    requester = relationship("User", back_populates="requests", foreign_keys=[user_id])
    assignments = relationship("Assignment", back_populates="request")


class Resource(Base):
    __tablename__ = "resources"

    id = Column(Integer, primary_key=True, index=True)
    organization_id = Column(Integer, ForeignKey("organizations.id"), nullable=False)
    resource_type = Column(String(40), nullable=False)  # food | water | medical | shelter_kit | rescue_gear
    name = Column(String(150), nullable=False)
    quantity = Column(Integer, nullable=False, default=0)
    unit = Column(String(40), nullable=False, default="units")
    availability = Column(String(32), nullable=False, default="available")  # available | low_stock | depleted
    location_label = Column(String(200), nullable=False, default="")
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    organization = relationship("Organization", back_populates="resources")


class Shelter(Base):
    __tablename__ = "shelters"

    id = Column(Integer, primary_key=True, index=True)
    organization_id = Column(Integer, ForeignKey("organizations.id"), nullable=True)
    name = Column(String(180), nullable=False)
    address = Column(String(255), nullable=False)
    city = Column(String(100), nullable=False, default="")
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    capacity = Column(Integer, nullable=False, default=50)
    occupied = Column(Integer, nullable=False, default=0)
    status = Column(String(32), nullable=False, default="open")  # open | full | closed
    is_verified = Column(Boolean, nullable=False, default=False)
    contact_phone = Column(String(40), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    organization = relationship("Organization", back_populates="shelters")


class Assignment(Base):
    __tablename__ = "assignments"

    id = Column(Integer, primary_key=True, index=True)
    request_id = Column(Integer, ForeignKey("emergency_requests.id"), nullable=False)
    volunteer_id = Column(Integer, ForeignKey("volunteers.id"), nullable=True)
    organization_id = Column(Integer, ForeignKey("organizations.id"), nullable=True)
    assigned_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    status = Column(String(32), nullable=False, default="assigned")  # assigned | accepted | en_route | completed | declined
    notes = Column(Text, nullable=True)
    assigned_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    request = relationship("EmergencyRequest", back_populates="assignments")
    volunteer = relationship("VolunteerProfile", back_populates="assignments")
    organization = relationship("Organization", back_populates="assignments")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(150), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(32), nullable=False, default="info")
    read_status = Column(Boolean, nullable=False, default=False)
    related_request_id = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    user = relationship("User", back_populates="notifications")


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    user_name = Column(String(120), nullable=False, default="System")
    role = Column(String(32), nullable=False, default="system")
    action = Column(String(120), nullable=False)
    entity_type = Column(String(64), nullable=False)
    entity_id = Column(Integer, nullable=True)
    details = Column(Text, nullable=True)
    timestamp = Column(DateTime(timezone=True), default=utcnow)
