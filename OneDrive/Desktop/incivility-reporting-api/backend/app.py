from flask import Flask
from flask_smorest import Api, Blueprint
from flask.views import MethodView
from flask_jwt_extended import JWTManager
from database import db, migrate
from config import get_config
import os

from resources.auth import blp as auth_blp
from resources.reports import blp as reports_blp
from resources.officials import blp as officials_blp
from resources.workers import blp as workers_blp
from resources.department_heads import blp as dept_heads_blp
from resources.mayors import blp as mayors_blp


jwt = JWTManager()


def create_app(config_name=None):
    """Application factory pattern"""
    app = Flask(__name__)

    # Load configuration
    if config_name is None:
        config_name = os.getenv("FLASK_ENV", "development")
    app.config.from_object(get_config(config_name))

    # Initialize extensions
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)

    # ✅ IMPORTANT: import models so Alembic sees them
    # This must happen after db.init_app(app)
    import models  # noqa: F401

    # Initialize API with Swagger
    api = Api(app)

    # Create a test blueprint
    test_blp = Blueprint(
        "test",
        __name__,
        url_prefix="/api/v1",
        description="Test endpoints"
    )

    @test_blp.route("/health")
    class HealthCheck(MethodView):
        @test_blp.response(200)
        def get(self):
            """Health check endpoint"""
            try:
                db.session.execute(db.text("SELECT 1"))
                db_status = "connected"
            except Exception as e:
                db_status = f"disconnected: {str(e)}"

            return {
                "status": "healthy",
                "database": db_status,
                "version": app.config["API_VERSION"]
            }

    # Register blueprints
    api.register_blueprint(test_blp)
    api.register_blueprint(auth_blp)
    api.register_blueprint(reports_blp)
    api.register_blueprint(officials_blp)
    api.register_blueprint(workers_blp)
    api.register_blueprint(dept_heads_blp)
    api.register_blueprint(mayors_blp)

    # Root route
    @app.route("/")
    def index():
        return {
            "message": "Public Incivility Management API",
            "status": "running",
            "documentation": "/swagger-ui/"
        }

    return app


# Create app instance for flask commands
app = create_app()
