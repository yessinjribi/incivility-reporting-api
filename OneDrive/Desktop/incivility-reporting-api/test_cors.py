#!/usr/bin/env python3
"""
Simple CORS test script
"""
import requests

def test_cors():
    """Test CORS preflight and actual requests"""
    base_url = "http://127.0.0.1:5000"
    
    # Test preflight request (OPTIONS)
    headers = {
        'Origin': 'http://127.0.0.1:5173',
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'Authorization, Content-Type'
    }
    
    try:
        print("Testing OPTIONS preflight request...")
        response = requests.options(f"{base_url}/api/v1/mayors/budget", headers=headers)
        print(f"Status: {response.status_code}")
        print("Headers:")
        for key, value in response.headers.items():
            if 'access-control' in key.lower() or 'cors' in key.lower():
                print(f"  {key}: {value}")
        print()
        
        print("Testing GET request...")
        get_headers = {'Origin': 'http://127.0.0.1:5173'}
        response = requests.get(f"{base_url}/api/v1/mayors/budget", headers=get_headers)
        print(f"Status: {response.status_code}")
        print("CORS Headers:")
        for key, value in response.headers.items():
            if 'access-control' in key.lower() or 'cors' in key.lower():
                print(f"  {key}: {value}")
                
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    test_cors()