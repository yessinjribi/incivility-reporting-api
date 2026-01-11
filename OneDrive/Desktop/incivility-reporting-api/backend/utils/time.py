from datetime import timezone


def to_isoutc(dt):
    if not dt:
        return None
    # If naive, assume UTC
    try:
        if getattr(dt, 'tzinfo', None) is None:
            return dt.replace(tzinfo=timezone.utc).isoformat().replace('+00:00', 'Z')
        else:
            return dt.astimezone(timezone.utc).isoformat().replace('+00:00', 'Z')
    except Exception:
        # Fallback
        try:
            return dt.isoformat() + 'Z' if hasattr(dt, 'isoformat') else None
        except Exception:
            return None
