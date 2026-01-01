import os
import sys
sys.path.append('.')

# Set Flask app environment
os.environ['FLASK_APP'] = 'app.py'

from app import create_app
from database import db

app = create_app()
with app.app_context():
    from sqlalchemy import inspect
    inspector = inspect(db.engine)
    columns = inspector.get_columns('resources')
    print("Current resources table columns:")
    for col in columns:
        print(f"- {col['name']}: {col['type']}")