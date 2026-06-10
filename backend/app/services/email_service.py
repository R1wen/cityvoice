"""
Resend email integration stub.
Used for: submission confirmations + status update notifications.
"""
import os

RESEND_API_KEY = os.getenv("RESEND_API_KEY")
FROM_EMAIL = "noreply@cityvoice.tg"


async def send_report_confirmation(to_email: str, report_id: int, title: str) -> bool:
    if not RESEND_API_KEY:
        print(f"[email] RESEND_API_KEY not set — skipping confirmation to {to_email}")
        return False

    # TODO: implement
    # import resend
    # resend.api_key = RESEND_API_KEY
    # resend.Emails.send({...})
    raise NotImplementedError("Resend integration pending")


async def send_status_update(to_email: str, report_id: int, new_status: str) -> bool:
    if not RESEND_API_KEY:
        return False
    raise NotImplementedError("Resend integration pending")
