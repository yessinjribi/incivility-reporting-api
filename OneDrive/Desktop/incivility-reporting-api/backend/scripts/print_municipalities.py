from app import create_app
from database import db
from sqlalchemy import text
import json

app = create_app()
with app.app_context():
    rows = db.session.execute(text('SELECT id, name_fr, overall_budget FROM municipalities')).fetchall()
    out = []
    for r in rows:
        out.append({'id': r[0], 'name': r[1], 'overall_budget': None if r[2] is None else float(r[2])})
    print(json.dumps(out, indent=2))
