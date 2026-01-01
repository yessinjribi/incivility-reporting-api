#!/usr/bin/env python3
"""
Real cost calculation test with correct hourly rates
"""
import os
import sys
sys.path.append('.')
os.environ['FLASK_APP'] = 'app.py'

from app import create_app
from database import db
from models.resource import Resource

app = create_app()
with app.app_context():
    print('🧮 Testing CORRECTED Usage-Based Cost Calculation')
    print('=' * 60)
    
    # Get depreciable resources
    depreciable_resources = Resource.query.filter_by(is_depreciable=True).limit(3).all()
    
    for resource in depreciable_resources:
        print(f"\n📊 Testing: {resource.name}")
        print(f"   - Unit Cost: {resource.unit_cost:,.2f} TND")
        print(f"   - Lifetime Hours: {resource.estimated_lifetime_hours:,.0f}h")
        
        # CORRECT calculation: unit_cost ÷ lifetime_hours 
        correct_hourly_rate = resource.unit_cost / resource.estimated_lifetime_hours
        print(f"   - CORRECT Hourly Rate: {correct_hourly_rate:.2f} TND/hour")
        
        # Test scenarios
        scenarios = [1, 3, 8, 24]
        print("   - Usage Cost Scenarios:")
        
        for hours in scenarios:
            usage_cost = correct_hourly_rate * hours
            old_cost = resource.unit_cost
            savings_percent = ((old_cost - usage_cost) / old_cost) * 100
            
            print(f"     * {hours}h usage: {usage_cost:.2f} TND")
            print(f"       (vs full cost {old_cost:,.0f} TND = {savings_percent:.1f}% savings)")
    
    # Real-world example with Garbage Truck
    print("\n🚚 REAL-WORLD EXAMPLE: Illegal Dumping Incident")
    print("=" * 60)
    
    garbage_truck = Resource.query.filter_by(name="Garbage Truck - 5 Tons").first()
    if garbage_truck:
        incident_hours = 3  # 3-hour cleanup
        
        # OLD system cost
        old_system_cost = garbage_truck.unit_cost
        
        # NEW system cost  
        hourly_rate = garbage_truck.unit_cost / garbage_truck.estimated_lifetime_hours
        new_system_cost = hourly_rate * incident_hours
        
        savings = old_system_cost - new_system_cost
        savings_percent = (savings / old_system_cost) * 100
        
        print(f"🔴 OLD System Cost: {old_system_cost:,.2f} TND (full asset allocation)")
        print(f"🟢 NEW System Cost: {new_system_cost:.2f} TND (3h usage @ {hourly_rate:.2f} TND/h)")
        print(f"💰 SAVINGS: {savings:,.2f} TND ({savings_percent:.1f}% reduction)")
        print(f"📈 Cost Efficiency: {savings/new_system_cost:.0f}x more realistic")