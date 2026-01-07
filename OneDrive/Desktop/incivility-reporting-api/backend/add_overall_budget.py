"""Manually add overall_budget column to municipalities table"""
from database import db
from app import create_app
from sqlalchemy import text

app = create_app()

with app.app_context():
    try:
        # Try to add the column
        db.session.execute(text(
            "ALTER TABLE municipalities ADD COLUMN IF NOT EXISTS overall_budget FLOAT DEFAULT 0.0 NOT NULL"
        ))
        db.session.commit()
        print("✓ Successfully added overall_budget column to municipalities table")
    except Exception as e:
        print(f"Error: {e}")
        db.session.rollback()
