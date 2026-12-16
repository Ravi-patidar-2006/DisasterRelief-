from typing import List
import httpx
from fastapi import APIRouter, Query

router = APIRouter(prefix="/locations", tags=["Locations"])

FALLBACK_PLACES = [
    {"display_name": "Kochi, Ernakulam, Kerala, India", "lat": 9.9312, "lon": 76.2673},
    {"display_name": "Aluva, Ernakulam, Kerala, India", "lat": 10.1004, "lon": 76.3570},
    {"display_name": "Edappally, Kochi, Kerala, India", "lat": 10.0261, "lon": 76.3125},
    {"display_name": "Kaloor, Kochi, Kerala, India", "lat": 9.9949, "lon": 76.2916},
    {"display_name": "Fort Kochi, Kerala, India", "lat": 9.9658, "lon": 76.2421},
    {"display_name": "Pune, Maharashtra, India", "lat": 18.5204, "lon": 73.8567},
    {"display_name": "Mumbai, Maharashtra, India", "lat": 19.0760, "lon": 72.8777},
    {"display_name": "New Delhi, Delhi, India", "lat": 28.6139, "lon": 77.2090},
    {"display_name": "Bengaluru, Karnataka, India", "lat": 12.9716, "lon": 77.5946},
    {"display_name": "Chennai, Tamil Nadu, India", "lat": 13.0827, "lon": 80.2707},
    {"display_name": "Guwahati, Assam, India", "lat": 26.1445, "lon": 91.7362},
    {"display_name": "Dehradun, Uttarakhand, India", "lat": 30.3165, "lon": 78.0322},
]


@router.get("/search")
async def search_locations(q: str = Query(..., min_length=2, max_length=120)):
    query = q.strip()
    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            resp = await client.get(
                "https://nominatim.openstreetmap.org/search",
                params={"q": query, "format": "json", "limit": 6, "addressdetails": 1},
                headers={"User-Agent": "DisasterReliefApp/1.0 (community-coordination)"},
            )
            if resp.status_code == 200:
                items = resp.json()
                if items:
                    return [
                        {
                            "display_name": item.get("display_name", ""),
                            "lat": round(float(item["lat"]), 5),
                            "lon": round(float(item["lon"]), 5),
                        }
                        for item in items
                    ]
    except Exception:
        pass

    lowered = query.lower()
    matches: List[dict] = [p for p in FALLBACK_PLACES if lowered in p["display_name"].lower()]
    return matches[:6]


@router.get("/reverse")
async def reverse_location(lat: float = Query(...), lon: float = Query(...)):
    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            resp = await client.get(
                "https://nominatim.openstreetmap.org/reverse",
                params={"lat": lat, "lon": lon, "format": "json"},
                headers={"User-Agent": "DisasterReliefApp/1.0 (community-coordination)"},
            )
            if resp.status_code == 200:
                data = resp.json()
                if data.get("display_name"):
                    return {"display_name": data["display_name"], "lat": lat, "lon": lon}
    except Exception:
        pass
    return {"display_name": f"Pinned Location ({lat:.4f}, {lon:.4f})", "lat": lat, "lon": lon}
