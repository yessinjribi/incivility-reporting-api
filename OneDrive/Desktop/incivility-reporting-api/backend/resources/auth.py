from datetime import datetime, timedelta
import re
import secrets
import uuid
from utils.time import to_isoutc

from bcrypt import checkpw, gensalt, hashpw
from flask.views import MethodView
from flask_jwt_extended import create_access_token, create_refresh_token, get_jwt_identity, jwt_required
from flask_smorest import Blueprint, abort
from marshmallow import Schema, ValidationError, fields
from marshmallow.validate import Email, Length, OneOf
from werkzeug.exceptions import HTTPException

from config import Config
from database import db
from models import Citizen, Municipality
from services.email import send_verification_email


EMAIL_PASSWORD_PATTERN = re.compile(r"(?=.*[a-z])(?=.*[A-Z])(?=.*\W)")


blp = Blueprint(
    "auth",
    __name__,
    url_prefix="/api/v1/auth",
    description="Citizen authentication"
)


class RegisterSchema(Schema):
    email = fields.Email(required=True, validate=Length(max=120))
    password = fields.Str(required=True, validate=Length(min=Config.MIN_PASSWORD_LENGTH))
    full_name = fields.Str(required=True, validate=Length(max=100))
    home_municipality_id = fields.Str(required=True)
    verification_redirect_uri = fields.Url(required=False)
    preferred_language = fields.Str(required=False, validate=OneOf(Config.SUPPORTED_LANGUAGES))


class LoginSchema(Schema):
    email = fields.Email(required=True)
    password = fields.Str(required=True)


class EmailVerificationSchema(Schema):
    email = fields.Email(required=True)
    code = fields.Str(required=True, validate=Length(equal=Config.EMAIL_VERIFICATION_CODE_LENGTH))


class ResendVerificationSchema(Schema):
    email = fields.Email(required=True)


class TokenSchema(Schema):
    access_token = fields.String()
    refresh_token = fields.String()


def _create_tokens(citizen_id: str):
    access = create_access_token(
        identity=citizen_id,
        expires_delta=timedelta(minutes=Config.ACCESS_TOKEN_LIFETIME_MINUTES)
    )
    refresh = create_refresh_token(identity=citizen_id)
    return {
        "access_token": access,
        "refresh_token": refresh
    }


def _validate_password_strength(password: str):
    if not EMAIL_PASSWORD_PATTERN.search(password):
        raise ValidationError(
            "Password must include at least one uppercase character, one lowercase character, and one symbol."
        )


@blp.route("/register")
class CitizenRegisterResource(MethodView):
    @blp.arguments(RegisterSchema)
    @blp.response(201)
    def post(self, payload):
        try:
            print(f"[REGISTER] Received payload: {payload}")
            
            email = payload.get("email", "").strip().lower()
            full_name = payload.get("full_name", "").strip()
            password = payload.get("password", "")
            municipality_id = payload.get("home_municipality_id", "")
            language = (payload.get("preferred_language") or Config.DEFAULT_LANGUAGE).lower()
            
            print(f"[REGISTER] Email: {email}, FullName: {full_name}, MunicipalityID: {municipality_id}")
            
            if not email or not full_name or not password or not municipality_id:
                abort(400, message="Missing required fields")
            
            if Citizen.query.filter_by(email=email).first():
                abort(409, message="Email already registered")

            municipality_id = str(municipality_id).strip()
            municipality = Municipality.query.get(municipality_id)
            if not municipality:
                print(f"[REGISTER] Municipality not found for ID: {municipality_id}")
                abort(404, message="Municipality not found")

            # Validate password strength
            if not EMAIL_PASSWORD_PATTERN.search(password):
                abort(400, message="Password must include at least one uppercase character, one lowercase character, and one symbol")

            if language not in Config.SUPPORTED_LANGUAGES:
                language = Config.DEFAULT_LANGUAGE

            password_hash = hashpw(password.encode("utf-8"), gensalt()).decode("utf-8")
            code_length = Config.EMAIL_VERIFICATION_CODE_LENGTH
            verification_code = f"{secrets.randbelow(10 ** code_length):0{code_length}d}"
            verification_expires_at = datetime.utcnow() + timedelta(
                minutes=Config.EMAIL_VERIFICATION_CODE_EXPIRY_MINUTES
            )
            verification_token = uuid.uuid4().hex

            citizen = Citizen(
                email=email,
                password_hash=password_hash,
                full_name=full_name,
                home_municipality_id=municipality_id,
                email_verification_token=verification_token,
                email_verification_code=verification_code,
                verification_expires_at=verification_expires_at,
                verification_resend_count=0,
                verification_sent_at=datetime.utcnow(),
                preferred_language=language
            )
            db.session.add(citizen)
            db.session.commit()
            db.session.refresh(citizen)

            print(f"[REGISTER] Citizen created with ID: {citizen.id}")
            print(f"[REGISTER] Verification code for {email}: {verification_code}")
            send_verification_email(
                citizen=citizen,
                verification_code=verification_code,
                language=language
            )
            return {
                "message": "Verification code sent",
                "citizen_id": citizen.id,
                "expires_at": to_isoutc(verification_expires_at)
            }
        except HTTPException:
            raise
        except Exception as e:
            db.session.rollback()
            print(f"[REGISTER] Error: {type(e).__name__}: {str(e)}")
            import traceback
            traceback.print_exc()
            abort(500, message=f"Registration failed: {str(e)}")


@blp.route("/login")
class CitizenLoginResource(MethodView):
    @blp.arguments(LoginSchema)
    @blp.response(200, TokenSchema)
    def post(self, payload):
        email = payload["email"].strip().lower()
        citizen = Citizen.query.filter_by(email=email).first()
        if not citizen or not checkpw(payload["password"].encode("utf-8"), citizen.password_hash.encode("utf-8")):
            abort(401, message="Invalid credentials")
        if not citizen.verified:
            abort(403, message="Email address not verified")

        return _create_tokens(citizen.id)


@blp.route("/verify-email")
class CitizenEmailVerificationResource(MethodView):
    @blp.arguments(EmailVerificationSchema)
    @blp.response(200, TokenSchema)
    def post(self, payload):
        email = payload["email"].strip().lower()
        code = payload["code"].strip()

        citizen = Citizen.query.filter_by(email=email).first()
        if not citizen:
            abort(404, message="Account not found")

        if citizen.verified:
            return _create_tokens(citizen.id)

        if not citizen.email_verification_code or citizen.email_verification_code != code:
            abort(400, message="Invalid verification code")

        if citizen.verification_expires_at and datetime.utcnow() > citizen.verification_expires_at:
            abort(400, message="Verification code expired")

        citizen.verified = True
        if citizen.verification_resend_count is None:
            citizen.verification_resend_count = 0
        if not citizen.verification_sent_at:
            citizen.verification_sent_at = datetime.utcnow()
        db.session.commit()

        return _create_tokens(citizen.id)


@blp.route("/resend-verification")
class CitizenResendVerificationResource(MethodView):
    @blp.arguments(ResendVerificationSchema)
    @blp.response(200)
    def post(self, payload):
        email = payload["email"].strip().lower()

        citizen = Citizen.query.filter_by(email=email).first()
        if not citizen:
            abort(404, message="Account not found")

        if citizen.verified:
            abort(400, message="Account already verified")

        if citizen.verification_resend_count >= 3:
            abort(429, message="Maximum resend attempts reached")

        code_length = Config.EMAIL_VERIFICATION_CODE_LENGTH
        verification_code = f"{secrets.randbelow(10 ** code_length):0{code_length}d}"
        verification_expires_at = datetime.utcnow() + timedelta(
            minutes=Config.EMAIL_VERIFICATION_CODE_EXPIRY_MINUTES
        )

        citizen.email_verification_code = verification_code
        citizen.verification_expires_at = verification_expires_at
        citizen.verification_resend_count = (citizen.verification_resend_count or 0) + 1
        citizen.verification_sent_at = datetime.utcnow()
        db.session.commit()

        send_verification_email(
            citizen=citizen,
            verification_code=verification_code,
            language=getattr(citizen, "preferred_language", Config.DEFAULT_LANGUAGE)
        )

        return {
            "message": "Verification code resent",
            "expires_at": to_isoutc(verification_expires_at),
            "remaining_attempts": 3 - citizen.verification_resend_count
        }


@blp.route("/refresh")
class CitizenTokenRefreshResource(MethodView):
    @jwt_required(refresh=True)
    @blp.response(200, TokenSchema)
    def post(self):
        identity = get_jwt_identity()
        return _create_tokens(identity)
