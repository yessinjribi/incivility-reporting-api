import requests

from flask import current_app, request
from marshmallow import ValidationError


def _resolve_provider():
    provider = (current_app.config.get("CAPTCHA_PROVIDER") or "hcaptcha").lower()
    if provider not in {"hcaptcha", "recaptcha"}:
        provider = "hcaptcha"

    if provider == "recaptcha":
        secret = current_app.config.get("RECAPTCHA_SECRET_KEY")
        verify_url = current_app.config.get("RECAPTCHA_VERIFY_URL")
    else:
        secret = current_app.config.get("HCAPTCHA_SECRET_KEY")
        verify_url = current_app.config.get("HCAPTCHA_VERIFY_URL")

    return provider, secret, verify_url


def verify_captcha_token(token: str) -> dict:
    """Validate the captcha token using the configured provider."""
    if not token:
        raise ValidationError("captcha_token is required")

    provider, secret, verify_url = _resolve_provider()

    if not secret:
        current_app.logger.debug(
            "Skipping CAPTCHA verification because the %s secret key is missing.",
            provider
        )
        return {"success": True, "bypass": True, "provider": provider}

    payload = {"secret": secret, "response": token}
    remote_ip = request.remote_addr
    if remote_ip:
        payload["remoteip"] = remote_ip

    try:
        response = requests.post(verify_url, data=payload, timeout=5)
        response.raise_for_status()
        payload = response.json()
    except (requests.RequestException, ValueError) as exc:
        current_app.logger.warning("CAPTCHA verification failure: %s", exc)
        raise ValidationError("Unable to verify CAPTCHA at the moment")

    if not payload.get("success"):
        raise ValidationError("CAPTCHA token is invalid")

    payload["provider"] = provider
    return payload
