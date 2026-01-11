import base64
import binascii
import hashlib
import os
import re
import uuid
from datetime import datetime
from io import BytesIO
from pathlib import Path

from flask import current_app
from flask_smorest import abort
from marshmallow import ValidationError
from PIL import Image
from werkzeug.utils import secure_filename

_DATA_URI_PATTERN = re.compile(r"data:(image/(png|jpeg|jpg|webp));base64,(.+)", re.IGNORECASE)


def persist_report_photos(photo_payloads):
    """Save the decoded photos locally and return the metadata list."""
    if not photo_payloads:
        return []

    upload_path = Path(current_app.config["PHOTO_UPLOAD_PATH"])
    upload_path.mkdir(parents=True, exist_ok=True)

    max_size = current_app.config["MAX_PHOTO_SIZE_MB"] * 1024 * 1024
    url_base = current_app.config["PHOTO_URL_BASE"].rstrip("/")
    storage_provider = current_app.config["PHOTO_STORAGE_PROVIDER"]

    stored = []
    for payload in photo_payloads:
        normalized = _normalize_payload(payload)
        decoded, extension = _decode_image(normalized["data"])
        _ensure_size(decoded, max_size)

        base_name = _build_filename(normalized.get("filename"))
        filename = f"{base_name}.{extension}"
        saved_path = upload_path / filename

        with open(saved_path, "wb") as handle:
            handle.write(decoded)

        stored.append({
            "url": f"{url_base}/{filename}",
            "filename": filename,
            "type": normalized.get("type", "report"),
            "storage_provider": storage_provider,
            "created_at": to_isoutc(datetime.utcnow()),
            "size_bytes": len(decoded),
            "hash": hashlib.sha256(decoded).hexdigest()
        })

    return stored


def _normalize_payload(value):
    if isinstance(value, str):
        return {"data": value}
    if isinstance(value, dict):
        if "data" not in value:
            abort(400, message="Each photo entry needs a data field.")
        return value
    abort(400, message="Photo payloads must be objects or base64 strings.")


def _decode_image(payload: str):
    match = _DATA_URI_PATTERN.match(payload.strip())
    if match:
        payload = match.group(3)
    try:
        decoded = base64.b64decode(payload)
    except (binascii.Error, ValueError):
        abort(400, message="Invalid base64 content for the image.")

    try:
        with Image.open(BytesIO(decoded)) as image:
            image_format = image.format
    except (OSError, ValueError):
        abort(400, message="The provided file is not a valid image.")

    if not image_format:
        abort(400, message="Unable to determine the image format.")

    extension = image_format.lower()
    if extension == "jpeg":
        extension = "jpg"

    if extension not in current_app.config["ALLOWED_IMAGE_EXTENSIONS"]:
        abort(400, message="Unsupported image format.")

    return decoded, extension


def _ensure_size(data, max_size):
    if len(data) > max_size:
        abort(400, message="Image exceeds maximum permitted size.")


def _build_filename(provided=None):
    candidate = provided or f"photo-{uuid.uuid4().hex}"
    base = secure_filename(os.path.splitext(candidate)[0])
    if not base:
        base = f"photo-{uuid.uuid4().hex}"
    return f"{base}-{uuid.uuid4().hex[:6]}"