from typing import Optional
from sqlalchemy.orm import Session

from models import ActivityLog, Notification, User


def log_activity(
    db: Session,
    user: Optional[User],
    action: str,
    entity_type: str,
    entity_id: Optional[int] = None,
    details: Optional[str] = None,
) -> ActivityLog:
    entry = ActivityLog(
        user_id=user.id if user else None,
        user_name=user.name if user else "System",
        role=user.role if user else "system",
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        details=details,
    )
    db.add(entry)
    return entry


def create_notification(
    db: Session,
    user_id: int,
    title: str,
    message: str,
    notif_type: str = "info",
    related_request_id: Optional[int] = None,
) -> Notification:
    notif = Notification(
        user_id=user_id,
        title=title,
        message=message,
        type=notif_type,
        related_request_id=related_request_id,
    )
    db.add(notif)
    return notif
