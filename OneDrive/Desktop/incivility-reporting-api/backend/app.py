"""
Main Flask Application
Incivility Reporting API
"""
from flask import Flask
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from config import Config, DevelopmentConfig, ProductionConfig
from database import db, migrate
import os
from flask import send_from_directory, current_app

# Import resources
from resources.auth import blp as auth_blp
from resources.reports import blp as reports_blp
from resources.officials import blp as officials_blp
from resources.mayors import blp as mayors_blp
from resources.department_heads import blp as dept_heads_blp
from resources.workers import blp as workers_blp


def create_app(config_class=None):
    """Application factory pattern"""
    app = Flask(__name__)
    
    # Load configuration
    if config_class is None:
        if os.getenv('FLASK_ENV') == 'production':
            config_class = ProductionConfig
        else:
            config_class = DevelopmentConfig
    
    app.config.from_object(config_class)
    
    # Initialize extensions
    db.init_app(app)
    migrate.init_app(app, db)
    # Enable permissive CORS for development (allow frontend dev server)
    # Configure methods and headers explicitly and ensure OPTIONS preflight
    # returns a proper 200 with Access-Control headers for API routes.
    allowed_origins = [
        "http://127.0.0.1:5173",
        "http://localhost:5173"
    ]
    CORS(app, resources={r"/api/*": {"origins": allowed_origins}},
         supports_credentials=True,
         methods=["GET", "HEAD", "POST", "OPTIONS", "PUT", "PATCH", "DELETE"],
         allow_headers=["Content-Type", "Authorization", "X-Requested-With", "Accept"])
    JWTManager(app)
    
    # Register blueprints
    app.register_blueprint(auth_blp)
    app.register_blueprint(reports_blp)
    app.register_blueprint(officials_blp)
    app.register_blueprint(mayors_blp)
    app.register_blueprint(dept_heads_blp)
    app.register_blueprint(workers_blp)
    
    # Health check route
    @app.route('/')
    def index():
        return {'message': 'Incivility Reporting API is running', 'version': 'v1'}, 200
    
    @app.route('/health')
    def health():
        return {'status': 'healthy'}, 200

    # Serve uploaded photos in development at PHOTO_URL_BASE (e.g. /media/photos/...)
    photo_base = app.config.get('PHOTO_URL_BASE', '/media/photos').rstrip('/')
    @app.route(f"{photo_base}/<path:filename>")
    def serve_report_photo(filename):
        upload_dir = app.config.get('PHOTO_UPLOAD_PATH')
        return send_from_directory(upload_dir, filename)

    # Ensure OPTIONS preflight for API routes always returns a proper CORS-enabled response
    @app.before_request
    def _ensure_options_preflight():
        from flask import make_response, request
        # Only handle preflight for API routes
        if request.method == 'OPTIONS' and request.path.startswith('/api'):
            resp = make_response('', 200)
            origin = request.headers.get('Origin')
            if origin and origin in allowed_origins:
                resp.headers['Access-Control-Allow-Origin'] = origin
            else:
                # Fallback to the first allowed origin to ensure header exists
                resp.headers['Access-Control-Allow-Origin'] = allowed_origins[0]
            resp.headers['Access-Control-Allow-Credentials'] = 'true'
            resp.headers['Access-Control-Allow-Methods'] = 'GET,POST,PUT,PATCH,DELETE,OPTIONS'
            resp.headers['Access-Control-Allow-Headers'] = 'Authorization,Content-Type,X-Requested-With,Accept'
            return resp
    
    return app


# Create app instance for flask run
app = create_app()

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
