import logging
import os

import resend

logger = logging.getLogger(__name__)

_RESEND_API_KEY = os.getenv("RESEND_API_KEY", "")
_FROM_EMAIL = "CityVoice <noreply@cityvoice.tg>"

_URGENCE_LABELS = {"faible": "Faible", "moyen": "Moyen", "critique": "CRITIQUE"}
_STATUT_LABELS = {
    "soumis": "Soumis",
    "en_cours": "En cours de traitement",
    "resolu": "Résolu",
    "rejete": "Rejeté",
}


async def send_confirmation(
    email: str,
    numero_ticket: str,
    categorie: str,
    urgence: str,
) -> bool:
    """Envoie email de confirmation au citoyen après soumission."""
    if not _RESEND_API_KEY:
        logger.warning("RESEND_API_KEY absent — email confirmation ignoré pour %s", email)
        return False

    resend.api_key = _RESEND_API_KEY
    urgence_label = _URGENCE_LABELS.get(urgence, urgence)

    try:
        resend.Emails.send({
            "from": _FROM_EMAIL,
            "to": [email],
            "subject": f"CityVoice — Votre signalement {numero_ticket} a été reçu",
            "html": f"""
<!DOCTYPE html>
<html lang="fr">
<body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333;">
  <div style="background: #1a56db; padding: 20px; border-radius: 8px 8px 0 0;">
    <h1 style="color: white; margin: 0; font-size: 24px;">CityVoice</h1>
    <p style="color: #c7d9ff; margin: 4px 0 0;">Plateforme civique de Lomé</p>
  </div>
  <div style="background: #f9fafb; padding: 24px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
    <h2 style="color: #1a56db;">Votre signalement a été reçu</h2>
    <p>Merci pour votre contribution à l'amélioration de Lomé.</p>
    <div style="background: white; border: 1px solid #e5e7eb; border-radius: 6px; padding: 16px; margin: 16px 0;">
      <p style="margin: 0 0 8px;"><strong>Numéro de ticket :</strong> <span style="font-family: monospace; color: #1a56db; font-size: 18px;">{numero_ticket}</span></p>
      <p style="margin: 0 0 8px;"><strong>Catégorie :</strong> {categorie.capitalize()}</p>
      <p style="margin: 0;"><strong>Niveau d'urgence :</strong> {urgence_label}</p>
    </div>
    <p>Conservez ce numéro pour suivre l'évolution de votre signalement. Vous serez notifié par email à chaque mise à jour.</p>
    <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;">
    <p style="font-size: 12px; color: #9ca3af;">CityVoice — Lomé, Togo. Cet email est envoyé automatiquement, merci de ne pas y répondre.</p>
  </div>
</body>
</html>
""",
        })
        return True
    except Exception as exc:
        logger.error("Échec envoi email confirmation %s: %s", numero_ticket, exc)
        return False


async def send_statut_update(
    email: str,
    numero_ticket: str,
    nouveau_statut: str,
    commentaire: str | None = None,
) -> bool:
    """Notifie le citoyen d'un changement de statut de son signalement."""
    if not _RESEND_API_KEY:
        logger.warning("RESEND_API_KEY absent — email statut ignoré pour %s", email)
        return False

    resend.api_key = _RESEND_API_KEY
    statut_label = _STATUT_LABELS.get(nouveau_statut, nouveau_statut)
    commentaire_html = (
        f'<div style="background: #f0fdf4; border-left: 4px solid #22c55e; padding: 12px; margin: 16px 0;"><p style="margin: 0;"><strong>Note de l\'agent :</strong> {commentaire}</p></div>'
        if commentaire
        else ""
    )

    try:
        resend.Emails.send({
            "from": _FROM_EMAIL,
            "to": [email],
            "subject": f"CityVoice — Mise à jour de votre signalement {numero_ticket}",
            "html": f"""
<!DOCTYPE html>
<html lang="fr">
<body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333;">
  <div style="background: #1a56db; padding: 20px; border-radius: 8px 8px 0 0;">
    <h1 style="color: white; margin: 0; font-size: 24px;">CityVoice</h1>
    <p style="color: #c7d9ff; margin: 4px 0 0;">Plateforme civique de Lomé</p>
  </div>
  <div style="background: #f9fafb; padding: 24px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
    <h2 style="color: #1a56db;">Statut mis à jour</h2>
    <p>Le statut de votre signalement <strong>{numero_ticket}</strong> a changé.</p>
    <div style="background: white; border: 1px solid #e5e7eb; border-radius: 6px; padding: 16px; margin: 16px 0;">
      <p style="margin: 0 0 8px;"><strong>Numéro de ticket :</strong> <span style="font-family: monospace; color: #1a56db;">{numero_ticket}</span></p>
      <p style="margin: 0;"><strong>Nouveau statut :</strong> <span style="color: #1a56db; font-weight: bold;">{statut_label}</span></p>
    </div>
    {commentaire_html}
    <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;">
    <p style="font-size: 12px; color: #9ca3af;">CityVoice — Lomé, Togo. Cet email est envoyé automatiquement, merci de ne pas y répondre.</p>
  </div>
</body>
</html>
""",
        })
        return True
    except Exception as exc:
        logger.error("Échec envoi email statut %s: %s", numero_ticket, exc)
        return False
