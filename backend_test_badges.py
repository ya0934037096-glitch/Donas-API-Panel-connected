#!/usr/bin/env python3
"""
Backend API Testing for Donas API Panel - Project Notification Badges Feature
Tests the notification badge endpoints and integration with tracking data.
"""
import requests
import sys
import json
from typing import Optional

# Backend URL from frontend/.env
BACKEND_URL = "https://a0ef4dad-d6dc-495f-8b6b-5894342f5fa0.preview.emergentagent.com"
API_BASE = f"{BACKEND_URL}/api"

# Test credentials
TEST_CREDENTIALS = {
    "identifier": "donas@gmail.com",
    "password": "Ads102030@@"
}

# Test project slug - using projeto-2 as specified in review request
PROJECT_SLUG = "projeto-2"

# Test session ID for tracking tests
TEST_SESSION_ID = "badge-test-002"

class Colors:
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    RESET = '\033[0m'

def print_test(name: str):
    print(f"\n{Colors.BLUE}{'='*80}{Colors.RESET}")
    print(f"{Colors.BLUE}TEST: {name}{Colors.RESET}")
    print(f"{Colors.BLUE}{'='*80}{Colors.RESET}")

def print_success(msg: str):
    print(f"{Colors.GREEN}✓ {msg}{Colors.RESET}")

def print_error(msg: str):
    print(f"{Colors.RED}✗ {msg}{Colors.RESET}")

def print_info(msg: str):
    print(f"{Colors.YELLOW}ℹ {msg}{Colors.RESET}")

def test_login() -> Optional[str]:
    """Test POST /api/auth/login"""
    print_test("Login Authentication")
    
    url = f"{API_BASE}/auth/login"
    payload = TEST_CREDENTIALS
    
    print_info(f"POST {url}")
    print_info(f"Payload: {json.dumps(payload, indent=2)}")
    
    try:
        response = requests.post(url, json=payload, timeout=10)
        print_info(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print_info(f"Response: {json.dumps(data, indent=2)}")
            
            if "token" in data and "user" in data:
                print_success("Login successful - token and user returned")
                print_success(f"User: {data['user'].get('name')} ({data['user'].get('role')})")
                return data["token"]
            else:
                print_error("Login response missing 'token' or 'user' field")
                return None
        else:
            print_error(f"Login failed with status {response.status_code}")
            print_error(f"Response: {response.text}")
            return None
            
    except Exception as e:
        print_error(f"Login request failed: {str(e)}")
        return None

def test_get_project_notifications(token: str, test_name: str = "Get Project Notifications") -> Optional[dict]:
    """Test GET /api/projects/notifications"""
    print_test(test_name)
    
    url = f"{API_BASE}/projects/notifications"
    headers = {"Authorization": f"Bearer {token}"}
    
    print_info(f"GET {url}")
    
    try:
        response = requests.get(url, headers=headers, timeout=10)
        print_info(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print_info(f"Response: {json.dumps(data, indent=2)}")
            print_success("Project notifications retrieved successfully")
            
            # Show counts per project
            if data:
                for project_id, count in data.items():
                    print_info(f"Project {project_id}: {count} notification(s)")
            else:
                print_info("No notifications for any project")
            
            return data
        else:
            print_error(f"Request failed with status {response.status_code}")
            print_error(f"Response: {response.text}")
            return None
            
    except Exception as e:
        print_error(f"Request failed: {str(e)}")
        return None

def test_create_tracking_session() -> bool:
    """Test POST /api/track/{slug}/session (no auth required)"""
    print_test("Create Tracking Session")
    
    url = f"{API_BASE}/track/{PROJECT_SLUG}/session"
    payload = {
        "session_id": TEST_SESSION_ID,
        "event": "visit"
    }
    
    print_info(f"POST {url}")
    print_info(f"Payload: {json.dumps(payload, indent=2)}")
    
    try:
        response = requests.post(url, json=payload, timeout=10)
        print_info(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print_info(f"Response: {json.dumps(data, indent=2)}")
            
            if data.get("ok"):
                print_success("Tracking session created successfully")
                return True
            else:
                print_error("Response missing 'ok: true'")
                return False
        else:
            print_error(f"Request failed with status {response.status_code}")
            print_error(f"Response: {response.text}")
            return False
            
    except Exception as e:
        print_error(f"Request failed: {str(e)}")
        return False

def test_send_tracking_data_with_credentials() -> bool:
    """Test POST /api/track/{slug}/data with email+password (triggers notification badge increment)"""
    print_test("Send Tracking Data with Email+Password")
    
    url = f"{API_BASE}/track/{PROJECT_SLUG}/data"
    payload = {
        "session_id": TEST_SESSION_ID,
        "fields": {
            "email": "badge-test@test.com",
            "password": "TestBadge123"
        }
    }
    
    print_info(f"POST {url}")
    print_info(f"Payload: {json.dumps(payload, indent=2)}")
    print_info("Note: This should increment the notification badge counter for projeto-2")
    
    try:
        response = requests.post(url, json=payload, timeout=10)
        print_info(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print_info(f"Response: {json.dumps(data, indent=2)}")
            
            if data.get("ok"):
                print_success("Tracking data sent successfully")
                print_success("Notification badge should have been incremented")
                return True
            else:
                print_error("Response missing 'ok: true'")
                return False
        else:
            print_error(f"Request failed with status {response.status_code}")
            print_error(f"Response: {response.text}")
            return False
            
    except Exception as e:
        print_error(f"Request failed: {str(e)}")
        return False

def test_clear_project_notifications(token: str) -> bool:
    """Test POST /api/projects/notifications/clear/{slug}"""
    print_test("Clear Project Notifications")
    
    url = f"{API_BASE}/projects/notifications/clear/{PROJECT_SLUG}"
    headers = {"Authorization": f"Bearer {token}"}
    
    print_info(f"POST {url}")
    
    try:
        response = requests.post(url, headers=headers, timeout=10)
        print_info(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print_info(f"Response: {json.dumps(data, indent=2)}")
            
            if data.get("ok"):
                print_success("Project notifications cleared successfully")
                return True
            else:
                print_error("Response missing 'ok: true'")
                return False
        else:
            print_error(f"Request failed with status {response.status_code}")
            print_error(f"Response: {response.text}")
            return False
            
    except Exception as e:
        print_error(f"Request failed: {str(e)}")
        return False

def test_cleanup_test_visitor(token: str) -> bool:
    """Test DELETE /api/projects/{slug}/visitors/{session_id} to clean up test data"""
    print_test("Clean Up Test Visitor")
    
    url = f"{API_BASE}/projects/{PROJECT_SLUG}/visitors/{TEST_SESSION_ID}"
    headers = {"Authorization": f"Bearer {token}"}
    
    print_info(f"DELETE {url}")
    
    try:
        response = requests.delete(url, headers=headers, timeout=10)
        print_info(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print_info(f"Response: {json.dumps(data, indent=2)}")
            
            if data.get("ok") and data.get("deleted"):
                print_success("Test visitor cleaned up successfully")
                return True
            else:
                print_error("Response missing 'ok: true' or 'deleted: true'")
                return False
        elif response.status_code == 404:
            print_info("Test visitor not found (may have been already deleted)")
            return True  # Not a failure
        else:
            print_error(f"Request failed with status {response.status_code}")
            print_error(f"Response: {response.text}")
            return False
            
    except Exception as e:
        print_error(f"Request failed: {str(e)}")
        return False

def test_get_telegram_settings(token: str) -> bool:
    """Test GET /api/settings/telegram - verify it still works"""
    print_test("Get Telegram Settings (Verify Existing Endpoint)")
    
    url = f"{API_BASE}/settings/telegram"
    headers = {"Authorization": f"Bearer {token}"}
    
    print_info(f"GET {url}")
    
    try:
        response = requests.get(url, headers=headers, timeout=10)
        print_info(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print_info(f"Response: {json.dumps(data, indent=2)}")
            
            # Check required fields
            required_fields = ["bot_token_masked", "bot_token_set", "chat_id", "enabled"]
            missing_fields = [f for f in required_fields if f not in data]
            
            if not missing_fields:
                print_success("All required fields present in response")
                print_info(f"bot_token_set: {data['bot_token_set']}")
                print_info(f"chat_id: {data['chat_id']}")
                print_info(f"enabled: {data['enabled']}")
                
                # Verify bot_token_set is true as per review request
                if data['bot_token_set']:
                    print_success("bot_token_set is true as expected")
                else:
                    print_error("bot_token_set is false - expected true")
                    return False
                
                return True
            else:
                print_error(f"Missing fields: {missing_fields}")
                return False
        else:
            print_error(f"Request failed with status {response.status_code}")
            print_error(f"Response: {response.text}")
            return False
            
    except Exception as e:
        print_error(f"Request failed: {str(e)}")
        return False

def get_project_id_from_slug(token: str, slug: str) -> Optional[str]:
    """Helper function to get project_id from slug"""
    url = f"{API_BASE}/projects/{slug}"
    headers = {"Authorization": f"Bearer {token}"}
    
    try:
        response = requests.get(url, headers=headers, timeout=10)
        if response.status_code == 200:
            data = response.json()
            return data.get("id")
        return None
    except Exception:
        return None

def main():
    print(f"\n{Colors.BLUE}{'='*80}{Colors.RESET}")
    print(f"{Colors.BLUE}Donas API Panel - Project Notification Badges Feature Tests{Colors.RESET}")
    print(f"{Colors.BLUE}Backend: {BACKEND_URL}{Colors.RESET}")
    print(f"{Colors.BLUE}{'='*80}{Colors.RESET}")
    
    results = {
        "login": False,
        "get_notifications_baseline": False,
        "create_tracking_session": False,
        "send_tracking_data": False,
        "get_notifications_after_data": False,
        "verify_count_increased": False,
        "clear_notifications": False,
        "get_notifications_after_clear": False,
        "verify_count_cleared": False,
        "cleanup_test_visitor": False,
        "telegram_settings_working": False
    }
    
    # Test 1: Login
    token = test_login()
    if not token:
        print_error("\n❌ Login failed - cannot proceed with other tests")
        sys.exit(1)
    results["login"] = True
    
    # Get project_id for projeto-2
    project_id = get_project_id_from_slug(token, PROJECT_SLUG)
    if not project_id:
        print_error(f"\n❌ Could not get project_id for {PROJECT_SLUG}")
        sys.exit(1)
    print_info(f"\nProject ID for {PROJECT_SLUG}: {project_id}")
    
    # Test 2: Get baseline notifications
    baseline_notifications = test_get_project_notifications(token, "Get Project Notifications (Baseline)")
    if baseline_notifications is not None:
        results["get_notifications_baseline"] = True
        baseline_count = baseline_notifications.get(project_id, 0)
        print_info(f"Baseline count for {PROJECT_SLUG}: {baseline_count}")
    else:
        print_error("\n❌ Get baseline notifications failed - cannot proceed")
        sys.exit(1)
    
    # Test 3: Create Tracking Session
    if test_create_tracking_session():
        results["create_tracking_session"] = True
    else:
        print_error("\n❌ Create tracking session failed - skipping remaining tests")
        print_summary(results)
        sys.exit(1)
    
    # Test 4: Send Tracking Data with Email+Password (triggers notification badge increment)
    if test_send_tracking_data_with_credentials():
        results["send_tracking_data"] = True
        print_info("\n✓ Notification badge increment should have been triggered")
    else:
        print_error("\n❌ Send tracking data failed")
        test_cleanup_test_visitor(token)
        print_summary(results)
        sys.exit(1)
    
    # Test 5: Get notifications after sending data
    after_data_notifications = test_get_project_notifications(token, "Get Project Notifications (After Data)")
    if after_data_notifications is not None:
        results["get_notifications_after_data"] = True
        after_data_count = after_data_notifications.get(project_id, 0)
        print_info(f"Count after data for {PROJECT_SLUG}: {after_data_count}")
        
        # Test 6: Verify count increased
        if after_data_count > baseline_count:
            print_success(f"✓ Notification count increased from {baseline_count} to {after_data_count}")
            results["verify_count_increased"] = True
        else:
            print_error(f"✗ Notification count did not increase (baseline: {baseline_count}, after: {after_data_count})")
    else:
        print_error("\n❌ Get notifications after data failed")
    
    # Test 7: Clear notifications
    if test_clear_project_notifications(token):
        results["clear_notifications"] = True
    else:
        print_error("\n❌ Clear notifications failed")
    
    # Test 8: Get notifications after clearing
    after_clear_notifications = test_get_project_notifications(token, "Get Project Notifications (After Clear)")
    if after_clear_notifications is not None:
        results["get_notifications_after_clear"] = True
        after_clear_count = after_clear_notifications.get(project_id, 0)
        print_info(f"Count after clear for {PROJECT_SLUG}: {after_clear_count}")
        
        # Test 9: Verify count is 0 or absent
        if after_clear_count == 0:
            print_success(f"✓ Notification count cleared successfully (count is now 0)")
            results["verify_count_cleared"] = True
        else:
            print_error(f"✗ Notification count not cleared (expected 0, got {after_clear_count})")
    else:
        print_error("\n❌ Get notifications after clear failed")
    
    # Test 10: Cleanup Test Visitor
    if test_cleanup_test_visitor(token):
        results["cleanup_test_visitor"] = True
    else:
        print_error("\n⚠️ Cleanup failed - test visitor may still exist in database")
    
    # Test 11: Verify Telegram settings endpoint still works
    if test_get_telegram_settings(token):
        results["telegram_settings_working"] = True
    else:
        print_error("\n⚠️ Telegram settings endpoint failed")
    
    # Summary
    print_summary(results)
    
    # Exit with appropriate code
    all_passed = all(results.values())
    sys.exit(0 if all_passed else 1)

def print_summary(results: dict):
    """Print test summary"""
    print(f"\n{Colors.BLUE}{'='*80}{Colors.RESET}")
    print(f"{Colors.BLUE}TEST SUMMARY{Colors.RESET}")
    print(f"{Colors.BLUE}{'='*80}{Colors.RESET}")
    
    for test_name, passed in results.items():
        status = f"{Colors.GREEN}✓ PASSED{Colors.RESET}" if passed else f"{Colors.RED}✗ FAILED{Colors.RESET}"
        print(f"{test_name.replace('_', ' ').title()}: {status}")
    
    passed_count = sum(1 for p in results.values() if p)
    total_count = len(results)
    
    print(f"\n{Colors.BLUE}Total: {passed_count}/{total_count} tests passed{Colors.RESET}")
    
    all_passed = all(results.values())
    
    if all_passed:
        print(f"\n{Colors.GREEN}{'='*80}{Colors.RESET}")
        print(f"{Colors.GREEN}✓ ALL TESTS PASSED{Colors.RESET}")
        print(f"{Colors.GREEN}{'='*80}{Colors.RESET}\n")
    else:
        print(f"\n{Colors.RED}{'='*80}{Colors.RESET}")
        print(f"{Colors.RED}✗ SOME TESTS FAILED{Colors.RESET}")
        print(f"{Colors.RED}{'='*80}{Colors.RESET}\n")

if __name__ == "__main__":
    main()
