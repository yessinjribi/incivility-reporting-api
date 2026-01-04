from datetime import datetime, timedelta
import secrets
import re
import uuid

from bcrypt import checkpw, gensalt, hashpw
from flask import current_app
from flask.views import MethodView
from flask_jwt_extended import create_access_token, create_refresh_token, get_jwt_identity, jwt_required
from flask_smorest import Blueprint, abort
from marshmallow import Schema, ValidationError, fields, validates_schema
from marshmallow.validate import Email, Length

from config import Config
from database import db
from models import Municipality, MunicipalityOfficial
from models.department_budget import DepartmentBudget
from models.enums import OfficialRole, DepartmentKey
from services.email import send_verification_email


EMAIL_PASSWORD_PATTERN = re.compile(r"(?=.*[a-z])(?=.*[A-Z])(?=.*\W)")

# Hardcoded Root Admin Credentials (not in database)
ROOT_ADMIN_EMAIL = "admin@system.local"
ROOT_ADMIN_PASSWORD = "SuperSecureRootAdmin123!"

blp = Blueprint(
    "officials",
    __name__,
    url_prefix="/api/v1/officials",
    description="Municipality official authentication and management"
)


class OfficialInviteSchema(Schema):
    email = fields.Email(required=True, validate=Length(max=120))
    full_name = fields.Str(required=True, validate=Length(max=100))
    work_municipality_id = fields.UUID(required=True)
    department_key = fields.Str(required=False, allow_none=True, validate=lambda x: x is None or x in ["parks_green_spaces", "urban_planning", "sanitation_health", "shared_services"])
    is_department_head = fields.Bool(required=False, load_default=False)


class OfficialVerifyCodeSchema(Schema):
    email = fields.Email(required=True)
    code = fields.Str(required=True)


class OfficialCompleteSetupSchema(Schema):
    email = fields.Email(required=True)
    password = fields.Str(required=True, validate=Length(min=Config.MIN_PASSWORD_LENGTH))
    home_municipality_id = fields.UUID(required=True)


class OfficialResendSchema(Schema):
    email = fields.Email(required=True)


class OfficialLoginSchema(Schema):
    email = fields.Email(required=True)
    password = fields.Str(required=True)


class SetPasswordSchema(Schema):
    email = fields.Email(required=True)
    password = fields.Str(required=True, validate=Length(min=Config.MIN_PASSWORD_LENGTH))


class SetHomeMunicipalitySchema(Schema):
    home_municipality_id = fields.UUID(required=True)


@blp.route('/set-password')
class OfficialSetPasswordResource(MethodView):
    @blp.arguments(SetPasswordSchema)
    @blp.response(200)
    def post(self, payload):
        email = payload['email'].strip().lower()
        password = payload['password']

        official = MunicipalityOfficial.query.filter_by(email=email).first()
        if not official:
            abort(404, message='Official not found')

        if not official.verified:
            abort(403, message='Account not verified. Please verify your code first.')

        if official.password_hash:
            return {'message': 'Password already set'}, 200

        _validate_password_strength(password)
        password_hash = hashpw(password.encode('utf-8'), gensalt()).decode('utf-8')
        official.password_hash = password_hash
        db.session.commit()

        return {'success': True, 'message': 'Password set'}, 200


@blp.route('/set-home-municipality')
class OfficialSetHomeMunicipalityResource(MethodView):
    @blp.arguments(OfficialCompleteSetupSchema)
    @blp.response(200)
    def post(self, payload):
        # Reuse OfficialCompleteSetupSchema which requires email, password and home_municipality_id
        email = payload['email'].strip().lower()
        password = payload['password']
        home_municipality_id = str(payload['home_municipality_id'])

        official = MunicipalityOfficial.query.filter_by(email=email).first()
        if not official:
            abort(404, message='Official not found')

        if not official.verified:
            abort(403, message='Account not verified. Please verify your code first.')

        # Ensure password is set and matches
        if not official.password_hash:
            abort(400, message='Password not set. Please set a password first.')

        if not checkpw(password.encode('utf-8'), official.password_hash.encode('utf-8')):
            abort(401, message='Invalid password')

        home_municipality = Municipality.query.get(home_municipality_id)
        if not home_municipality:
            abort(404, message='Home municipality not found')

        official.home_municipality_id = home_municipality.id
        official.email_verification_code = None
        official.verification_expires_at = None
        official.verification_sent_at = None
        db.session.commit()

        # Return tokens so frontend can auto-login and redirect
        tokens = _create_tokens(official.id)
        tokens["success"] = True
        tokens["message"] = "Setup complete. Redirecting to dashboard."
        tokens["official"] = {
            "id": str(official.id),
            "email": official.email,
            "full_name": official.full_name,
            "role": official.role.value,
            "department_key": official.department_key.value if official.department_key else None
        }

        return tokens, 200


class RefreshTokenSchema(Schema):
    refresh_token = fields.Str(required=True)


class OfficialTokenSchema(Schema):
    access_token = fields.String()
    refresh_token = fields.String()
    role = fields.String()
    department_key = fields.String(allow_none=True)


@blp.route('/verify-code')
class OfficialVerifyCodeResource(MethodView):
    @blp.arguments(OfficialVerifyCodeSchema)
    @blp.response(200)
    def post(self, payload):
        email = payload['email'].strip().lower()
        code = payload['code'].strip()

        official = MunicipalityOfficial.query.filter_by(email=email).first()
        if not official:
            abort(404, message='Official not found')

        if official.verified:
            return {'message': 'Already verified'}, 200

        if not official.email_verification_code or official.email_verification_code != code:
            abort(400, message='Invalid verification code')

        if official.verification_expires_at and datetime.utcnow() > official.verification_expires_at:
            abort(400, message='Verification code expired')

        official.verified = True
        # Optionally clear code after verification
        official.email_verification_code = None
        official.verification_expires_at = None
        db.session.commit()

        return {'success': True, 'message': 'Verification successful'}, 200


@blp.route('/complete-setup')
class OfficialCompleteSetupResource(MethodView):
    @blp.arguments(OfficialCompleteSetupSchema)
    @blp.response(200)
    def post(self, payload):
        email = payload['email'].strip().lower()
        password = payload['password']
        home_municipality_id = str(payload['home_municipality_id'])

        official = MunicipalityOfficial.query.filter_by(email=email).first()
        if not official:
            abort(404, message='Official not found')

        # Must have verified code first
        if not official.verified:
            abort(403, message='Account not verified. Please verify your code first.')

        # Validate password strength
        _validate_password_strength(password)

        # Validate municipality
        home_municipality = Municipality.query.get(home_municipality_id)
        if not home_municipality:
            abort(404, message='Home municipality not found')

        # Set password and home municipality, clear verification fields
        password_hash = hashpw(password.encode('utf-8'), gensalt()).decode('utf-8')
        official.password_hash = password_hash
        official.home_municipality_id = home_municipality.id
        official.email_verification_code = None
        official.verification_expires_at = None
        official.verification_sent_at = None
        db.session.commit()

        # Create auth tokens so the user can be redirected and logged in immediately
        tokens = _create_tokens(official.id)
        tokens["success"] = True
        tokens["message"] = "Account setup complete. Redirecting to dashboard."
        tokens["official"] = {
            "id": str(official.id),
            "email": official.email,
            "full_name": official.full_name,
            "role": official.role.value,
            "department_key": official.department_key.value if official.department_key else None
        }

        return tokens, 200


@blp.route('/resend-code')
class OfficialResendCodeResource(MethodView):
    @blp.arguments(OfficialResendSchema)
    @blp.response(200)
    def post(self, payload):
        email = payload['email'].strip().lower()
        official = MunicipalityOfficial.query.filter_by(email=email).first()
        if not official:
            abort(404, message='Official not found')

        if official.verified:
            return {'message': 'Already verified'}, 200

        # Limit resend attempts
        if official.verification_resend_count is not None and official.verification_resend_count >= 3:
            abort(429, message='Maximum resend attempts reached')

        code_length = Config.EMAIL_VERIFICATION_CODE_LENGTH
        verification_code = f"{secrets.randbelow(10 ** code_length):0{code_length}d}"
        verification_expires_at = datetime.utcnow() + timedelta(minutes=Config.EMAIL_VERIFICATION_CODE_EXPIRY_MINUTES)

        official.email_verification_code = verification_code
        official.verification_expires_at = verification_expires_at
        official.verification_sent_at = datetime.utcnow()
        official.verification_resend_count = (official.verification_resend_count or 0) + 1
        db.session.commit()

        send_verification_email(
            email=official.email,
            full_name=official.full_name,
            verification_code=verification_code,
            language=Config.DEFAULT_LANGUAGE
        )

        return {'success': True, 'message': 'Verification code resent'}, 200


def _validate_password_strength(password: str):
    if not EMAIL_PASSWORD_PATTERN.search(password):
        raise ValidationError(
            "Password must include at least one uppercase character, one lowercase character, and one symbol."
        )


def _authenticate_root_admin(email: str, password: str) -> bool:
    """Verify root admin credentials"""
    return email == ROOT_ADMIN_EMAIL and password == ROOT_ADMIN_PASSWORD


def _get_authenticated_official() -> MunicipalityOfficial:
    """Get authenticated official from JWT"""
    identity = get_jwt_identity()
    if not identity:
        abort(401, message="Authentication required")
    
    # Handle root admin (special case - not in database)
    if identity == "root-admin-super-user-000":
        # Create a virtual root admin object
        root_admin = MunicipalityOfficial()
        root_admin.id = identity
        root_admin.email = ROOT_ADMIN_EMAIL
        root_admin.full_name = "System Administrator"
        root_admin.role = OfficialRole.SUPER_ADMIN
        root_admin.verified = True
        return root_admin
    
    official = MunicipalityOfficial.query.get(identity)
    if not official:
        abort(404, message="Official not found")
    return official


def _create_tokens(official_id: str):
    access = create_access_token(
        identity=official_id,
        expires_delta=timedelta(minutes=Config.ACCESS_TOKEN_LIFETIME_MINUTES)
    )
    refresh = create_refresh_token(identity=official_id)
    return {
        "access_token": access,
        "refresh_token": refresh
    }


@blp.route("/invite")
class OfficialInviteResource(MethodView):
    @jwt_required()
    @blp.arguments(OfficialInviteSchema)
    def post(self, payload):
        """Create new official (role determined by current user's role)
        - Root Admin creates Mayors
        - Mayor creates Department Heads (is_department_head=true) and Workers (is_department_head=false) in their municipality
        - Department Head creates Workers in their department
        """
        current_official = _get_authenticated_official()
        
        email = payload["email"].strip().lower()
        if MunicipalityOfficial.query.filter_by(email=email).first():
            abort(409, message="Email already registered")
        
        work_municipality = Municipality.query.get(str(payload["work_municipality_id"]))
        if not work_municipality:
            abort(404, message="Work municipality not found")
        
        # Determine what role to create based on current user's role
        target_role = None
        message_suffix = ""
        is_department_head = payload.get("is_department_head", False)
        
        if current_official.role == OfficialRole.SUPER_ADMIN:
            # Root admin creates only mayors
            # SECURITY: Delete previous mayor if exists
            previous_mayor = MunicipalityOfficial.query.filter(
                MunicipalityOfficial.work_municipality_id == work_municipality.id,
                MunicipalityOfficial.role == OfficialRole.MAYOR
            ).first()
            
            if previous_mayor:
                # Delete associated data
                DepartmentBudget.query.filter(
                    DepartmentBudget.municipality_id == work_municipality.id
                ).delete()
                db.session.delete(previous_mayor)
                db.session.commit()
            
            target_role = OfficialRole.MAYOR
            message_suffix = "Mayor"
        
        elif current_official.role == OfficialRole.MAYOR:
            # Mayor can create department heads OR workers
            # Both must have department_key now
            if not payload.get("department_key"):
                abort(400, message="department_key is required for both department heads and workers")
            
            # SECURITY: Force work_municipality_id to be the mayor's municipality
            # Ignore any work_municipality_id sent in the payload
            work_municipality = Municipality.query.get(str(current_official.work_municipality_id))
            if not work_municipality:
                abort(500, message="Mayor's municipality not found")
            
            if is_department_head:
                target_role = OfficialRole.DEPT_HEAD
                message_suffix = "Department Head"
                
                # SECURITY: Delete previous department head with same department_key
                previous_dept_head = MunicipalityOfficial.query.filter(
                    MunicipalityOfficial.work_municipality_id == work_municipality.id,
                    MunicipalityOfficial.role == OfficialRole.DEPT_HEAD,
                    MunicipalityOfficial.department_key == DepartmentKey(payload["department_key"])
                ).first()
                
                if previous_dept_head:
                    # Delete associated budget
                    DepartmentBudget.query.filter(
                        DepartmentBudget.department_head_id == previous_dept_head.id
                    ).delete()
                    db.session.delete(previous_dept_head)
                    db.session.commit()
            else:
                target_role = OfficialRole.FIELD_WORKER
                message_suffix = "Worker"
        
        elif current_official.role == OfficialRole.DEPT_HEAD:
            # Department head can only create workers in their department
            if not payload.get("department_key"):
                abort(400, message="department_key is required for creating workers")
            if payload["department_key"] != current_official.department_key.value:
                abort(403, message="You can only create workers in your department")
            
            # Department heads can only create workers, not other department heads
            if is_department_head:
                abort(403, message="You can only create field workers, not department heads")
            
            target_role = OfficialRole.FIELD_WORKER
            message_suffix = "Worker"
            
            # Can only create in their own municipality
            if current_official.work_municipality_id != work_municipality.id:
                abort(403, message="You can only create workers in your own municipality")
        
        else:
            abort(403, message="You do not have permission to create officials")
        
        # Validate department_key if required for role
        if target_role in [OfficialRole.DEPT_HEAD, OfficialRole.FIELD_WORKER]:
            if not payload.get("department_key"):
                abort(400, message=f"department_key is required for {message_suffix}")
            
            try:
                DepartmentKey[payload["department_key"].upper()]
            except KeyError:
                abort(400, message="Invalid department_key")
        
        code_length = Config.EMAIL_VERIFICATION_CODE_LENGTH
        verification_code = f"{secrets.randbelow(10 ** code_length):0{code_length}d}"
        verification_expires_at = datetime.utcnow() + timedelta(minutes=Config.EMAIL_VERIFICATION_CODE_EXPIRY_MINUTES)

        new_official = MunicipalityOfficial(
            email=email,
            password_hash=None,
            full_name=payload["full_name"].strip(),
            work_municipality_id=work_municipality.id,
            home_municipality_id=None,
            role=target_role,
            department_key=DepartmentKey(payload["department_key"]) if payload.get("department_key") else None,
            email_verification_code=verification_code,
            verification_expires_at=verification_expires_at,
            verification_sent_at=datetime.utcnow(),
            verification_resend_count=0,
            verified=False
        )
        db.session.add(new_official)
        db.session.commit()
        db.session.refresh(new_official)
        
        # Send verification email with 6-digit code
        send_verification_email(
            email=new_official.email,
            full_name=new_official.full_name,
            verification_code=verification_code,
            language=Config.DEFAULT_LANGUAGE
        )
        
        return {
            "success": True,
            "message": f"{message_suffix} account created. Verification email sent.",
            "official_id": new_official.id,
            "email": new_official.email,
            "role": target_role.value
        }, 201


@blp.route("/authenticate")
class AuthenticateResource(MethodView):
    @blp.arguments(SetPasswordSchema)
    def post(self, payload):
        """First login: set password and get tokens. Subsequent logins: authenticate with email+password"""
        email = payload["email"].strip().lower()
        password = payload["password"]
        
        # Check root admin first
        if _authenticate_root_admin(email, password):
            root_admin_id = "root-admin-super-user-000"
            access_token = create_access_token(
                identity=root_admin_id,
                expires_delta=timedelta(minutes=Config.ACCESS_TOKEN_LIFETIME_MINUTES)
            )
            refresh_token = create_refresh_token(identity=root_admin_id)
            
            return {
                "success": True,
                "message": "Login successful",
                "access_token": access_token,
                "refresh_token": refresh_token,
                "official": {
                    "id": root_admin_id,
                    "email": ROOT_ADMIN_EMAIL,
                    "full_name": "System Administrator",
                    "role": "SUPER_ADMIN",
                    "department_key": None
                }
            }, 200
        
        official = MunicipalityOfficial.query.filter_by(email=email).first()

        if not official:
            abort(404, message="Official not found")

        # First-time accounts must complete setup via verify-code -> complete-setup flow
        if not official.password_hash:
            abort(400, message="Account not ready. Please use the first-time connection flow to verify and complete setup.")
        
        if not official.verified:
            abort(403, message="Email not verified. Please check your email for verification link.")
        
        if not checkpw(password.encode("utf-8"), official.password_hash.encode("utf-8")):
            abort(401, message="Invalid email or password")
        
        tokens = _create_tokens(official.id)
        tokens["success"] = True
        tokens["message"] = "Login successful"
        tokens["role"] = official.role.value
        tokens["department_key"] = official.department_key.value if official.department_key else None
        
        return tokens, 200


@blp.route("/refresh")
class OfficialTokenRefreshResource(MethodView):
    @blp.arguments(RefreshTokenSchema)
    def post(self, payload):
        """Refresh both access and refresh tokens using refresh token"""
        refresh_token = payload["refresh_token"]
        
        try:
            # Decode the refresh token to get the identity
            from flask_jwt_extended import decode_token
            decoded = decode_token(refresh_token)
            identity = decoded.get("sub")
            
            if not identity:
                abort(401, message="Invalid refresh token")
            
            # Handle root admin special case
            if identity == "root-admin-super-user-000":
                tokens = _create_tokens(identity)
                tokens["success"] = True
                return tokens, 200
            
            official = MunicipalityOfficial.query.get(identity)
            if not official:
                abort(404, message="Official not found")
            
            tokens = _create_tokens(official.id)
            tokens["success"] = True
            return tokens, 200
        except Exception as e:
            abort(401, message="Invalid or expired refresh token")


@blp.route('/me')
class OfficialMeResource(MethodView):
    @jwt_required()
    @blp.response(200)
    def get(self):
        """Return current authenticated official details"""
        official = _get_authenticated_official()
        return {
            "id": official.id,
            "email": official.email,
            "full_name": official.full_name,
            "role": official.role.value,
            "department_key": official.department_key.value if official.department_key else None,
            "work_municipality_id": official.work_municipality_id,
            "home_municipality_id": official.home_municipality_id
        }, 200


@blp.route("/home-municipality")
class SetHomeMunicipalityResource(MethodView):
    @jwt_required()
    @blp.arguments(SetHomeMunicipalitySchema)
    def patch(self, payload):
        """Set home municipality for official (available to all authenticated officials)"""
        official = _get_authenticated_official()
        
        home_municipality = Municipality.query.get(str(payload["home_municipality_id"]))
        if not home_municipality:
            abort(404, message="Home municipality not found")
        
        official.home_municipality_id = home_municipality.id
        db.session.commit()
        db.session.refresh(official)
        
        return {
            "success": True,
            "message": "Home municipality set successfully",
            "home_municipality_id": official.home_municipality_id,
            "home_municipality": home_municipality.get_name()
        }, 200


class RevokeAccessSchema(Schema):
    official_id = fields.UUID(required=True)


@blp.route("/revoke-access")
class RevokeAccessResource(MethodView):
    @jwt_required()
    @blp.arguments(RevokeAccessSchema)
    def post(self, payload):
        """Revoke access from an official (same permissions as invite)
        - Root Admin can revoke any official
        - Mayor can revoke department heads and workers in their municipality
        - Department Head can revoke workers in their department
        """
        current_official = _get_authenticated_official()
        target_official_id = str(payload["official_id"])
        
        # Can't revoke yourself
        if current_official.id == target_official_id:
            abort(400, message="You cannot revoke your own access")
        
        target_official = MunicipalityOfficial.query.get(target_official_id)
        if not target_official:
            abort(404, message="Official not found")
        
        # Determine if current user can revoke the target official
        can_revoke = False
        
        if current_official.role == OfficialRole.SUPER_ADMIN:
            # Root admin can revoke anyone
            can_revoke = True
        
        elif current_official.role == OfficialRole.MAYOR:
            # Mayor can revoke department heads and workers in their municipality
            if target_official.work_municipality_id == current_official.work_municipality_id:
                if target_official.role in [OfficialRole.DEPT_HEAD, OfficialRole.FIELD_WORKER]:
                    can_revoke = True
        
        elif current_official.role == OfficialRole.DEPT_HEAD:
            # Department head can revoke workers in their department
            if (target_official.work_municipality_id == current_official.work_municipality_id and
                target_official.role == OfficialRole.FIELD_WORKER and
                target_official.department_key == current_official.department_key):
                can_revoke = True
        
        if not can_revoke:
            abort(403, message="You do not have permission to revoke this official")
        
        # Deactivate the official (delete from database)
        db.session.delete(target_official)
        db.session.commit()
        
        return {
            "success": True,
            "message": f"Access revoked for {target_official.full_name}",
            "revoked_official_id": target_official_id
        }, 200
