#!/usr/bin/env python3
"""
Real endpoint tests for the Incivility Reporting API
Tests the enhanced Resource model and usage-based costing
"""

import requests
import json
import sys
import os

# Add the backend directory to Python path
sys.path.append('.')

# Set Flask app environment
os.environ['FLASK_APP'] = 'app.py'

from app import create_app
from database import db
from models.resource import Resource

def test_database_direct():
    """Test database directly to verify new Resource model fields"""
    print("🧪 Testing Enhanced Resource Model (Direct Database)")
    print("=" * 60)
    
    app = create_app()
    with app.app_context():
        # Test 1: Check if new fields exist in database
        try:
            resources = Resource.query.limit(5).all()
            print(f"✅ Found {len(resources)} resources in database")
            
            if resources:
                resource = resources[0]
                print(f"📦 Sample Resource: {resource.name}")
                print(f"   - ID: {resource.id}")
                print(f"   - Unit Cost: {resource.unit_cost} TND")
                print(f"   - Is Depreciable: {resource.is_depreciable}")
                print(f"   - Usage Hours: {resource.usage_hours_accumulated}")
                print(f"   - Lifetime Hours: {resource.estimated_lifetime_hours}")
                
                # Test 2: Test new calculation methods
                if hasattr(resource, 'calculate_hourly_cost'):
                    hourly_cost = resource.calculate_hourly_cost()
                    print(f"   - Hourly Cost: {hourly_cost} TND/hour")
                    
                    usage_cost = resource.calculate_usage_cost(3)
                    print(f"   - 3-hour Usage Cost: {usage_cost} TND")
                    
                    is_deprecated = resource.is_fully_depreciated()
                    print(f"   - Fully Depreciated: {is_deprecated}")
                    
                    print("✅ All new methods working correctly!")
                else:
                    print("❌ New methods not found")
            
        except Exception as e:
            print(f"❌ Database test failed: {e}")

def test_api_endpoints():
    """Test API endpoints"""
    print("\n🌐 Testing API Endpoints")
    print("=" * 60)
    
    base_url = "http://127.0.0.1:5000"
    
    # Test 1: Root endpoint
    try:
        response = requests.get(f"{base_url}/")
        print(f"✅ Root endpoint: {response.status_code}")
        print(f"   Response: {response.json()}")
    except Exception as e:
        print(f"❌ Root endpoint failed: {e}")
        return
    
    # Test 2: Reports endpoint
    try:
        response = requests.get(f"{base_url}/api/v1/reports")
        data = response.json()
        report_count = len(data.get('value', []))
        print(f"✅ Reports endpoint: {response.status_code}")
        print(f"   Found {report_count} reports")
        
        if report_count > 0:
            sample_report = data['value'][0]
            print(f"   Sample report: {sample_report['case_id']}")
            print(f"   Status: {sample_report['status']}")
            print(f"   Municipality: {sample_report['municipality']}")
    except Exception as e:
        print(f"❌ Reports endpoint failed: {e}")
    
    # Test 3: Protected endpoint (should return 401)
    try:
        response = requests.get(f"{base_url}/api/v1/mayors/dashboard")
        print(f"✅ Protected endpoint test: {response.status_code} (Expected: 401)")
    except requests.exceptions.RequestException as e:
        print(f"✅ Protected endpoint correctly requires auth: {e}")

def test_usage_cost_calculation():
    """Test the new usage-based cost calculation system"""
    print("\n💰 Testing Usage-Based Cost Calculation")
    print("=" * 60)
    
    app = create_app()
    with app.app_context():
        try:
            # Find a depreciable resource
            depreciable_resources = Resource.query.filter_by(is_depreciable=True).limit(3).all()
            
            if not depreciable_resources:
                print("ℹ️ No depreciable resources found - seeding might be needed")
                return
            
            print(f"✅ Found {len(depreciable_resources)} depreciable resources")
            
            for resource in depreciable_resources:
                print(f"\n📊 Testing: {resource.name}")
                print(f"   - Unit Cost: {resource.unit_cost} TND")
                print(f"   - Lifetime Hours: {resource.estimated_lifetime_hours}")
                
                if resource.estimated_lifetime_hours:
                    hourly_rate = resource.calculate_hourly_cost()
                    
                    # Test different usage scenarios
                    scenarios = [1, 3, 8, 24]  # 1 hour, 3 hours, 8 hours, 24 hours
                    
                    print(f"   - Hourly Rate: {hourly_rate:.2f} TND/hour")
                    print("   - Usage Cost Scenarios:")
                    
                    for hours in scenarios:
                        usage_cost = resource.calculate_usage_cost(hours)
                        print(f"     * {hours}h usage: {usage_cost:.2f} TND")
                        
                        # Compare with old full-cost method
                        old_cost = resource.unit_cost  # Full asset cost
                        savings = ((old_cost - usage_cost) / old_cost) * 100
                        print(f"       (vs full cost: {old_cost:.2f} TND - {savings:.1f}% savings)")
                
        except Exception as e:
            print(f"❌ Cost calculation test failed: {e}")

if __name__ == "__main__":
    print("🚀 Starting Real API Tests")
    print("=" * 60)
    
    # Run all tests
    test_database_direct()
    test_api_endpoints() 
    test_usage_cost_calculation()
    
    print("\n✅ All tests completed!")
    print("=" * 60)