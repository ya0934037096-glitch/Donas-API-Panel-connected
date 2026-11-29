#!/usr/bin/env python3
"""
Comprehensive Backend Regression Test for Donas API Panel
Tests all backend endpoints after migration to new environment.

Test flows:
1. Auth: POST /api/auth/login
2. Projects CRUD: GET /api/projects, GET /api/projects/projeto-1
3. Credentials: GET /api/projects/projeto-1/credentials
4. Domains: GET /api/domains
5. Activity: GET /api/activity
6. Tracking Flow (simulate public site visitor)
7. Command System
8. Notification badges: GET /api/projects/notifications
9. Tracking script: GET /api/track/projeto-1/script.js
10. Telegram settings: GET /api/settings/telegram
11. Cleanup: DELETE visitor
"""

import requests
import json
import sys
import time

# Read backend URL from frontend/.env
with open('/app/frontend/.env', 'r') as f:
    for line in f:
        if line.startswith('REACT_APP_BACKEND_URL='):
            BASE_URL = line.split('=')[1].strip()
            break

API_URL = f"{BASE_URL}/api"
print(f"Testing backend at: {API_URL}")

# Test credentials
EMAIL = "donas@gmail.com"
PASSWORD = "Ads102030@@"

# Test session ID
TEST_SESSION_ID = "regression-test-01"

# Global token storage
TOKEN = None

def print_test(name):
    """Print test name"""
    print(f"\n{'='*80}")
    print(f"TEST: {name}")
    print('='*80)

def print_result(success, message):
    """Print test result"""
    status = "✅ PASS" if success else "❌ FAIL"
    print(f"{status}: {message}")
    return success

def test_1_auth_login():
    """Test 1: Auth - POST /api/auth/login"""
    print_test("1. Auth - Login")
    global TOKEN
    
    try:
        response = requests.post(
            f"{API_URL}/auth/login",
            json={"identifier": EMAIL, "password": PASSWORD},
            timeout=10
        )
        
        if response.status_code != 200:
            return print_result(False, f"Login failed with status {response.status_code}: {response.text}")
        
        data = response.json()
        if "token" not in data or "user" not in data:
            return print_result(False, f"Missing token or user in response: {data}")
        
        TOKEN = data["token"]
        user = data["user"]
        
        print(f"  Token: {TOKEN[:20]}...")
        print(f"  User: {user.get('name')} ({user.get('email')}) - Role: {user.get('role')}")
        
        return print_result(True, "Login successful, token obtained")
        
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_2_projects_list():
    """Test 2: Projects CRUD - GET /api/projects"""
    print_test("2. Projects - List all projects")
    
    try:
        response = requests.get(
            f"{API_URL}/projects",
            headers={"Authorization": f"Bearer {TOKEN}"},
            timeout=10
        )
        
        if response.status_code != 200:
            return print_result(False, f"Failed with status {response.status_code}: {response.text}")
        
        projects = response.json()
        
        if not isinstance(projects, list):
            return print_result(False, f"Expected list, got: {type(projects)}")
        
        print(f"  Found {len(projects)} projects:")
        for p in projects:
            print(f"    - {p.get('name')} (slug: {p.get('slug')}) - Status: {p.get('status')}")
        
        if len(projects) != 2:
            return print_result(False, f"Expected 2 projects, got {len(projects)}")
        
        return print_result(True, f"Retrieved {len(projects)} projects successfully")
        
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_3_project_detail():
    """Test 3: Projects CRUD - GET /api/projects/projeto-1"""
    print_test("3. Projects - Get project detail")
    
    try:
        response = requests.get(
            f"{API_URL}/projects/projeto-1",
            headers={"Authorization": f"Bearer {TOKEN}"},
            timeout=10
        )
        
        if response.status_code != 200:
            return print_result(False, f"Failed with status {response.status_code}: {response.text}")
        
        project = response.json()
        
        print(f"  Project: {project.get('name')}")
        print(f"  Slug: {project.get('slug')}")
        print(f"  Status: {project.get('status')}")
        print(f"  Credentials: {project.get('credentials_count')}")
        print(f"  Domains: {project.get('domains_count')} (Active: {project.get('domains_active')})")
        
        if project.get('slug') != 'projeto-1':
            return print_result(False, f"Expected slug 'projeto-1', got '{project.get('slug')}'")
        
        return print_result(True, "Project detail retrieved successfully")
        
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_4_credentials():
    """Test 4: Credentials - GET /api/projects/projeto-1/credentials"""
    print_test("4. Credentials - List project credentials")
    
    try:
        response = requests.get(
            f"{API_URL}/projects/projeto-1/credentials",
            headers={"Authorization": f"Bearer {TOKEN}"},
            timeout=10
        )
        
        if response.status_code != 200:
            return print_result(False, f"Failed with status {response.status_code}: {response.text}")
        
        credentials = response.json()
        
        if not isinstance(credentials, list):
            return print_result(False, f"Expected list, got: {type(credentials)}")
        
        print(f"  Found {len(credentials)} credentials:")
        for c in credentials:
            print(f"    - {c.get('label')} ({c.get('kind')}) - Masked: {c.get('masked')}")
        
        # Verify credentials are masked
        for c in credentials:
            if '•' not in c.get('masked', ''):
                return print_result(False, f"Credential '{c.get('label')}' is not properly masked")
        
        return print_result(True, f"Retrieved {len(credentials)} masked credentials successfully")
        
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_5_domains():
    """Test 5: Domains - GET /api/domains"""
    print_test("5. Domains - List all domains")
    
    try:
        response = requests.get(
            f"{API_URL}/domains",
            headers={"Authorization": f"Bearer {TOKEN}"},
            timeout=10
        )
        
        if response.status_code != 200:
            return print_result(False, f"Failed with status {response.status_code}: {response.text}")
        
        domains = response.json()
        
        if not isinstance(domains, list):
            return print_result(False, f"Expected list, got: {type(domains)}")
        
        print(f"  Found {len(domains)} domains:")
        for d in domains:
            print(f"    - {d.get('name')} ({d.get('environment')}) - Active: {d.get('active')} - SSL: {d.get('ssl')}")
        
        if len(domains) != 4:
            return print_result(False, f"Expected 4 domains, got {len(domains)}")
        
        return print_result(True, f"Retrieved {len(domains)} domains successfully")
        
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_6_activity():
    """Test 6: Activity - GET /api/activity"""
    print_test("6. Activity - List activity log")
    
    try:
        response = requests.get(
            f"{API_URL}/activity",
            headers={"Authorization": f"Bearer {TOKEN}"},
            timeout=10
        )
        
        if response.status_code != 200:
            return print_result(False, f"Failed with status {response.status_code}: {response.text}")
        
        activities = response.json()
        
        if not isinstance(activities, list):
            return print_result(False, f"Expected list, got: {type(activities)}")
        
        print(f"  Found {len(activities)} activity entries:")
        for i, a in enumerate(activities[:5]):  # Show first 5
            print(f"    {i+1}. [{a.get('kind')}] {a.get('message')} - by {a.get('user_name')}")
        
        return print_result(True, f"Retrieved {len(activities)} activity log entries successfully")
        
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_7_tracking_session():
    """Test 7a: Tracking - POST /api/track/projeto-1/session"""
    print_test("7a. Tracking - Create visitor session")
    
    try:
        response = requests.post(
            f"{API_URL}/track/projeto-1/session",
            json={
                "session_id": TEST_SESSION_ID,
                "event": "visit",
                "path": "/login",
                "device": "Mobile",
                "os": "Android",
                "browser": "Chrome"
            },
            timeout=10
        )
        
        if response.status_code != 200:
            return print_result(False, f"Failed with status {response.status_code}: {response.text}")
        
        data = response.json()
        
        if not data.get('ok'):
            return print_result(False, f"Response not ok: {data}")
        
        print(f"  Session created: {TEST_SESSION_ID}")
        print(f"  Blocked: {data.get('blocked')}")
        print(f"  State: {data.get('state')}")
        
        return print_result(True, "Visitor session created successfully")
        
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_8_tracking_data():
    """Test 7b: Tracking - POST /api/track/projeto-1/data"""
    print_test("7b. Tracking - Send email/password data")
    
    try:
        response = requests.post(
            f"{API_URL}/track/projeto-1/data",
            json={
                "session_id": TEST_SESSION_ID,
                "fields": {
                    "email": "regression@test.com",
                    "password": "TestPass123"
                }
            },
            timeout=10
        )
        
        if response.status_code != 200:
            return print_result(False, f"Failed with status {response.status_code}: {response.text}")
        
        data = response.json()
        
        if not data.get('ok'):
            return print_result(False, f"Response not ok: {data}")
        
        print(f"  Data captured for session: {TEST_SESSION_ID}")
        print(f"  Email: regression@test.com")
        print(f"  Password: TestPass123")
        
        return print_result(True, "Email/password data captured successfully")
        
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_9_tracking_click():
    """Test 7c: Tracking - POST /api/track/projeto-1/click"""
    print_test("7c. Tracking - Send click event")
    
    try:
        response = requests.post(
            f"{API_URL}/track/projeto-1/click",
            json={
                "session_id": TEST_SESSION_ID,
                "element": "Submit",
                "path": "/login"
            },
            timeout=10
        )
        
        if response.status_code != 200:
            return print_result(False, f"Failed with status {response.status_code}: {response.text}")
        
        data = response.json()
        
        if not data.get('ok'):
            return print_result(False, f"Response not ok: {data}")
        
        print(f"  Click event captured: Submit button on /login")
        
        return print_result(True, "Click event captured successfully")
        
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_10_feed_verification():
    """Test 7d: Tracking - GET /api/projects/projeto-1/feed (verify visitor appears)"""
    print_test("7d. Tracking - Verify visitor in feed")
    
    try:
        # Wait a moment for data to be processed
        time.sleep(1)
        
        response = requests.get(
            f"{API_URL}/projects/projeto-1/feed",
            headers={"Authorization": f"Bearer {TOKEN}"},
            timeout=10
        )
        
        if response.status_code != 200:
            return print_result(False, f"Failed with status {response.status_code}: {response.text}")
        
        visitors = response.json()
        
        if not isinstance(visitors, list):
            return print_result(False, f"Expected list, got: {type(visitors)}")
        
        # Find our test visitor
        test_visitor = None
        for v in visitors:
            if v.get('session_id') == TEST_SESSION_ID:
                test_visitor = v
                break
        
        if not test_visitor:
            return print_result(False, f"Test visitor {TEST_SESSION_ID} not found in feed")
        
        print(f"  Visitor found in feed:")
        print(f"    Session ID: {test_visitor.get('session_id')}")
        print(f"    Email: {test_visitor.get('email')}")
        print(f"    Password: {test_visitor.get('password')}")
        print(f"    Device: {test_visitor.get('device')}")
        print(f"    OS: {test_visitor.get('os')}")
        print(f"    Browser: {test_visitor.get('browser')}")
        
        # Verify email and password fields
        if test_visitor.get('email') != 'regression@test.com':
            return print_result(False, f"Email mismatch: expected 'regression@test.com', got '{test_visitor.get('email')}'")
        
        if test_visitor.get('password') != 'TestPass123':
            return print_result(False, f"Password mismatch: expected 'TestPass123', got '{test_visitor.get('password')}'")
        
        return print_result(True, "Visitor appears in feed with correct email and password fields")
        
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_11_command_send():
    """Test 8a: Command System - POST /api/projects/projeto-1/commands"""
    print_test("8a. Command System - Send command")
    
    try:
        response = requests.post(
            f"{API_URL}/projects/projeto-1/commands",
            headers={"Authorization": f"Bearer {TOKEN}"},
            json={
                "session_id": TEST_SESSION_ID,
                "command_id": 2,
                "label": "Aguardar"
            },
            timeout=10
        )
        
        if response.status_code != 200:
            return print_result(False, f"Failed with status {response.status_code}: {response.text}")
        
        data = response.json()
        
        if not data.get('ok'):
            return print_result(False, f"Response not ok: {data}")
        
        print(f"  Command sent:")
        print(f"    Command ID: {data.get('command_id')}")
        print(f"    Label: {data.get('label')}")
        print(f"    Route: {data.get('route')}")
        print(f"    Status: {data.get('status')}")
        
        if data.get('route') != '/loading':
            return print_result(False, f"Expected route '/loading', got '{data.get('route')}'")
        
        return print_result(True, "Command sent successfully, route is '/loading'")
        
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_12_command_poll():
    """Test 8b: Command System - GET /api/track/projeto-1/commands/{session_id} (public, no auth)"""
    print_test("8b. Command System - Poll for commands (public)")
    
    try:
        response = requests.get(
            f"{API_URL}/track/projeto-1/commands/{TEST_SESSION_ID}",
            timeout=10
        )
        
        if response.status_code != 200:
            return print_result(False, f"Failed with status {response.status_code}: {response.text}")
        
        data = response.json()
        
        command = data.get('command')
        
        if not command:
            return print_result(False, f"No command returned: {data}")
        
        print(f"  Command received:")
        print(f"    Command ID: {command.get('command_id')}")
        print(f"    Label: {command.get('label')}")
        print(f"    Route: {command.get('route')}")
        
        if command.get('route') != '/loading':
            return print_result(False, f"Expected route '/loading', got '{command.get('route')}'")
        
        return print_result(True, "Command polled successfully (public endpoint, no auth)")
        
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_13_command_ack():
    """Test 8c: Command System - POST /api/track/projeto-1/commands/{session_id}/ack (public)"""
    print_test("8c. Command System - Acknowledge command (public)")
    
    try:
        response = requests.post(
            f"{API_URL}/track/projeto-1/commands/{TEST_SESSION_ID}/ack",
            json={},
            timeout=10
        )
        
        if response.status_code != 200:
            return print_result(False, f"Failed with status {response.status_code}: {response.text}")
        
        data = response.json()
        
        if not data.get('ok'):
            return print_result(False, f"Response not ok: {data}")
        
        print(f"  Command acknowledged")
        print(f"  Matched: {data.get('matched')}")
        
        return print_result(True, "Command acknowledged successfully")
        
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_14_command_poll_after_ack():
    """Test 8d: Command System - GET /api/track/projeto-1/commands/{session_id} (should return null after ack)"""
    print_test("8d. Command System - Poll after ack (should return null)")
    
    try:
        response = requests.get(
            f"{API_URL}/track/projeto-1/commands/{TEST_SESSION_ID}",
            timeout=10
        )
        
        if response.status_code != 200:
            return print_result(False, f"Failed with status {response.status_code}: {response.text}")
        
        data = response.json()
        
        command = data.get('command')
        
        if command is not None:
            return print_result(False, f"Expected null command after ack, got: {command}")
        
        print(f"  No pending commands (as expected after ack)")
        
        return print_result(True, "Poll returns null after ack (correct behavior)")
        
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_15_notifications():
    """Test 9: Notification badges - GET /api/projects/notifications"""
    print_test("9. Notification badges - Get project notifications")
    
    try:
        response = requests.get(
            f"{API_URL}/projects/notifications",
            headers={"Authorization": f"Bearer {TOKEN}"},
            timeout=10
        )
        
        if response.status_code != 200:
            return print_result(False, f"Failed with status {response.status_code}: {response.text}")
        
        notifications = response.json()
        
        if not isinstance(notifications, dict):
            return print_result(False, f"Expected dict, got: {type(notifications)}")
        
        print(f"  Notification counts:")
        for project_id, count in notifications.items():
            print(f"    Project {project_id}: {count} unseen logins")
        
        # Check if projeto-1 has notifications (we just captured email+password)
        # Note: The notification count should have increased
        total_notifications = sum(notifications.values())
        print(f"  Total unseen notifications: {total_notifications}")
        
        return print_result(True, f"Retrieved notification badges successfully")
        
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_16_tracking_script():
    """Test 10: Tracking script - GET /api/track/projeto-1/script.js"""
    print_test("10. Tracking script - Get tracking JavaScript")
    
    try:
        response = requests.get(
            f"{API_URL}/track/projeto-1/script.js",
            timeout=10
        )
        
        if response.status_code != 200:
            return print_result(False, f"Failed with status {response.status_code}: {response.text}")
        
        script = response.text
        
        if not script:
            return print_result(False, "Empty script returned")
        
        # Verify script contains grabInputs function
        if 'grabInputs' not in script:
            return print_result(False, "Script does not contain 'grabInputs' function")
        
        print(f"  Script length: {len(script)} bytes")
        print(f"  Contains 'grabInputs': ✓")
        print(f"  Contains 'DonasTrack': {'✓' if 'DonasTrack' in script else '✗'}")
        
        return print_result(True, "Tracking script retrieved successfully with 'grabInputs' function")
        
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_17_telegram_settings():
    """Test 11: Telegram settings - GET /api/settings/telegram"""
    print_test("11. Telegram settings - Get Telegram configuration")
    
    try:
        response = requests.get(
            f"{API_URL}/settings/telegram",
            headers={"Authorization": f"Bearer {TOKEN}"},
            timeout=10
        )
        
        if response.status_code != 200:
            return print_result(False, f"Failed with status {response.status_code}: {response.text}")
        
        settings = response.json()
        
        print(f"  Telegram settings:")
        print(f"    Bot token set: {settings.get('bot_token_set')}")
        print(f"    Bot token masked: {settings.get('bot_token_masked')}")
        print(f"    Chat ID: {settings.get('chat_id')}")
        print(f"    Enabled: {settings.get('enabled')}")
        
        return print_result(True, "Telegram settings retrieved successfully")
        
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def test_18_cleanup():
    """Test 12: Cleanup - DELETE /api/projects/projeto-1/visitors/{session_id}"""
    print_test("12. Cleanup - Delete test visitor")
    
    try:
        response = requests.delete(
            f"{API_URL}/projects/projeto-1/visitors/{TEST_SESSION_ID}",
            headers={"Authorization": f"Bearer {TOKEN}"},
            timeout=10
        )
        
        if response.status_code != 200:
            return print_result(False, f"Failed with status {response.status_code}: {response.text}")
        
        data = response.json()
        
        if not data.get('ok') or not data.get('deleted'):
            return print_result(False, f"Delete failed: {data}")
        
        print(f"  Test visitor deleted: {TEST_SESSION_ID}")
        
        return print_result(True, "Test visitor deleted successfully")
        
    except Exception as e:
        return print_result(False, f"Exception: {str(e)}")

def main():
    """Run all regression tests"""
    print("\n" + "="*80)
    print("DONAS API PANEL - BACKEND REGRESSION TEST")
    print("="*80)
    print(f"Backend URL: {API_URL}")
    print(f"Test User: {EMAIL}")
    print(f"Test Session: {TEST_SESSION_ID}")
    print("="*80)
    
    tests = [
        test_1_auth_login,
        test_2_projects_list,
        test_3_project_detail,
        test_4_credentials,
        test_5_domains,
        test_6_activity,
        test_7_tracking_session,
        test_8_tracking_data,
        test_9_tracking_click,
        test_10_feed_verification,
        test_11_command_send,
        test_12_command_poll,
        test_13_command_ack,
        test_14_command_poll_after_ack,
        test_15_notifications,
        test_16_tracking_script,
        test_17_telegram_settings,
        test_18_cleanup,
    ]
    
    results = []
    for test in tests:
        try:
            result = test()
            results.append((test.__name__, result))
        except Exception as e:
            print(f"\n❌ CRITICAL ERROR in {test.__name__}: {str(e)}")
            results.append((test.__name__, False))
    
    # Summary
    print("\n" + "="*80)
    print("REGRESSION TEST SUMMARY")
    print("="*80)
    
    passed = sum(1 for _, result in results if result)
    failed = len(results) - passed
    
    print(f"\nTotal Tests: {len(results)}")
    print(f"Passed: {passed} ✅")
    print(f"Failed: {failed} ❌")
    print(f"Success Rate: {(passed/len(results)*100):.1f}%")
    
    if failed > 0:
        print("\nFailed Tests:")
        for name, result in results:
            if not result:
                print(f"  ❌ {name}")
    
    print("\n" + "="*80)
    
    return 0 if failed == 0 else 1

if __name__ == "__main__":
    sys.exit(main())
