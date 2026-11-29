#!/usr/bin/env python3
"""
Backend API Testing for Donas API Panel - Telegram Notification Feature
Tests the Telegram settings endpoints and notification trigger flow.
"""
import requests
import sys
import json
from typing import Optional

# Backend URL from frontend/.env
BACKEND_URL = "https://a0ef4dad-d6dc-495f-8b6b-5894342f5fa0.preview.emergentagent.com"
API_BASE = f"{BACKEND_URL}/api"

# Test credentials from /app/memory/test_credentials.md
TEST_CREDENTIALS = {
    "identifier": "donas@gmail.com",
    "password": "Ads102030@@"
}

# Test project slug
PROJECT_SLUG = "projeto-1"

# Test session ID for tracking tests
TEST_SESSION_ID = "test-tg-backend-001"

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

def test_get_feed(token: str) -> Optional[list]:
    """Test GET /api/projects/{slug}/feed"""
    print_test("Get Visitor Feed")
    
    url = f"{API_BASE}/projects/{PROJECT_SLUG}/feed"
    headers = {"Authorization": f"Bearer {token}"}
    
    print_info(f"GET {url}")
    print_info(f"Headers: Authorization: Bearer {token[:20]}...")
    
    try:
        response = requests.get(url, headers=headers, timeout=10)
        print_info(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print_success(f"Feed retrieved successfully - {len(data)} visitors")
            
            # Check if visitors have email and password fields
            if len(data) > 0:
                sample = data[0]
                print_info(f"Sample visitor fields: {list(sample.keys())}")
                
                has_email = "email" in sample
                has_password = "password" in sample
                
                if has_email and has_password:
                    print_success("Visitors have 'email' and 'password' fields")
                    
                    # Show sample data (masked)
                    email_val = sample.get("email", "")
                    password_val = sample.get("password", "")
                    print_info(f"Sample email: {email_val if email_val else '(empty)'}")
                    print_info(f"Sample password: {'*' * len(password_val) if password_val else '(empty)'}")
                else:
                    if not has_email:
                        print_error("Visitors missing 'email' field")
                    if not has_password:
                        print_error("Visitors missing 'password' field")
                
                return data
            else:
                print_info("Feed is empty - no visitors to check")
                return []
                
        elif response.status_code == 401:
            print_error("Unauthorized - token may be invalid")
            return None
        elif response.status_code == 404:
            print_error(f"Project '{PROJECT_SLUG}' not found")
            return None
        else:
            print_error(f"Get feed failed with status {response.status_code}")
            print_error(f"Response: {response.text}")
            return None
            
    except Exception as e:
        print_error(f"Get feed request failed: {str(e)}")
        return None

def test_delete_visitor(token: str, session_id: str) -> bool:
    """Test DELETE /api/projects/{slug}/visitors/{session_id}"""
    print_test(f"Delete Visitor (session_id: {session_id[:20]}...)")
    
    url = f"{API_BASE}/projects/{PROJECT_SLUG}/visitors/{session_id}"
    headers = {"Authorization": f"Bearer {token}"}
    
    print_info(f"DELETE {url}")
    print_info(f"Headers: Authorization: Bearer {token[:20]}...")
    
    try:
        response = requests.delete(url, headers=headers, timeout=10)
        print_info(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print_info(f"Response: {json.dumps(data, indent=2)}")
            
            if data.get("ok") and data.get("deleted"):
                print_success("Visitor deleted successfully")
                return True
            else:
                print_error("Delete response missing 'ok: true' or 'deleted: true'")
                return False
                
        elif response.status_code == 404:
            print_error("Visitor not found")
            return False
        else:
            print_error(f"Delete failed with status {response.status_code}")
            print_error(f"Response: {response.text}")
            return False
            
    except Exception as e:
        print_error(f"Delete request failed: {str(e)}")
        return False

def test_feed_count_after_delete(token: str, initial_count: int) -> bool:
    """Verify feed count decreased after deletion"""
    print_test("Verify Feed Count After Deletion")
    
    url = f"{API_BASE}/projects/{PROJECT_SLUG}/feed"
    headers = {"Authorization": f"Bearer {token}"}
    
    print_info(f"GET {url}")
    print_info(f"Initial count: {initial_count}")
    
    try:
        response = requests.get(url, headers=headers, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            new_count = len(data)
            print_info(f"New count: {new_count}")
            
            if new_count == initial_count - 1:
                print_success(f"Feed count decreased by 1 (from {initial_count} to {new_count})")
                return True
            else:
                print_error(f"Feed count did not decrease correctly (expected {initial_count - 1}, got {new_count})")
                return False
        else:
            print_error(f"Failed to get feed: status {response.status_code}")
            return False
            
    except Exception as e:
        print_error(f"Request failed: {str(e)}")
        return False

def test_get_telegram_settings(token: str) -> bool:
    """Test GET /api/settings/telegram"""
    print_test("Get Telegram Settings")
    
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

def test_put_telegram_settings(token: str) -> bool:
    """Test PUT /api/settings/telegram"""
    print_test("Update Telegram Settings")
    
    url = f"{API_BASE}/settings/telegram"
    headers = {"Authorization": f"Bearer {token}"}
    payload = {
        "chat_id": "-1003421200061",
        "enabled": True
    }
    
    print_info(f"PUT {url}")
    print_info(f"Payload: {json.dumps(payload, indent=2)}")
    
    try:
        response = requests.put(url, json=payload, headers=headers, timeout=10)
        print_info(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print_info(f"Response: {json.dumps(data, indent=2)}")
            
            # Verify the settings were saved
            if data.get("chat_id") == payload["chat_id"] and data.get("enabled") == payload["enabled"]:
                print_success("Settings saved successfully")
                print_success(f"chat_id: {data['chat_id']}")
                print_success(f"enabled: {data['enabled']}")
                return True
            else:
                print_error("Settings not saved correctly")
                return False
        else:
            print_error(f"Request failed with status {response.status_code}")
            print_error(f"Response: {response.text}")
            return False
            
    except Exception as e:
        print_error(f"Request failed: {str(e)}")
        return False

def test_telegram_test_message(token: str) -> bool:
    """Test POST /api/settings/telegram/test"""
    print_test("Send Telegram Test Message")
    
    url = f"{API_BASE}/settings/telegram/test"
    headers = {"Authorization": f"Bearer {token}"}
    
    print_info(f"POST {url}")
    print_info("Note: This will send a real test message to the configured Telegram chat")
    
    try:
        response = requests.post(url, headers=headers, timeout=15)
        print_info(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print_info(f"Response: {json.dumps(data, indent=2)}")
            
            if data.get("ok") and "message" in data:
                print_success("Test message sent successfully")
                print_success(f"Message: {data['message']}")
                return True
            else:
                print_error("Response missing 'ok: true' or 'message' field")
                return False
        elif response.status_code == 400:
            print_error("Bad request - check bot token and chat ID configuration")
            print_error(f"Response: {response.text}")
            return False
        else:
            print_error(f"Request failed with status {response.status_code}")
            print_error(f"Response: {response.text}")
            return False
            
    except Exception as e:
        print_error(f"Request failed: {str(e)}")
        return False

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
    """Test POST /api/track/{slug}/data with email+password (triggers notification)"""
    print_test("Send Tracking Data with Email+Password")
    
    url = f"{API_BASE}/track/{PROJECT_SLUG}/data"
    payload = {
        "session_id": TEST_SESSION_ID,
        "fields": {
            "email": "backend-test@test.com",
            "password": "TestPass123"
        }
    }
    
    print_info(f"POST {url}")
    print_info(f"Payload: {json.dumps(payload, indent=2)}")
    print_info("Note: This should trigger a Telegram notification if enabled")
    
    try:
        response = requests.post(url, json=payload, timeout=10)
        print_info(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print_info(f"Response: {json.dumps(data, indent=2)}")
            
            if data.get("ok"):
                print_success("Tracking data sent successfully")
                print_success("Telegram notification should have been triggered")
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

def main():
    print(f"\n{Colors.BLUE}{'='*80}{Colors.RESET}")
    print(f"{Colors.BLUE}Donas API Panel - Telegram Notification Feature Tests{Colors.RESET}")
    print(f"{Colors.BLUE}Backend: {BACKEND_URL}{Colors.RESET}")
    print(f"{Colors.BLUE}{'='*80}{Colors.RESET}")
    
    results = {
        "login": False,
        "get_telegram_settings": False,
        "put_telegram_settings": False,
        "telegram_test_message": False,
        "create_tracking_session": False,
        "send_tracking_data": False,
        "cleanup_test_visitor": False
    }
    
    # Test 1: Login
    token = test_login()
    if not token:
        print_error("\n❌ Login failed - cannot proceed with other tests")
        sys.exit(1)
    results["login"] = True
    
    # Test 2: Get Telegram Settings
    if test_get_telegram_settings(token):
        results["get_telegram_settings"] = True
    else:
        print_error("\n⚠️ Get Telegram settings failed - continuing with other tests")
    
    # Test 3: Update Telegram Settings
    if test_put_telegram_settings(token):
        results["put_telegram_settings"] = True
    else:
        print_error("\n⚠️ Update Telegram settings failed - continuing with other tests")
    
    # Test 4: Send Test Message
    if test_telegram_test_message(token):
        results["telegram_test_message"] = True
    else:
        print_error("\n⚠️ Telegram test message failed - this may be due to invalid bot token/chat ID")
    
    # Test 5: Create Tracking Session (no auth)
    if test_create_tracking_session():
        results["create_tracking_session"] = True
    else:
        print_error("\n❌ Create tracking session failed - skipping notification trigger test")
        # Still try cleanup
        test_cleanup_test_visitor(token)
        print_summary(results)
        sys.exit(1)
    
    # Test 6: Send Tracking Data with Email+Password (triggers notification)
    if test_send_tracking_data_with_credentials():
        results["send_tracking_data"] = True
        print_info("\n✓ Notification trigger test completed")
        print_info("Check your Telegram chat for the notification message")
    else:
        print_error("\n❌ Send tracking data failed")
    
    # Test 7: Cleanup Test Visitor
    if test_cleanup_test_visitor(token):
        results["cleanup_test_visitor"] = True
    else:
        print_error("\n⚠️ Cleanup failed - test visitor may still exist in database")
    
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
