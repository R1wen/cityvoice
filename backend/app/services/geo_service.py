import logging

import httpx

logger = logging.getLogger(__name__)

# Mapping quartiers Lomé → arrondissement (1–5)
# Source: découpage administratif officiel Lomé
_QUARTIER_MAP: dict[str, int] = {
    # Arrondissement 1 — centre-nord
    "agoenyivé": 1, "agoè-nyivé": 1, "agoe nyive": 1, "adidogomé": 1,
    "togblékopé": 1, "togblekope": 1, "doulassamé": 1,
    # Arrondissement 2 — est
    "bè": 2, "be": 2, "hédzranawoé": 2, "hedzranawoe": 2,
    "kégué": 2, "kegue": 2, "zanguéra": 2, "zanguera": 2,
    # Arrondissement 3 — sud-est côtier
    "kodjoviakopé": 3, "kodjoviakope": 3, "baguida": 3,
    "aflao-gakli": 3, "aflao gakli": 3, "agbalépédogan": 3,
    # Arrondissement 4 — centre-ouest
    "nyékonakpoè": 4, "nyekonakpoe": 4, "tokoin": 4,
    "amoutivé": 4, "amoutive": 4, "agbalepedogan": 4,
    "quartier administratif": 4, "centre": 4,
    # Arrondissement 5 — nord
    "agoè": 5, "agoe": 5, "cacavéli": 5, "cacaveli": 5,
    "nukafu": 5, "lomé 2": 5,
}

# Champs address Nominatim à inspecter (ordre de priorité)
_ADDRESS_FIELDS = ["suburb", "neighbourhood", "quarter", "district", "city_district"]


async def get_arrondissement(lat: float, lon: float) -> int:
    """Reverse geocode via Nominatim OSM → numéro arrondissement Lomé (1–5).
    Retourne 1 par défaut si non reconnu.
    """
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get(
                "https://nominatim.openstreetmap.org/reverse",
                params={"lat": lat, "lon": lon, "format": "json", "addressdetails": 1},
                headers={"User-Agent": "CityVoice/1.0 okeerwin5@gmail.com"},
            )
            resp.raise_for_status()
            data = resp.json()

        address = data.get("address", {})
        for field in _ADDRESS_FIELDS:
            val = address.get(field, "")
            if not val:
                continue
            key = val.lower().strip()
            if key in _QUARTIER_MAP:
                return _QUARTIER_MAP[key]
            # Recherche partielle
            for quartier, arrond in _QUARTIER_MAP.items():
                if quartier in key or key in quartier:
                    return arrond

    except Exception as exc:
        logger.warning("Nominatim geocoding failed for (%s, %s): %s", lat, lon, exc)

    return 1
