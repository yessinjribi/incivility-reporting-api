from app import create_app
from database import db
from sqlalchemy import text
import json

app = create_app()
with app.app_context():
    with db.engine.connect() as conn:
        # Make overall_budget nullable
        conn.execute(text('ALTER TABLE municipalities ALTER COLUMN overall_budget DROP DEFAULT'))
        conn.execute(text('ALTER TABLE municipalities ALTER COLUMN overall_budget DROP NOT NULL'))
        
        # Set zero overall budgets to NULL for municipalities with department allocations
        conn.execute(text("""
            UPDATE municipalities 
            SET overall_budget = NULL 
            WHERE overall_budget = 0 
            AND id IN (
                SELECT municipality_id 
                FROM department_budgets 
                WHERE COALESCE(allocated_budget,0) > 0
            )
        """))
        
        conn.commit()
        
        # Print current municipality budgets
        rows = conn.execute(text('SELECT id,name_fr,overall_budget FROM municipalities LIMIT 50')).fetchall()
        out = [{'id':r[0],'name':r[1],'overall_budget': None if r[2] is None else float(r[2])} for r in rows]
        print(json.dumps(out, indent=2))
        
print('DB CHANGES APPLIED')