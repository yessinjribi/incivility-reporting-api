from urllib.parse import quote_plus

from flask import current_app
from sendgrid import SendGridAPIClient
from sendgrid.helpers.mail import Mail

from config import Config


def send_verification_email(email: str = None, full_name: str = None, token: str = None, 
                           token_type: str = "citizen", citizen=None, redirect_uri: str | None = None) -> None:
    """
    Send verification email via SendGrid
    
    Can be called with either:
    - citizen object: send_verification_email(citizen=citizen_obj, token=token)
    - Official details: send_verification_email(email=email, full_name=name, token=token, token_type="official")
    """
    api_key = Config.SENDGRID_API_KEY
    if not api_key:
        current_app.logger.error("SendGrid API key is not configured")
        return

    # Handle both citizen object and keyword arguments
    if citizen:
        email = citizen.email
        full_name = citizen.full_name
    
    if not email or not full_name or not token:
        current_app.logger.error("Missing required parameters for email: email=%s, full_name=%s, token=%s", 
                                email, full_name, bool(token))
        return

    redirect_location = redirect_uri or Config.EMAIL_VERIFICATION_REDIRECT_URL
    token_param = quote_plus(token)
    redirect_param = quote_plus(redirect_location)
    verification_base = Config.EMAIL_VERIFICATION_ENDPOINT
    verification_link = f"{verification_base}?token={token_param}&redirect_uri={redirect_param}"

    subject = "Confirmez votre adresse e-mail / Confirm Your Email"
    plain_body = (
        f"Bonjour {full_name},\n"
        f"Veuillez confirmer votre adresse e-mail en cliquant sur le lien suivant:\n{verification_link}\n\n"
        f"---\n"
        f"Hello {full_name},\n"
        f"Please confirm your email by visiting the link above.\n\n"
        f"---\n"
        f"السلام عليكم {full_name},\n"
        f"يرجى تأكيد بريدك الإلكتروني من خلال الرابط أعلاه."
    )
    html_body = (
        f"<h2>Email Verification / تأكيد البريد الإلكتروني</h2>"
        f"<p>Bonjour {full_name},</p>"
        f"<p>Veuillez confirmer votre adresse e-mail en cliquant <a href=\"{verification_link}\">ici</a>.</p>"
        f"<p>&nbsp;</p>"
        f"<p>Hello {full_name},</p>"
        f"<p>Please confirm your email by clicking <a href=\"{verification_link}\">here</a>.</p>"
        f"<p>&nbsp;</p>"
        f"<p>السلام عليكم {full_name},</p>"
        f"<p>يرجى تأكيد بريدك الإلكتروني من خلال <a href=\"{verification_link}\">هذا الرابط</a>.</p>"
        f"<p>&nbsp;</p>"
        f"<p><small>This link will expire in 30 days.</small></p>"
    )

    message = Mail(
        from_email=Config.SENDGRID_SENDER_EMAIL,
        to_emails=email,
        subject=subject,
        plain_text_content=plain_body,
        html_content=html_body
    )

    client = SendGridAPIClient(api_key)
    try:
        response = client.send(message)
        current_app.logger.info(f"Verification email sent to {email}. Status: {response.status_code}")
    except Exception as exc:
        current_app.logger.error(f"Failed to send verification email to {email}: {str(exc)}")
        raise
