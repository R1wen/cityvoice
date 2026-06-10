import os
import json
import logging
import re
import base64

import google.generativeai as genai
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GEMINI_MODEL = "gemini-2.0-flash-lite"
_URGENCE_ORDER = ["faible", "moyen", "critique"]

SYSTEM_PROMPT = """Tu es un système d'analyse de signalements urbains pour la ville de Lomé, Togo.
Analyse cette photo et description de problème urbain.
Réponds UNIQUEMENT en JSON valide avec ce format exact :
{
  "categorie": "route|eau|electricite|dechets|securite|autre",
  "sous_categorie": "description courte du problème spécifique",
  "urgence": "faible|moyen|critique",
  "score_confiance": 0.0 à 1.0,
  "justification_urgence": "raison courte en français",
  "service_assigne": "Direction des Services Techniques|Service Eau et Assainissement|Service Électricité|Service Voirie|Police Municipale|Service Général",
  "mots_cles": ["mot1", "mot2"]
}
Critères d'urgence :
- critique : risque immédiat pour la sécurité des personnes (effondrement, câble électrique nu, inondation active)
- moyen : gêne significative ou risque potentiel (nid-de-poule profond, lampadaire cassé, décharge volumineuse)
- faible : désagrément mineur (petite dégradation, détritus isolés)
Ne mets pas le JSON dans un bloc markdown. Retourne uniquement le JSON brut."""


async def analyser_signalement(
    photo_base64: str,
    description: str,
    categorie_choisie: str,
    photo_mime_type: str = "image/jpeg",
) -> dict:
    if not GEMINI_API_KEY:
        return {"statut": "erreur", "message": "GEMINI_API_KEY manquant"}

    try:
        genai.configure(api_key=GEMINI_API_KEY)

        image_bytes = base64.b64decode(photo_base64)

        model = genai.GenerativeModel(
            model_name=GEMINI_MODEL,
            system_instruction=SYSTEM_PROMPT,
            generation_config=genai.GenerationConfig(
                temperature=0.2,
                response_mime_type="application/json",
            ),
        )

        contents = [
            {
                "role": "user",
                "parts": [
                    {"inline_data": {"mime_type": photo_mime_type, "data": image_bytes}},
                    {"text": f"Description du citoyen: {description}\nCatégorie choisie: {categorie_choisie}"},
                ],
            }
        ]

        response = await model.generate_content_async(contents)
        raw_text = response.text.strip()

        raw_text = re.sub(r"^```(?:json)?\s*", "", raw_text, flags=re.MULTILINE)
        raw_text = re.sub(r"\s*```$", "", raw_text, flags=re.MULTILINE)

        analyse = json.loads(raw_text)

        return {
            "statut": "succes",
            "categorie": analyse.get("categorie", categorie_choisie),
            "sous_categorie": analyse.get("sous_categorie"),
            "urgence": analyse.get("urgence", "faible"),
            "score_confiance": float(analyse.get("score_confiance", 0.5)),
            "justification_urgence": analyse.get("justification_urgence"),
            "service_assigne": analyse.get("service_assigne"),
            "mots_cles": analyse.get("mots_cles", []),
        }

    except json.JSONDecodeError as e:
        logger.error("Gemini response not valid JSON: %s", raw_text[:200] if 'raw_text' in dir() else "N/A")
        return {"statut": "erreur", "message": f"Réponse IA invalide (JSON malformé): {str(e)}"}
    except Exception as e:
        logger.exception("Error in analyser_signalement")
        return {"statut": "erreur", "message": f"Erreur API Gemini: {str(e)}"}


async def detecter_doublons(
    lat: float,
    lng: float,
    categorie: str,
    db_session: AsyncSession,
) -> dict:
    try:
        stmt = text("""
            SELECT id, numero_ticket,
                   ST_Distance(
                       localisation::geography,
                       ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography
                   ) AS distance_metres
            FROM signalements
            WHERE
                ST_DWithin(
                    localisation::geography,
                    ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography,
                    50
                )
                AND created_at >= NOW() - INTERVAL '24 hours'
                AND categorie = :categorie
                AND ticket_parent_id IS NULL
                AND localisation IS NOT NULL
            ORDER BY distance_metres ASC
            LIMIT 1
        """)

        result = await db_session.execute(stmt, {"lat": lat, "lng": lng, "categorie": categorie})
        row = result.fetchone()

        if row is None:
            return {"est_doublon": False}

        return {
            "est_doublon": True,
            "ticket_parent_id": str(row.id),
            "distance_metres": round(float(row.distance_metres), 2),
            "numero_ticket_parent": row.numero_ticket,
        }

    except Exception as e:
        logger.error("DB error in detecter_doublons: %s", str(e))
        return {"est_doublon": False}


def calculer_score_urgence_composite(
    score_ia: float,
    urgence_ia: str,
    nombre_votes: int,
    est_doublon: bool,
) -> str:
    urgence = urgence_ia if urgence_ia in _URGENCE_ORDER else "faible"
    idx = _URGENCE_ORDER.index(urgence)

    if score_ia < 0.5:
        logger.warning("Low AI confidence %.2f for urgence=%s — keeping AI result", score_ia, urgence_ia)

    if est_doublon:
        idx = min(idx + 1, 2)

    if nombre_votes > 10:
        idx = min(idx + 1, 2)

    return _URGENCE_ORDER[idx]
