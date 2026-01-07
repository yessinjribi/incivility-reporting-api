from app import create_app
app = create_app()
with app.app_context():
    from models import MunicipalityOfficial, Report
    name = 'Ferjani Sassi'
    o = MunicipalityOfficial.query.filter(MunicipalityOfficial.full_name==name).first()
    if not o:
        print('Official not found for name:', name)
    else:
        print('Official id:', o.id, 'email:', getattr(o, 'email', None), 'role:', getattr(o, 'role', None))
        rs = Report.query.filter(Report.assigned_to_official_id==o.id).all()
        print('Assigned reports count:', len(rs))
        for r in rs:
            print('CASE:', r.case_id, 'STATUS:', r.status.value, 'CREATED:', r.created_at, 'RESOLVED:', r.resolved_at)
