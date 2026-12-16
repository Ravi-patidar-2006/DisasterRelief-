import math
import re
from typing import Dict, List, Optional, Tuple
from sqlalchemy.orm import Session

from models import EmergencyRequest, Organization, Resource, Shelter, VolunteerProfile

CATEGORY_KEYWORDS: Dict[str, List[str]] = {
    "medical": [
        "injury", "injured", "bleeding", "blood", "doctor", "medicine", "medicines",
        "insulin", "oxygen", "hospital", "ambulance", "fever", "fracture", "burn",
        "first aid", "pregnant", "dialysis", "heart", "unconscious", "clinic", "bandages",
    ],
    "rescue": [
        "trapped", "stranded", "collapse", "collapsed", "drowning", "flooded",
        "submerged", "roof", "boat", "helicopter", "fire", "smoke", "landslide",
        "debris", "stuck", "sos", "evacuate", "evacuation", "rising water", "missing",
    ],
    "water": [
        "water", "drinking", "thirst", "dehydration", "contaminated", "tanker",
        "purifier", "chlorine", "ors", "clean water", "potable",
    ],
    "food": [
        "food", "hungry", "ration", "rations", "milk", "baby food", "infant",
        "meal", "meals", "rice", "biscuit", "bread", "groceries", "starving",
    ],
    "shelter": [
        "shelter", "tent", "tents", "blanket", "blankets", "homeless", "tarpaulin",
        "camp", "sleeping", "roof blown", "displaced", "refuge", "bedding",
    ],
}

CRITICAL_TERMS = {
    "trapped", "drowning", "unconscious", "bleeding", "oxygen", "collapsed",
    "infant", "pregnant", "critical", "urgent", "immediately", "sos", "rising water",
    "fire", "life-threatening",
}
HIGH_TERMS = {
    "stranded", "injured", "medicine", "insulin", "flooded", "evacuate",
    "elderly", "children", "hospital", "fever", "landslide", "no water", "no food",
}

CATEGORY_TO_RESOURCE_TYPES: Dict[str, List[str]] = {
    "food": ["food"],
    "water": ["water"],
    "medical": ["medical"],
    "shelter": ["shelter_kit", "food", "water"],
    "rescue": ["rescue_gear", "medical"],
}


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = (
        math.sin(dphi / 2) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    )
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def classify_emergency_text(title: str, description: str) -> Tuple[str, str, float, str, List[str]]:
    """
    Human-reviewable emergency request classifier.
    Returns (suggested_category, suggested_urgency, confidence, reasoning, matched_keywords).
    """
    text = f"{title} {description}".lower()
    tokens = set(re.findall(r"[a-z0-9]+", text))

    scores: Dict[str, int] = {}
    matched_by_cat: Dict[str, List[str]] = {}
    for cat, keywords in CATEGORY_KEYWORDS.items():
        hits: List[str] = []
        for kw in keywords:
            if " " in kw:
                if kw in text:
                    hits.append(kw)
            elif kw in tokens or kw in text:
                hits.append(kw)
        scores[cat] = len(hits)
        matched_by_cat[cat] = hits

    best_cat = max(scores, key=lambda k: scores[k])
    best_hits = matched_by_cat[best_cat]
    total_hits = sum(scores.values())

    if scores[best_cat] == 0:
        best_cat = "rescue"
        confidence = 0.45
        reasoning = "No strong category keywords matched; defaulted to 'rescue' for human verification."
    else:
        confidence = round(min(0.96, 0.55 + 0.1 * scores[best_cat] + (0.08 if scores[best_cat] == total_hits else 0.0)), 2)
        reasoning = (
            f"Matched {scores[best_cat]} '{best_cat}' indicator(s): {', '.join(best_hits[:5])}. "
            "Suggestion requires coordinator review before dispatch."
        )

    crit_hits = [w for w in CRITICAL_TERMS if w in text]
    high_hits = [w for w in HIGH_TERMS if w in text]
    if crit_hits:
        urgency = "critical"
    elif high_hits:
        urgency = "high"
    elif total_hits >= 2:
        urgency = "medium"
    else:
        urgency = "low"

    return best_cat, urgency, confidence, reasoning, best_hits[:8]


def detect_potential_duplicate(
    db: Session,
    title: str,
    description: str,
    latitude: Optional[float],
    longitude: Optional[float],
    exclude_id: Optional[int] = None,
) -> Optional[EmergencyRequest]:
    """
    Finds an active nearby request with overlapping text tokens to flag possible duplicates.
    """
    if latitude is None or longitude is None:
        return None

    new_words = set(re.findall(r"[a-z0-9]{4,}", f"{title} {description}".lower()))
    if not new_words:
        return None

    active_requests = (
        db.query(EmergencyRequest)
        .filter(EmergencyRequest.status.in_(["pending", "verified", "assigned", "in_progress"]))
        .all()
    )

    best_match: Optional[EmergencyRequest] = None
    best_score = 0.0
    for req in active_requests:
        if exclude_id and req.id == exclude_id:
            continue
        dist = haversine_km(latitude, longitude, req.latitude, req.longitude)
        if dist > 3.5:
            continue
        existing_words = set(re.findall(r"[a-z0-9]{4,}", f"{req.title} {req.description}".lower()))
        if not existing_words:
            continue
        overlap = len(new_words & existing_words) / max(1, len(new_words | existing_words))
        proximity_bonus = max(0.0, (3.5 - dist) / 3.5) * 0.25
        score = overlap + proximity_bonus
        if overlap >= 0.22 and score > best_score:
            best_score = score
            best_match = req

    return best_match


def match_resources_for_request(db: Session, req: EmergencyRequest) -> dict:
    """
    Suggests verified organizations/resources, nearby verified shelters, and available volunteers
    for a human coordinator to review and assign.
    """
    target_types = CATEGORY_TO_RESOURCE_TYPES.get(req.category, [req.category])

    resources = (
        db.query(Resource)
        .join(Organization, Resource.organization_id == Organization.id)
        .filter(
            Organization.verification_status == "verified",
            Resource.availability != "depleted",
            Resource.quantity > 0,
        )
        .all()
    )

    matched_resources = []
    for res in resources:
        dist = None
        if res.latitude is not None and res.longitude is not None:
            dist = round(haversine_km(req.latitude, req.longitude, res.latitude, res.longitude), 1)
        type_match = res.resource_type in target_types
        score = (50 if type_match else 10) + max(0, 30 - (dist or 25))
        matched_resources.append({
            "resource_id": res.id,
            "name": res.name,
            "resource_type": res.resource_type,
            "quantity": res.quantity,
            "unit": res.unit,
            "availability": res.availability,
            "organization_id": res.organization_id,
            "organization_name": res.organization.name if res.organization else "Verified NGO",
            "location_label": res.location_label,
            "distance_km": dist,
            "type_match": type_match,
            "score": round(score, 1),
        })
    matched_resources.sort(key=lambda x: (-x["score"], x["distance_km"] if x["distance_km"] is not None else 9999))

    shelters = (
        db.query(Shelter)
        .filter(Shelter.is_verified.is_(True), Shelter.status == "open")
        .all()
    )
    matched_shelters = []
    for sh in shelters:
        dist = round(haversine_km(req.latitude, req.longitude, sh.latitude, sh.longitude), 1)
        free_spots = max(0, sh.capacity - sh.occupied)
        if free_spots > 0:
            matched_shelters.append({
                "shelter_id": sh.id,
                "name": sh.name,
                "address": sh.address,
                "city": sh.city,
                "free_spots": free_spots,
                "capacity": sh.capacity,
                "distance_km": dist,
                "contact_phone": sh.contact_phone,
            })
    matched_shelters.sort(key=lambda x: x["distance_km"])

    volunteers = (
        db.query(VolunteerProfile)
        .filter(
            VolunteerProfile.verification_status == "verified",
            VolunteerProfile.availability == "available",
        )
        .all()
    )
    matched_volunteers = []
    for vol in volunteers:
        dist = None
        if vol.latitude is not None and vol.longitude is not None:
            dist = round(haversine_km(req.latitude, req.longitude, vol.latitude, vol.longitude), 1)
        skill_hit = req.category in vol.skills.lower() or any(
            kw in vol.skills.lower() for kw in CATEGORY_KEYWORDS.get(req.category, [])[:5]
        )
        matched_volunteers.append({
            "volunteer_id": vol.id,
            "user_id": vol.user_id,
            "name": vol.user.name if vol.user else f"Volunteer #{vol.id}",
            "skills": vol.skills,
            "city": vol.city,
            "distance_km": dist,
            "skill_match": skill_hit,
        })
    matched_volunteers.sort(
        key=lambda x: (0 if x["skill_match"] else 1, x["distance_km"] if x["distance_km"] is not None else 9999)
    )

    return {
        "request_id": req.id,
        "human_review_required": True,
        "resources": matched_resources[:6],
        "shelters": matched_shelters[:4],
        "volunteers": matched_volunteers[:6],
    }
