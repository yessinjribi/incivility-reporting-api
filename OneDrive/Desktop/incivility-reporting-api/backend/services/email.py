from urllib.parse import quote_plus

from flask import current_app
from sendgrid import SendGridAPIClient
from sendgrid.helpers.mail import Mail

from config import Config


def send_verification_email(citizen, token: str, redirect_uri: str | None = None) -> None:
    api_key = Config.SENDGRID_API_KEY
    if not api_key:
        raise RuntimeError("SendGrid API key is not configured")

    redirect_location = redirect_uri or Config.EMAIL_VERIFICATION_REDIRECT_URL
    token_param = quote_plus(token)
    redirect_param = quote_plus(redirect_location)
    verification_base = Config.EMAIL_VERIFICATION_ENDPOINT
    verification_link = f"{verification_base}?token={token_param}&redirect_uri={redirect_param}"

    subject = "Confirmez votre adresse e-mail"
    plain_body = (
        "Bonjour {name},\n"
        "Veuillez confirmer votre adresse e-mail en cliquant sur le lien suivant:\n{link}\n\n"
        "English: Please confirm your email by visiting the same link above.\n"
        "العربية: يرجى تأكيد بريدك الإلكتروني من خلال الرابط نفسه."
    ).format(name=citizen.full_name, link=verification_link)
    html_body = (
        f"<p>Bonjour {citizen.full_name},</p>"
        f"<p>Veuillez confirmer votre adresse e-mail en cliquant <a href=\"{verification_link}\">ici</a>.</p>"
        f"<p>English: Please confirm your email by visiting the same link above.</p>"
        f"<p>العربية: يرجى تأكيد بريدك الإلكتروني من خلال الرابط نفسه.</p>"
    )

    message = Mail(
        from_email=Config.SENDGRID_SENDER_EMAIL,
        to_emails=citizen.email,
        subject=subject,
        plain_text_content=plain_body,
        html_content=html_body
    )

    client = SendGridAPIClient(api_key)
    try:
        client.send(message)
    except Exception as exc:
        current_app.logger.error("Failed to send verification email: %s", exc)
        raise
