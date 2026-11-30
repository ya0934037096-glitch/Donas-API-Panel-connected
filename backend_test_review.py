#!/usr/bin/env python3
"""
Comprehensive test for all endpoints mentioned in the review request.
"""
import requests
import json
import sys

BASE_URL = "https://bcb8133d-ad82-4f07-978d-61c611b4ce22.preview.emergentagent.com/api"
LOGIN_EMAIL = "donas@gmail.com"
LOGIN_PASSWORD = "Ads102030@@"

def print_test(num, description):
    print(f"\n{'='*80}")
    print(f"TEST {num}: {description}")
    print('='*80)

def print_result(success, message, data=None):
    status = "✅ PASS" if success else "❌ FAIL"
    print(f"{status}: {message}")
    if data:
        print(f"Data: {json.dumps(data, indent=2)}")

# Global token
auth_token = None

def test_1_auth_login():
    """Test 1: Auth login with donas@gmail.com / Ads102030@@"""
    global auth_token
    print_test(1, "Auth login")
    
    try:
        response = requests.post(
            f"{BASE_URL}/auth/login",
            json={"identifier": LOGIN_EMAIL, "password": LOGIN_PASSWORD},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            auth_token = data.get("token")
            user = data.get("user", {})
            
            if auth_token:
                print_result(True, f"Login successful. Token obtained. User: {user.get('name')} ({user.get('role')})")
                return True
            else:
                print_result(False, "No token in response", data)
                return False
        else:
            print_result(False, f"Login failed with status {response.status_code}", response.json())
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False

def get_headers():
    return {"Authorization": f"Bearer {auth_token}", "Content-Type": "application/json"}

def test_2_projects_list():
    """Test 2: GET /api/projects - should return 3+ projects"""
    print_test(2, "Projects list (should return 3+ projects)")
    
    try:
        response = requests.get(f"{BASE_URL}/projects", headers=get_headers(), timeout=10)
        
        if response.status_code == 200:
            projects = response.json()
            
            if len(projects) >= 3:
                project_names = [p.get('name') for p in projects]
                expected = ["Projeto 1", "Projeto 2", "Concurso IBGE"]
                found = [name for name in expected if name in project_names]
                
                print_result(True, 
                           f"Found {len(projects)} projects (expected 3+). Projects: {', '.join(project_names)}",
                           {"count": len(projects), "expected_found": found})
                return True
            else:
                print_result(False, f"Found {len(projects)} projects (expected 3+)")
                return False
        else:
            print_result(False, f"Failed with status {response.status_code}", response.json())
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False

def test_3_concurso_project_detail():
    """Test 3: GET /api/projects/concurso-ibge - should return project with template='concurso'"""
    print_test(3, "Concurso project detail (template='concurso')")
    
    try:
        response = requests.get(f"{BASE_URL}/projects/concurso-ibge", headers=get_headers(), timeout=10)
        
        if response.status_code == 200:
            project = response.json()
            template = project.get('template')
            
            if template == 'concurso':
                print_result(True, 
                           f"Project has template='concurso'. Name: {project.get('name')}",
                           {"name": project.get('name'), "template": template, "tagline": project.get('tagline')})
                return True
            else:
                print_result(False, f"Template is '{template}', expected 'concurso'", project)
                return False
        else:
            print_result(False, f"Failed with status {response.status_code}", response.json())
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False

def test_4_concurso_dashboard():
    """Test 4: GET /api/projects/concurso-ibge/concurso/dashboard (auth required)"""
    print_test(4, "Concurso dashboard (acessos, inscricoes, valor_total, funnel, conversions)")
    
    try:
        response = requests.get(
            f"{BASE_URL}/projects/concurso-ibge/concurso/dashboard",
            headers=get_headers(),
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            
            required_fields = ["acessos", "inscricoes", "valor_total", "funnel", "conversions"]
            missing = [f for f in required_fields if f not in data]
            
            if missing:
                print_result(False, f"Missing required fields: {missing}", data)
                return False
            
            print_result(True, 
                       f"Dashboard OK: {data.get('acessos')} acessos, {data.get('inscricoes')} inscricoes, R$ {data.get('valor_total'):.2f}, {len(data.get('funnel', []))} funnel stages",
                       {"acessos": data.get('acessos'), "inscricoes": data.get('inscricoes'), 
                        "valor_total": data.get('valor_total'), "funnel_stages": len(data.get('funnel', [])),
                        "conversions": data.get('conversions')})
            return True
        else:
            print_result(False, f"Failed with status {response.status_code}", response.json())
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False

def test_5_concurso_candidates():
    """Test 5: GET /api/projects/concurso-ibge/candidates (auth required)"""
    print_test(5, "Concurso candidates list (name, cpf, cargo, value, status)")
    
    try:
        response = requests.get(
            f"{BASE_URL}/projects/concurso-ibge/candidates",
            headers=get_headers(),
            timeout=10
        )
        
        if response.status_code == 200:
            candidates = response.json()
            
            if len(candidates) > 0:
                required_fields = ["name", "cpf", "cargo", "value", "status"]
                sample = candidates[0]
                missing = [f for f in required_fields if f not in sample]
                
                if missing:
                    print_result(False, f"Missing required fields: {missing}", sample)
                    return False
                
                print_result(True, 
                           f"Candidates list OK: {len(candidates)} candidates with all required fields",
                           {"count": len(candidates), "sample": {
                               "name": sample.get('name'), "cpf": sample.get('cpf'),
                               "cargo": sample.get('cargo'), "value": sample.get('value'),
                               "status": sample.get('status')
                           }})
                return True
            else:
                print_result(False, "No candidates found")
                return False
        else:
            print_result(False, f"Failed with status {response.status_code}", response.json())
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False

def test_6_concurso_activity():
    """Test 6: GET /api/projects/concurso-ibge/concurso/activity (auth required)"""
    print_test(6, "Concurso activity feed")
    
    try:
        response = requests.get(
            f"{BASE_URL}/projects/concurso-ibge/concurso/activity",
            headers=get_headers(),
            timeout=10
        )
        
        if response.status_code == 200:
            activities = response.json()
            
            if len(activities) > 0:
                sample = activities[0]
                print_result(True, 
                           f"Activity feed OK: {len(activities)} activity items",
                           {"count": len(activities), "sample": sample})
                return True
            else:
                print_result(False, "No activity items found")
                return False
        else:
            print_result(False, f"Failed with status {response.status_code}", response.json())
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False

def test_7_concurso_analytics():
    """Test 7: GET /api/projects/concurso-ibge/concurso/analytics (auth required)"""
    print_test(7, "Concurso analytics (device_breakdown, top_locations)")
    
    try:
        response = requests.get(
            f"{BASE_URL}/projects/concurso-ibge/concurso/analytics",
            headers=get_headers(),
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            
            required_fields = ["device_breakdown", "top_locations"]
            missing = [f for f in required_fields if f not in data]
            
            if missing:
                print_result(False, f"Missing required fields: {missing}", data)
                return False
            
            print_result(True, 
                       f"Analytics OK: {len(data.get('device_breakdown', []))} device stages, {len(data.get('top_locations', []))} locations",
                       {"device_breakdown_count": len(data.get('device_breakdown', [])),
                        "top_locations_count": len(data.get('top_locations', []))})
            return True
        else:
            print_result(False, f"Failed with status {response.status_code}", response.json())
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False

def test_8_operador_project_feed():
    """Test 8: GET /api/projects/projeto-1/feed (auth required) - no regression"""
    print_test(8, "Operador project feed (no regression)")
    
    try:
        response = requests.get(
            f"{BASE_URL}/projects/projeto-1/feed",
            headers=get_headers(),
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            
            if isinstance(data, list):
                print_result(True, 
                           f"Operador project feed OK: {len(data)} visitors (no regression)",
                           {"visitor_count": len(data)})
                return True
            else:
                print_result(False, "Feed response is not a list", {"type": type(data).__name__})
                return False
        else:
            print_result(False, f"Failed with status {response.status_code}", response.json())
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False

def test_9_tracking_session_and_data():
    """Test 9: POST /api/track/concurso-ibge/session and POST /api/track/concurso-ibge/data"""
    print_test(9, "Tracking: session + data submission (should create candidates)")
    
    test_session_id = "test-review-001"
    
    try:
        # Create session
        print("\n  Step 9a: Create tracking session...")
        session_response = requests.post(
            f"{BASE_URL}/track/concurso-ibge/session",
            json={
                "session_id": test_session_id,
                "event": "visit",
                "path": "/inscricao",
                "device": "Mobile",
                "os": "Android",
                "browser": "Chrome"
            },
            timeout=10
        )
        
        if session_response.status_code != 200:
            print_result(False, f"Failed to create session: {session_response.status_code}", session_response.json())
            return False
        
        print(f"  ✓ Session created: {test_session_id}")
        
        # Send data
        print("\n  Step 9b: Send candidate data...")
        data_response = requests.post(
            f"{BASE_URL}/track/concurso-ibge/data",
            json={
                "session_id": test_session_id,
                "fields": {
                    "nome": "TEST_Review Test",
                    "cpf": "999.888.777-66",
                    "cargo": "Analista",
                    "valor": "75",
                    "status": "pix_gerado"
                }
            },
            timeout=10
        )
        
        if data_response.status_code != 200:
            print_result(False, f"Failed to send data: {data_response.status_code}", data_response.json())
            return False
        
        print(f"  ✓ Data sent: TEST_Review Test")
        
        # Wait for processing
        import time
        time.sleep(2)
        
        # Verify candidate created
        print("\n  Step 9c: Verify candidate created...")
        search_response = requests.get(
            f"{BASE_URL}/projects/concurso-ibge/candidates?q=Review",
            headers=get_headers(),
            timeout=10
        )
        
        if search_response.status_code != 200:
            print_result(False, f"Failed to search candidates: {search_response.status_code}", search_response.json())
            return False
        
        candidates = search_response.json()
        test_candidate = next((c for c in candidates if "TEST_Review" in c.get("name", "")), None)
        
        if test_candidate:
            # Cleanup
            print("\n  Step 9d: Cleanup test candidate...")
            delete_response = requests.delete(
                f"{BASE_URL}/projects/concurso-ibge/candidates/{test_candidate.get('id')}",
                headers=get_headers(),
                timeout=10
            )
            
            if delete_response.status_code == 200:
                print(f"  ✓ Test candidate deleted")
            
            print_result(True, 
                       "Tracking integration OK: session + data submission creates candidates",
                       {"candidate_name": test_candidate.get('name'), "cpf": test_candidate.get('cpf')})
            return True
        else:
            print_result(False, "Candidate not found after tracking submission")
            return False
            
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False

def main():
    print("\n" + "="*80)
    print("DONAS API PANEL - COMPREHENSIVE BACKEND TESTING")
    print("Review Request: Test all Concurso endpoints + no regression")
    print("="*80)
    
    tests = [
        test_1_auth_login,
        test_2_projects_list,
        test_3_concurso_project_detail,
        test_4_concurso_dashboard,
        test_5_concurso_candidates,
        test_6_concurso_activity,
        test_7_concurso_analytics,
        test_8_operador_project_feed,
        test_9_tracking_session_and_data,
    ]
    
    results = []
    for test_func in tests:
        try:
            result = test_func()
            results.append((test_func.__name__, result))
        except Exception as e:
            print(f"\n❌ EXCEPTION in {test_func.__name__}: {str(e)}")
            results.append((test_func.__name__, False))
    
    # Summary
    print("\n" + "="*80)
    print("TEST SUMMARY")
    print("="*80)
    
    passed = sum(1 for _, result in results if result)
    total = len(results)
    
    for test_name, result in results:
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{status}: {test_name}")
    
    print("\n" + "="*80)
    print(f"TOTAL: {passed}/{total} tests passed ({passed/total*100:.1f}%)")
    print("="*80)
    
    if passed == total:
        print("\n🎉 ALL TESTS PASSED!")
        sys.exit(0)
    else:
        print(f"\n⚠️  {total - passed} TEST(S) FAILED")
        sys.exit(1)

if __name__ == "__main__":
    main()
