from urllib.parse import quote_plus

from flask import current_app
from sendgrid import SendGridAPIClient
from sendgrid.helpers.mail import Mail

from config import Config


def _resolve_language(preferred: str | None) -> str:
    if preferred and preferred in Config.SUPPORTED_LANGUAGES:
        return preferred
    return Config.DEFAULT_LANGUAGE


def _build_citizen_code_templates(full_name: str, code: str, language: str) -> tuple[str, str]:
    expiry_minutes = Config.EMAIL_VERIFICATION_CODE_EXPIRY_MINUTES

    templates = {
        "fr": {
            "subject": "Code de vérification de votre compte",
            "plain": (
                f"Bonjour {full_name},\n\n"
                f"Merci de votre inscription. Votre code de vérification est : {code}.\n"
                f"Ce code est valable pendant {expiry_minutes} minutes.\n\n"
                f"Entrez ce code dans l'application pour activer votre compte.\n\n"
                f"Merci,\nL'équipe Incivility Reporting"
            ),
            "html": (
                f"<h2>Code de vérification</h2>"
                f"<p>Bonjour {full_name},</p>"
                f"<p>Merci de votre inscription. Votre code de vérification est : <strong>{code}</strong>.</p>"
                f"<p>Ce code est valable pendant {expiry_minutes} minutes.</p>"
                f"<p>Entrez ce code dans l'application pour activer votre compte.</p>"
                f"<p>Merci,<br>L'équipe Incivility Reporting</p>"
            ),
        },
        "en": {
            "subject": "Your account verification code",
            "plain": (
                f"Hello {full_name},\n\n"
                f"Thanks for signing up. Your verification code is: {code}.\n"
                f"This code is valid for {expiry_minutes} minutes.\n\n"
                f"Enter this code in the app to activate your account.\n\n"
                f"Thank you,\nThe Incivility Reporting Team"
            ),
            "html": (
                f"<h2>Verification Code</h2>"
                f"<p>Hello {full_name},</p>"
                f"<p>Thanks for signing up. Your verification code is: <strong>{code}</strong>.</p>"
                f"<p>This code is valid for {expiry_minutes} minutes.</p>"
                f"<p>Please enter this code in the app to activate your account.</p>"
                f"<p>Thank you,<br>The Incivility Reporting Team</p>"
            ),
        },
        "ar": {
            "subject": "رمز تفعيل حسابك",
            "plain": (
                f"مرحبًا {full_name},\n\n"
                f"شكرًا لتسجيلك. رمز التفعيل الخاص بك هو: {code}.\n"
                f"هذا الرمز صالح لمدة {expiry_minutes} دقيقة.\n\n"
                f"يرجى إدخال هذا الرمز في التطبيق لتفعيل حسابك.\n\n"
                f"شكرًا لك،\nفريق منصة التبليغ عن المخالفات"
            ),
            "html": (
                f"<div style=\"direction: rtl; text-align: right;\">"
                f"<h2>رمز التفعيل</h2>"
                f"<p>مرحبًا {full_name},</p>"
                f"<p>شكرًا لتسجيلك. رمز التفعيل الخاص بك هو: <strong>{code}</strong>.</p>"
                f"<p>هذا الرمز صالح لمدة {expiry_minutes} دقيقة.</p>"
                f"<p>يرجى إدخال هذا الرمز في التطبيق لتفعيل حسابك.</p>"
                f"<p>شكرًا لك،<br>فريق منصة التبليغ عن المخالفات</p>"
                f"</div>"
            ),
        },
    }

    language_key = language if language in templates else Config.DEFAULT_LANGUAGE
    template = templates.get(language_key, templates[Config.DEFAULT_LANGUAGE])
    return template["subject"], template["plain"], template["html"]


def send_verification_email(
    email: str | None = None,
    full_name: str | None = None,
    token: str | None = None,
    token_type: str = "citizen",
    citizen=None,
    redirect_uri: str | None = None,
    verification_code: str | None = None,
    language: str | None = None,
) -> None:
    """
    Send verification email via SendGrid.

    Can be called with either:
    - citizen object: send_verification_email(citizen=citizen_obj, verification_code=code)
    - Official details: send_verification_email(email=email, full_name=name, token=token, token_type="official")
    """
    api_key = Config.SENDGRID_API_KEY
    if not api_key:
        current_app.logger.error("SendGrid API key is not configured")
        return

    if citizen:
        email = citizen.email
        full_name = citizen.full_name
        language = language or getattr(citizen, "preferred_language", None)

    if not email or not full_name:
        current_app.logger.error(
            "Missing required parameters for email: email=%s, full_name=%s", email, full_name
        )
        return

    # Token-based email (officials)
    if token:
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
    else:
        if not verification_code:
            current_app.logger.error("Verification code is required when no token is provided")
            return

        resolved_language = _resolve_language(language)
        subject, plain_body, html_body = _build_citizen_code_templates(full_name, verification_code, resolved_language)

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
