import os
import requests
from flask import current_app


def _send_brevo_email(to_email, username, subject, html_content, dev_label, dev_url):
    """Send a transactional email via Brevo HTTP API, with a dev-mode logger fallback."""
    api_key = os.environ.get('BREVO_API_KEY')
    from_email = os.environ.get('FROM_EMAIL')
    from_name = os.environ.get('FROM_NAME', 'Smart Finance Manager')

    if not api_key or not from_email:
        is_production = bool(os.environ.get('RENDER') or os.environ.get('DATABASE_URL'))
        if is_production:
            current_app.logger.error("BREVO_API_KEY or FROM_EMAIL is not configured.")
            return False
        current_app.logger.warning(
            "BREVO_API_KEY/FROM_EMAIL not set. Dev %s link for %s: %s",
            dev_label,
            to_email,
            dev_url,
        )
        return True

    payload = {
        "sender": {"name": from_name, "email": from_email},
        "to": [{"email": to_email, "name": username}],
        "subject": subject,
        "htmlContent": html_content,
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
        current_app.logger.error("Failed to send %s email: %s", dev_label, exc)
        return False


def send_verification_email(to_email, username, verify_url):
    """Send an account verification email via Brevo HTTP API."""
    html_content = (
        f"<p>Hi {username},</p>"
        "<p>Thanks for signing up for <strong>Smart Finance Manager</strong>.</p>"
        f'<p><a href="{verify_url}" style="display:inline-block;padding:10px 20px;'
        'background:#4e54c8;color:#fff;text-decoration:none;border-radius:6px;">'
        "Verify Email Address</a></p>"
        f"<p>Or copy and paste this link into your browser:<br>{verify_url}</p>"
        "<p>This link expires in 30 minutes.</p>"
    )
    return _send_brevo_email(
        to_email,
        username,
        "Verify your Smart Finance Manager email",
        html_content,
        "verification",
        verify_url,
    )


def send_password_reset_email(to_email, username, reset_url):
    """Send a password reset email via Brevo HTTP API."""
    html_content = (
        f"<p>Hi {username},</p>"
        "<p>We received a request to reset your <strong>Smart Finance Manager</strong> password.</p>"
        f'<p><a href="{reset_url}" style="display:inline-block;padding:10px 20px;'
        'background:#4e54c8;color:#fff;text-decoration:none;border-radius:6px;">'
        "Reset Password</a></p>"
        f"<p>Or copy and paste this link into your browser:<br>{reset_url}</p>"
        "<p>This link expires in 15 minutes. If you did not request this, you can ignore this email.</p>"
    )
    return _send_brevo_email(
        to_email,
        username,
        "Reset your Smart Finance Manager password",
        html_content,
        "password reset",
        reset_url,
    )
