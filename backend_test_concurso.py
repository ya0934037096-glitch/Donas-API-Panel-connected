#!/usr/bin/env python3
"""
Comprehensive backend testing for Concurso project template feature.
Tests all 11 flows as specified in the review request.
"""
import requests
import json
import sys
from typing import Optional

# Backend URL from frontend/.env
BASE_URL = "https://bcb8133d-ad82-4f07-978d-61c611b4ce22.preview.emergentagent.com/api"

# Test credentials
LOGIN_EMAIL = "donas@gmail.com"
LOGIN_PASSWORD = "Ads102030@@"

# Test data
CONCURSO_SLUG = "concurso-ibge"
TEST_SESSION_ID = "test-new-01"
TEST_CANDIDATE_NAME = "TEST_Teste Backend"
TEST_CANDIDATE_CPF = "000.111.222-33"

# Global token storage
auth_token = None
test_candidate_id = None


def print_test(num: int, description: str):
    """Print test header."""
    print(f"\n{'='*80}")
    print(f"TEST {num}: {description}")
    print('='*80)


def print_result(success: bool, message: str, data: Optional[dict] = None):
    """Print test result."""
    status = "✅ PASS" if success else "❌ FAIL"
    print(f"{status}: {message}")
    if data:
        print(f"Data: {json.dumps(data, indent=2)}")


def login() -> bool:
    """Login and get auth token."""
    global auth_token
    print_test(0, "Login")
    
    try:
        response = requests.post(
            f"{BASE_URL}/auth/login",
            json={"identifier": LOGIN_EMAIL, "password": LOGIN_PASSWORD},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            auth_token = data.get("token")
            if auth_token:
                print_result(True, f"Login successful. Token obtained.")
                return True
            else:
                print_result(False, "No token in response", data)
                return False
        else:
            print_result(False, f"Login failed with status {response.status_code}", response.json())
            return False
    except Exception as e:
        print_result(False, f"Login error: {str(e)}")
        return False


def get_headers() -> dict:
    """Get headers with auth token."""
    return {
        "Authorization": f"Bearer {auth_token}",
        "Content-Type": "application/json"
    }


def test_1_verify_project_template() -> bool:
    """Test 1: Verify project template is 'concurso'."""
    print_test(1, "Verify project template")
    
    try:
        response = requests.get(
            f"{BASE_URL}/projects",
            headers=get_headers(),
            timeout=10
        )
        
        if response.status_code == 200:
            projects = response.json()
            concurso_project = next((p for p in projects if p.get("slug") == CONCURSO_SLUG), None)
            
            if concurso_project:
                template = concurso_project.get("template")
                if template == "concurso":
                    print_result(True, f"Project '{CONCURSO_SLUG}' has template='concurso'", 
                               {"name": concurso_project.get("name"), "template": template})
                    return True
                else:
                    print_result(False, f"Project template is '{template}', expected 'concurso'", concurso_project)
                    return False
            else:
                print_result(False, f"Project '{CONCURSO_SLUG}' not found in projects list")
                return False
        else:
            print_result(False, f"Failed to get projects: {response.status_code}", response.json())
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False


def test_2_concurso_dashboard() -> bool:
    """Test 2: Concurso Dashboard - should return KPIs and funnel."""
    print_test(2, "Concurso Dashboard")
    
    try:
        response = requests.get(
            f"{BASE_URL}/projects/{CONCURSO_SLUG}/concurso/dashboard",
            headers=get_headers(),
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            
            # Check required fields
            required_fields = ["acessos", "inscricoes", "valor_total", "funnel"]
            missing = [f for f in required_fields if f not in data]
            
            if missing:
                print_result(False, f"Missing required fields: {missing}", data)
                return False
            
            # Verify minimum values
            acessos = data.get("acessos", 0)
            inscricoes = data.get("inscricoes", 0)
            valor_total = data.get("valor_total", 0)
            funnel = data.get("funnel", [])
            
            if acessos >= 8 and inscricoes >= 6 and valor_total >= 430 and len(funnel) == 5:
                print_result(True, 
                           f"Dashboard OK: {acessos} acessos, {inscricoes} inscricoes, R$ {valor_total:.2f}, {len(funnel)} funnel stages",
                           {"acessos": acessos, "inscricoes": inscricoes, "valor_total": valor_total, "funnel_stages": len(funnel)})
                return True
            else:
                print_result(False, 
                           f"Dashboard values below expected: acessos={acessos} (>=8), inscricoes={inscricoes} (>=6), valor_total={valor_total} (>=430), funnel={len(funnel)} (5)",
                           data)
                return False
        else:
            print_result(False, f"Failed to get dashboard: {response.status_code}", response.json())
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False


def test_3_candidates_list() -> bool:
    """Test 3: Candidates list - should return 6 candidates with required fields."""
    print_test(3, "Candidates list")
    
    try:
        response = requests.get(
            f"{BASE_URL}/projects/{CONCURSO_SLUG}/candidates",
            headers=get_headers(),
            timeout=10
        )
        
        if response.status_code == 200:
            candidates = response.json()
            
            if len(candidates) >= 6:
                # Check first candidate has required fields
                required_fields = ["name", "cpf", "cargo", "value", "status_label"]
                sample = candidates[0]
                missing = [f for f in required_fields if f not in sample]
                
                if missing:
                    print_result(False, f"Missing required fields in candidate: {missing}", sample)
                    return False
                
                print_result(True, 
                           f"Candidates list OK: {len(candidates)} candidates with all required fields",
                           {"count": len(candidates), "sample": sample})
                return True
            else:
                print_result(False, f"Expected at least 6 candidates, got {len(candidates)}", {"count": len(candidates)})
                return False
        else:
            print_result(False, f"Failed to get candidates: {response.status_code}", response.json())
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False


def test_4_candidates_filter_by_status() -> bool:
    """Test 4: Candidates filter by status - should return only pix_baixado candidates."""
    print_test(4, "Candidates filter by status (pix_baixado)")
    
    try:
        response = requests.get(
            f"{BASE_URL}/projects/{CONCURSO_SLUG}/candidates?status=pix_baixado",
            headers=get_headers(),
            timeout=10
        )
        
        if response.status_code == 200:
            candidates = response.json()
            
            # Check all candidates have pix_baixado status
            wrong_status = [c for c in candidates if c.get("status") != "pix_baixado"]
            
            if wrong_status:
                print_result(False, f"Found {len(wrong_status)} candidates with wrong status", 
                           {"wrong_status_count": len(wrong_status)})
                return False
            
            if len(candidates) >= 2:
                print_result(True, 
                           f"Filter OK: {len(candidates)} candidates with status=pix_baixado",
                           {"count": len(candidates), "sample": candidates[0] if candidates else None})
                return True
            else:
                print_result(False, f"Expected at least 2 candidates with pix_baixado, got {len(candidates)}")
                return False
        else:
            print_result(False, f"Failed to filter candidates: {response.status_code}", response.json())
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False


def test_5_candidates_search() -> bool:
    """Test 5: Candidates search - should find João Silva."""
    print_test(5, "Candidates search (q=João)")
    
    try:
        response = requests.get(
            f"{BASE_URL}/projects/{CONCURSO_SLUG}/candidates?q=João",
            headers=get_headers(),
            timeout=10
        )
        
        if response.status_code == 200:
            candidates = response.json()
            
            if len(candidates) >= 1:
                # Check if João Silva is in results
                joao = next((c for c in candidates if "João" in c.get("name", "")), None)
                
                if joao:
                    print_result(True, 
                               f"Search OK: Found {len(candidates)} candidate(s) matching 'João'",
                               {"count": len(candidates), "found": joao.get("name")})
                    return True
                else:
                    print_result(False, "No candidate with 'João' in name found", {"candidates": candidates})
                    return False
            else:
                print_result(False, f"Expected at least 1 candidate matching 'João', got {len(candidates)}")
                return False
        else:
            print_result(False, f"Failed to search candidates: {response.status_code}", response.json())
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False


def test_6_activity_feed() -> bool:
    """Test 6: Activity feed - should return activity items with required fields."""
    print_test(6, "Activity feed")
    
    try:
        response = requests.get(
            f"{BASE_URL}/projects/{CONCURSO_SLUG}/concurso/activity?limit=10",
            headers=get_headers(),
            timeout=10
        )
        
        if response.status_code == 200:
            activities = response.json()
            
            if len(activities) > 0:
                # Check first activity has required fields
                required_fields = ["type", "label", "at"]
                sample = activities[0]
                missing = [f for f in required_fields if f not in sample]
                
                if missing:
                    print_result(False, f"Missing required fields in activity: {missing}", sample)
                    return False
                
                print_result(True, 
                           f"Activity feed OK: {len(activities)} activity items with all required fields",
                           {"count": len(activities), "sample": sample})
                return True
            else:
                print_result(False, "No activity items found")
                return False
        else:
            print_result(False, f"Failed to get activity feed: {response.status_code}", response.json())
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False


def test_7_analytics() -> bool:
    """Test 7: Analytics - should return device_breakdown, top_locations, chart."""
    print_test(7, "Analytics")
    
    try:
        response = requests.get(
            f"{BASE_URL}/projects/{CONCURSO_SLUG}/concurso/analytics",
            headers=get_headers(),
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            
            # Check required fields
            required_fields = ["device_breakdown", "top_locations", "chart"]
            missing = [f for f in required_fields if f not in data]
            
            if missing:
                print_result(False, f"Missing required fields: {missing}", data)
                return False
            
            device_breakdown = data.get("device_breakdown", [])
            top_locations = data.get("top_locations", [])
            chart = data.get("chart", [])
            
            print_result(True, 
                       f"Analytics OK: {len(device_breakdown)} device stages, {len(top_locations)} locations, {len(chart)} chart points",
                       {"device_breakdown_count": len(device_breakdown), 
                        "top_locations_count": len(top_locations),
                        "chart_count": len(chart)})
            return True
        else:
            print_result(False, f"Failed to get analytics: {response.status_code}", response.json())
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False


def test_8_new_candidate_via_tracking() -> bool:
    """Test 8: New candidate via tracking - create session, send data, verify in candidates list."""
    global test_candidate_id
    print_test(8, "New candidate via tracking")
    
    try:
        # Step 8a: Create tracking session
        print("\n  Step 8a: Create tracking session...")
        session_response = requests.post(
            f"{BASE_URL}/track/{CONCURSO_SLUG}/session",
            json={
                "session_id": TEST_SESSION_ID,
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
        
        print(f"  ✓ Session created: {TEST_SESSION_ID}")
        
        # Step 8b: Send candidate data
        print("\n  Step 8b: Send candidate data...")
        data_response = requests.post(
            f"{BASE_URL}/track/{CONCURSO_SLUG}/data",
            json={
                "session_id": TEST_SESSION_ID,
                "fields": {
                    "nome": TEST_CANDIDATE_NAME,
                    "cpf": TEST_CANDIDATE_CPF,
                    "cargo": "Testador",
                    "valor": "50",
                    "status": "pix_gerado"
                }
            },
            timeout=10
        )
        
        if data_response.status_code != 200:
            print_result(False, f"Failed to send data: {data_response.status_code}", data_response.json())
            return False
        
        print(f"  ✓ Data sent: {TEST_CANDIDATE_NAME}")
        
        # Wait a moment for processing
        import time
        time.sleep(2)
        
        # Step 8c: Verify candidate appears in list
        print("\n  Step 8c: Verify candidate in list...")
        search_response = requests.get(
            f"{BASE_URL}/projects/{CONCURSO_SLUG}/candidates?q=Teste",
            headers=get_headers(),
            timeout=10
        )
        
        if search_response.status_code != 200:
            print_result(False, f"Failed to search candidates: {search_response.status_code}", search_response.json())
            return False
        
        candidates = search_response.json()
        test_candidate = next((c for c in candidates if TEST_CANDIDATE_NAME in c.get("name", "")), None)
        
        if test_candidate:
            test_candidate_id = test_candidate.get("id")
            print_result(True, 
                       f"New candidate created via tracking: {test_candidate.get('name')}",
                       {"id": test_candidate_id, "name": test_candidate.get("name"), 
                        "cpf": test_candidate.get("cpf"), "status": test_candidate.get("status")})
            return True
        else:
            print_result(False, "Candidate not found in list after tracking", {"searched": "Teste", "found_count": len(candidates)})
            return False
            
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False


def test_9_update_candidate_status() -> bool:
    """Test 9: Update candidate status."""
    print_test(9, "Update candidate status")
    
    if not test_candidate_id:
        print_result(False, "No test candidate ID available (test 8 may have failed)")
        return False
    
    try:
        response = requests.post(
            f"{BASE_URL}/projects/{CONCURSO_SLUG}/candidates/{test_candidate_id}/status",
            headers=get_headers(),
            json={"status": "pix_baixado"},
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            
            if data.get("ok"):
                print_result(True, f"Candidate status updated to 'pix_baixado'", data)
                return True
            else:
                print_result(False, "Update response missing 'ok' field", data)
                return False
        else:
            print_result(False, f"Failed to update status: {response.status_code}", response.json())
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False


def test_10_delete_candidate() -> bool:
    """Test 10: Delete candidate."""
    print_test(10, "Delete candidate")
    
    if not test_candidate_id:
        print_result(False, "No test candidate ID available (test 8 may have failed)")
        return False
    
    try:
        response = requests.delete(
            f"{BASE_URL}/projects/{CONCURSO_SLUG}/candidates/{test_candidate_id}",
            headers=get_headers(),
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            
            if data.get("ok") and data.get("deleted"):
                print_result(True, f"Candidate deleted successfully", data)
                return True
            else:
                print_result(False, "Delete response missing 'ok' or 'deleted' field", data)
                return False
        else:
            print_result(False, f"Failed to delete candidate: {response.status_code}", response.json())
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False


def test_11_operador_project_still_works() -> bool:
    """Test 11: Operador project (projeto-1) still works normally."""
    print_test(11, "Operador project still works (projeto-1/feed)")
    
    try:
        response = requests.get(
            f"{BASE_URL}/projects/projeto-1/feed",
            headers=get_headers(),
            timeout=10
        )
        
        if response.status_code == 200:
            data = response.json()
            
            # Check if feed endpoint returns expected structure
            if isinstance(data, list):
                print_result(True, 
                           f"Operador project feed OK: {len(data)} visitors",
                           {"visitor_count": len(data)})
                return True
            else:
                print_result(False, "Feed response is not a list", {"type": type(data).__name__})
                return False
        else:
            print_result(False, f"Failed to get feed: {response.status_code}", response.json())
            return False
    except Exception as e:
        print_result(False, f"Error: {str(e)}")
        return False


def main():
    """Run all tests."""
    print("\n" + "="*80)
    print("CONCURSO PROJECT TEMPLATE - COMPREHENSIVE BACKEND TESTING")
    print("="*80)
    
    # Login first
    if not login():
        print("\n❌ LOGIN FAILED - Cannot proceed with tests")
        sys.exit(1)
    
    # Run all tests
    tests = [
        test_1_verify_project_template,
        test_2_concurso_dashboard,
        test_3_candidates_list,
        test_4_candidates_filter_by_status,
        test_5_candidates_search,
        test_6_activity_feed,
        test_7_analytics,
        test_8_new_candidate_via_tracking,
        test_9_update_candidate_status,
        test_10_delete_candidate,
        test_11_operador_project_still_works,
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
