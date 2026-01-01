#!/usr/bin/env python3
import os
import sys
sys.path.append('.')
os.environ['FLASK_APP'] = 'app.py'

from app import create_app
from database import db
from models.resource import Resource

app = create_app()
with app.app_context():
    print('🔄 Updating existing resources with depreciation data...')
    
    # Define depreciable resources and their characteristics
    depreciable_updates = {
        'Garbage Truck - 5 Tons': {'is_depreciable': True, 'estimated_lifetime_hours': 17520.0},
        'Water Truck': {'is_depreciable': True, 'estimated_lifetime_hours': 17520.0},
        'Shovels': {'is_depreciable': True, 'estimated_lifetime_hours': 4380.0},
        'Brooms': {'is_depreciable': True, 'estimated_lifetime_hours': 2190.0},
        'Wheelbarrows': {'is_depreciable': True, 'estimated_lifetime_hours': 8760.0},
        'Safety Vests': {'is_depreciable': True, 'estimated_lifetime_hours': 2920.0},
        'Uniforms': {'is_depreciable': True, 'estimated_lifetime_hours': 4380.0}
    }
    
    updated_count = 0
    for resource_name, updates in depreciable_updates.items():
        resource = Resource.query.filter_by(name=resource_name).first()
        if resource:
            resource.is_depreciable = updates['is_depreciable']
            resource.estimated_lifetime_hours = updates['estimated_lifetime_hours']
            resource.usage_hours_accumulated = 0.0  # Reset to 0
            updated_count += 1
            print(f'✅ Updated {resource_name} - Lifetime: {updates["estimated_lifetime_hours"]}h')
        else:
            print(f'⚠️ Resource not found: {resource_name}')
    
    db.session.commit()
    print(f'\n✅ Successfully updated {updated_count} resources as depreciable!')