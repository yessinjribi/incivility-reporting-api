"""
Main Flask Application
Incivility Reporting API
"""
from flask import Flask
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_smorest import Api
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
        "http://localhost:5173",
        "http://127.0.0.1:5174",
        "http://localhost:5174"
    ]
    # In development, apply permissive CORS to all routes so the dev frontend receives headers.
    # Prefer explicit origin list instead of wildcard to avoid preflight issues when
    # the frontend dev server uses a different port (e.g., 5174).
    cors_origins = allowed_origins if app.config.get('ENV') == 'production' else allowed_origins + ["*"]
    CORS(app, resources={r"/*": {"origins": cors_origins}},
         supports_credentials=False,
         methods=["GET", "HEAD", "POST", "OPTIONS", "PUT", "PATCH", "DELETE"],
         allow_headers=["Content-Type", "Authorization", "X-Requested-With", "Accept"])
    JWTManager(app)
    
    # Configure OpenAPI / Swagger UI for flask-smorest
    app.config.setdefault('API_TITLE', 'Incivility Reporting API')
    app.config.setdefault('API_VERSION', 'v1')
    app.config.setdefault('OPENAPI_VERSION', '3.0.3')
    # Prefix under which OpenAPI JSON will be served (useful if you namespace your API)
    app.config.setdefault('OPENAPI_URL_PREFIX', '/api')
    # Serve Swagger UI at /api/docs
    app.config.setdefault('OPENAPI_SWAGGER_UI_PATH', '/docs')
    # Use official CDN for swagger-ui assets
    app.config.setdefault('OPENAPI_SWAGGER_UI_URL', 'https://cdn.jsdelivr.net/npm/swagger-ui-dist/')

    # Initialize flask-smorest Api (provides OpenAPI generation and Swagger UI integration)
    api = Api(app)

    # Register blueprints with the Api so they are included in the OpenAPI spec
    api.register_blueprint(auth_blp)
    api.register_blueprint(reports_blp)
    api.register_blueprint(officials_blp)
    api.register_blueprint(mayors_blp)
    api.register_blueprint(dept_heads_blp)
    api.register_blueprint(workers_blp)
    
    # Health check route
    @app.route('/')
    def index():
        return {'message': 'Incivility Reporting API is running', 'version': 'v1'}, 200
    
    @app.route('/health')
    def health():
        return {'status': 'healthy'}, 200

    # Lightweight ping useful for CORS/debugging from dev frontend
    @app.route('/api/v1/ping', methods=['GET', 'OPTIONS'])
    def ping():
        from flask import jsonify, request
        origin = request.headers.get('Origin')
        payload = {
            'message': 'pong',
            'origin_received': origin
        }
        resp = jsonify(payload)
        # Mirror origin in dev to satisfy credentialed requests
        try:
            if app.config.get('ENV') != 'production':
                resp.headers['Access-Control-Allow-Origin'] = origin or 'http://127.0.0.1:5173'
                resp.headers['Access-Control-Allow-Credentials'] = 'true'
                resp.headers['Access-Control-Allow-Methods'] = 'GET,POST,PUT,PATCH,DELETE,OPTIONS'
                resp.headers['Access-Control-Allow-Headers'] = 'Authorization,Content-Type,X-Requested-With,Accept'
        except Exception:
            pass
        return resp, 200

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
            # In development, reply with wildcard to simplify frontend dev server
            if app.config.get('ENV') != 'production':
                resp.headers['Access-Control-Allow-Origin'] = '*'
            else:
                if origin and origin in allowed_origins:
                    resp.headers['Access-Control-Allow-Origin'] = origin
                else:
                    resp.headers['Access-Control-Allow-Origin'] = allowed_origins[0]
            # NOTE: when using wildcard origin, Access-Control-Allow-Credentials must not be true
            if app.config.get('ENV') == 'production':
                resp.headers['Access-Control-Allow-Credentials'] = 'true'
            resp.headers['Access-Control-Allow-Methods'] = 'GET,POST,PUT,PATCH,DELETE,OPTIONS'
            resp.headers['Access-Control-Allow-Headers'] = 'Authorization,Content-Type,X-Requested-With,Accept'
            return resp

    # Ensure every API response includes CORS headers (coverage for non-OPTIONS responses)
    @app.after_request
    def _add_cors_headers(response):
        try:
            from flask import request
            origin = request.headers.get('Origin')
            # In development, be permissive so preflight and error responses include CORS headers
            if app.config.get('ENV') != 'production':
                # use wildcard in dev to simplify frontend dev server access
                response.headers['Access-Control-Allow-Origin'] = '*'
                response.headers['Access-Control-Allow-Methods'] = 'GET,POST,PUT,PATCH,DELETE,OPTIONS'
                response.headers['Access-Control-Allow-Headers'] = 'Authorization,Content-Type,X-Requested-With,Accept'
            else:
                # production: only add for API routes
                if request.path.startswith('/api'):
                    if origin and origin in allowed_origins:
                        response.headers['Access-Control-Allow-Origin'] = origin
                        response.headers['Access-Control-Allow-Credentials'] = 'true'
                        response.headers['Access-Control-Allow-Methods'] = 'GET,POST,PUT,PATCH,DELETE,OPTIONS'
                        response.headers['Access-Control-Allow-Headers'] = 'Authorization,Content-Type,X-Requested-With,Accept'
        except Exception:
            pass
        return response
    
    return app


# Create app instance for flask run
app = create_app()


# Global error handler to ensure CORS headers are present on exceptions
@app.errorhandler(Exception)
def _handle_exception(e):
    from flask import jsonify, request
    # Log full exception with traceback for easier debugging
    app.logger.exception('Unhandled exception')

    try:
        code = getattr(e, 'code', 500)
    except Exception:
        code = 500
    payload = {"message": str(e)}
    resp = jsonify(payload)
    resp.status_code = code

    try:
        origin = request.headers.get('Origin')
        if app.config.get('ENV') != 'production':
            resp.headers['Access-Control-Allow-Origin'] = '*'
            resp.headers['Access-Control-Allow-Methods'] = 'GET,POST,PUT,PATCH,DELETE,OPTIONS'
            resp.headers['Access-Control-Allow-Headers'] = 'Authorization,Content-Type,X-Requested-With,Accept'
        else:
            allowed_origins = ["http://127.0.0.1:5173","http://localhost:5173"]
            if origin and origin in allowed_origins:
                resp.headers['Access-Control-Allow-Origin'] = origin
                resp.headers['Access-Control-Allow-Credentials'] = 'true'
                resp.headers['Access-Control-Allow-Methods'] = 'GET,POST,PUT,PATCH,DELETE,OPTIONS'
                resp.headers['Access-Control-Allow-Headers'] = 'Authorization,Content-Type,X-Requested-With,Accept'
    except Exception:
        pass

    return resp

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
