from datetime import datetime, timedelta
import re
import uuid

from bcrypt import checkpw, gensalt, hashpw
from flask.views import MethodView
from flask_jwt_extended import create_access_token, create_refresh_token, get_jwt_identity, jwt_required
from flask_smorest import Blueprint, abort
from marshmallow import Schema, ValidationError, fields
from marshmallow.validate import Email, Length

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


class LoginSchema(Schema):
    email = fields.Email(required=True)
    password = fields.Str(required=True)


class EmailVerificationSchema(Schema):
    token = fields.Str(required=True)
    redirect_uri = fields.Url(required=False)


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

            password_hash = hashpw(password.encode("utf-8"), gensalt()).decode("utf-8")
            verification_token = uuid.uuid4().hex

            citizen = Citizen(
                email=email,
                password_hash=password_hash,
                full_name=full_name,
                home_municipality_id=municipality_id,
                email_verification_token=verification_token,
                verification_sent_at=datetime.utcnow()
            )
            db.session.add(citizen)
            db.session.commit()
            db.session.refresh(citizen)

            print(f"[REGISTER] Citizen created with ID: {citizen.id}")
            send_verification_email(citizen, verification_token, payload.get("verification_redirect_uri"))
            return {"message": "Verification email sent", "citizen_id": citizen.id}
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
    @blp.arguments(EmailVerificationSchema, location="query")
    @blp.response(200)
    def get(self, payload):
        token = payload["token"]
        redirect_uri = payload.get("redirect_uri")

        citizen = Citizen.query.filter_by(email_verification_token=token).first()
        if not citizen:
            abort(404, message="Invalid or expired verification token")

        citizen.verified = True
        citizen.email_verification_token = None
        citizen.verification_sent_at = None
        db.session.commit()

        return {
            "message": "Email verified",
            "redirect_url": redirect_uri or Config.EMAIL_VERIFICATION_REDIRECT_URL
        }


@blp.route("/refresh")
class CitizenTokenRefreshResource(MethodView):
    @jwt_required(refresh=True)
    @blp.response(200, TokenSchema)
    def post(self):
        identity = get_jwt_identity()
        return _create_tokens(identity)
