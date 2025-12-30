import requests

from flask import current_app
from marshmallow import ValidationError


def verify_captcha_token(token: str) -> dict:
    """Validate the captcha token using the configured provider."""
    if not token:
        raise ValidationError("captcha_token is required")

    secret = current_app.config.get("HCAPTCHA_SECRET_KEY")
    if not secret:
        current_app.logger.debug("Skipping CAPTCHA verification because the secret key is missing.")
        return {"success": True, "bypass": True}

    try:
        response = requests.post(
            current_app.config["HCAPTCHA_VERIFY_URL"],
            data={"secret": secret, "response": token},
            timeout=5
        )
        response.raise_for_status()
        payload = response.json()
    except (requests.RequestException, ValueError) as exc:
        current_app.logger.warning("CAPTCHA verification failure: %s", exc)
        raise ValidationError("Unable to verify CAPTCHA at the moment")

    if not payload.get("success"):
        raise ValidationError("CAPTCHA token is invalid")

    return payload
