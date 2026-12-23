import os
import requests
from flask import current_app


def send_verification_email(to_email, username, verify_url):
    """Send an account verification email via Brevo HTTP API.

    In local development without BREVO_API_KEY configured, logs the link
    so developers can verify accounts without external credentials.
    """
    api_key = os.environ.get('BREVO_API_KEY')
    from_email = os.environ.get('FROM_EMAIL')
    from_name = os.environ.get('FROM_NAME', 'Smart Finance Manager')

    if not api_key or not from_email:
        is_production = bool(os.environ.get('RENDER') or os.environ.get('DATABASE_URL'))
        if is_production:
            current_app.logger.error("BREVO_API_KEY or FROM_EMAIL is not configured.")
            return False
        current_app.logger.warning(
            "BREVO_API_KEY/FROM_EMAIL not set. Dev verification link for %s: %s",
            to_email,
            verify_url,
        )
        return True

    payload = {
        "sender": {"name": from_name, "email": from_email},
        "to": [{"email": to_email, "name": username}],
        "subject": "Verify your Smart Finance Manager email",
        "htmlContent": (
            f"<p>Hi {username},</p>"
            "<p>Thanks for signing up for <strong>Smart Finance Manager</strong>.</p>"
            f'<p><a href="{verify_url}" style="display:inline-block;padding:10px 20px;'
            'background:#4e54c8;color:#fff;text-decoration:none;border-radius:6px;">'
            "Verify Email Address</a></p>"
            f"<p>Or copy and paste this link into your browser:<br>{verify_url}</p>"
            "<p>This link expires in 30 minutes.</p>"
        ),
    }

    try:
        resp = requests.post(
            "https://api.brevo.com/v3/smtp/email",
            headers={
                "accept": "application/json",
                "api-key": api_key,
                "content-type": "application/json",
            },
            json=payload,
            timeout=10,
        )
        if resp.status_code in (200, 201, 202):
            return True
        current_app.logger.error("Brevo API error (%s): %s", resp.status_code, resp.text)
        return False
    except requests.RequestException as exc:
        current_app.logger.error("Failed to send verification email: %s", exc)
        return False
